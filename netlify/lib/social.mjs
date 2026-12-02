// Shared helpers for POSSE syndication (posting) and backfeed (reading
// likes/reposts/replies) across Bluesky, Mastodon and X.
import crypto from 'node:crypto'
import { getStore } from '@netlify/blobs'
import { blueskyHandle, mastodonInstance, xUsername } from '../../lib/socials.js'

const env = (k, fallback) => process.env[k] ?? fallback
const TIMEOUT = 8000

export const store = () => getStore('syndication')
export const keyFor = (path) => path.replace(/^\/+/, '')

async function fetchJSON(url, opts = {}) {
	const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), ...opts })
	const text = await res.text()
	if (!res.ok) throw new Error(`${opts.method || 'GET'} ${url} -> ${res.status}: ${text.slice(0, 300)}`)
	return text ? JSON.parse(text) : {}
}

// For non-essential lookups (liker/reposter lists): log and fall back.
const optional = (promise, fallback) =>
	promise.catch((err) => {
		console.warn(err.message)
		return fallback
	})

// ---------- text helpers ----------

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
const graphemes = (s) => [...segmenter.segment(s)].length

function truncate(s, max) {
	if (graphemes(s) <= max) return s
	const parts = [...segmenter.segment(s)].map((x) => x.segment)
	return parts.slice(0, max - 1).join('').trimEnd() + '…'
}

// Post body: the social text (front matter `socialText`, falling back to
// metaDescription), shortened if needed so the text plus link fits `limit`.
function compose({ text, url }, { limit, urlLength = 0 }) {
	const room = limit - (url ? urlLength + 2 : 0)
	return [truncate(text, room), url].filter(Boolean).join('\n\n')
}

// ---------- Bluesky ----------

const bskyService = () => env('BLUESKY_SERVICE', 'https://bsky.social')
const BSKY_PUBLIC = 'https://public.api.bsky.app/xrpc'

export const bskyEnabled = () => !!(env('BLUESKY_HANDLE', blueskyHandle()) && env('BLUESKY_APP_PASSWORD'))

export async function postToBluesky(post) {
	const session = await fetchJSON(`${bskyService()}/xrpc/com.atproto.server.createSession`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ identifier: env('BLUESKY_HANDLE', blueskyHandle()), password: env('BLUESKY_APP_PASSWORD') }),
	})
	const auth = { authorization: `Bearer ${session.accessJwt}` }

	const external = {
		uri: post.url,
		title: post.title,
		description: post.description || '',
	}
	if (post.image) {
		try {
			const img = await fetch(post.image, { signal: AbortSignal.timeout(TIMEOUT) })
			const bytes = new Uint8Array(await img.arrayBuffer())
			// Bluesky rejects blobs over ~1MB
			if (img.ok && bytes.byteLength < 950_000) {
				const { blob } = await fetchJSON(`${bskyService()}/xrpc/com.atproto.repo.uploadBlob`, {
					method: 'POST',
					headers: { ...auth, 'content-type': img.headers.get('content-type') || 'image/jpeg' },
					body: bytes,
				})
				external.thumb = blob
			}
		} catch (err) {
			console.warn('bluesky thumb upload failed', err.message)
		}
	}

	// The link card carries the URL, so the text is just the social text.
	const text = compose({ text: post.text }, { limit: 300 })
	const { uri } = await fetchJSON(`${bskyService()}/xrpc/com.atproto.repo.createRecord`, {
		method: 'POST',
		headers: { ...auth, 'content-type': 'application/json' },
		body: JSON.stringify({
			repo: session.did,
			collection: 'app.bsky.feed.post',
			record: {
				$type: 'app.bsky.feed.post',
				text,
				langs: ['en'],
				createdAt: new Date().toISOString(),
				embed: { $type: 'app.bsky.embed.external', external },
			},
		}),
	})
	return { uri, url: bskyWebUrl(uri, session.handle) }
}

function bskyWebUrl(atUri, handle) {
	const [, repo, , rkey] = atUri.replace('at://', '/').split('/')
	return `https://bsky.app/profile/${handle || repo}/post/${rkey}`
}

// https://bsky.app/profile/<handle-or-did>/post/<rkey> -> at:// uri
export async function parseBlueskyUrl(url) {
	const m = url.match(/bsky\.app\/profile\/([^/]+)\/post\/([^/?#]+)/)
	if (!m) throw new Error(`not a Bluesky post URL: ${url}`)
	let [, repo, rkey] = m
	if (!repo.startsWith('did:')) {
		const { did } = await fetchJSON(`${BSKY_PUBLIC}/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(repo)}`)
		repo = did
	}
	return { uri: `at://${repo}/app.bsky.feed.post/${rkey}`, url }
}

const bskyPerson = (a) => ({
	name: a.displayName || a.handle,
	handle: '@' + a.handle,
	avatar: a.avatar || '',
	url: `https://bsky.app/profile/${a.handle}`,
	network: 'bluesky',
})

function bskyReplies(nodes = []) {
	return nodes
		.filter((n) => n.$type === 'app.bsky.feed.defs#threadViewPost' && n.post)
		.map((n) => ({
			id: n.post.uri,
			network: 'bluesky',
			author: bskyPerson(n.post.author),
			text: stripLeadingMentions(n.post.record?.text || ''),
			date: n.post.record?.createdAt || n.post.indexedAt,
			url: bskyWebUrl(n.post.uri, n.post.author.handle),
			likes: n.post.likeCount || 0,
			replies: bskyReplies(n.replies),
		}))
}

export async function readBluesky({ uri, url }) {
	const q = encodeURIComponent(uri)
	const [thread, likes, reposts] = await Promise.all([
		fetchJSON(`${BSKY_PUBLIC}/app.bsky.feed.getPostThread?uri=${q}&depth=10&parentHeight=0`),
		optional(fetchJSON(`${BSKY_PUBLIC}/app.bsky.feed.getLikes?uri=${q}&limit=100`), { likes: [] }),
		optional(fetchJSON(`${BSKY_PUBLIC}/app.bsky.feed.getRepostedBy?uri=${q}&limit=100`), { repostedBy: [] }),
	])
	const root = thread.thread?.post || {}
	return {
		url,
		counts: {
			likes: root.likeCount || 0,
			reposts: (root.repostCount || 0) + (root.quoteCount || 0),
			replies: root.replyCount || 0,
		},
		likes: likes.likes.map((l) => bskyPerson(l.actor)),
		reposts: reposts.repostedBy.map(bskyPerson),
		replies: bskyReplies(thread.thread?.replies),
	}
}

// ---------- Mastodon ----------

const mastoInstance = () => env('MASTODON_INSTANCE', mastodonInstance()).replace(/\/+$/, '')

export const mastodonEnabled = () => !!(mastoInstance() && env('MASTODON_ACCESS_TOKEN'))

export async function postToMastodon(post) {
	const instance = mastoInstance()
	// Mastodon builds the link card from the URL, and counts every link as
	// 23 characters.
	const status = compose(post, { limit: 500, urlLength: 23 })
	const res = await fetchJSON(`${instance}/api/v1/statuses`, {
		method: 'POST',
		headers: {
			authorization: `Bearer ${env('MASTODON_ACCESS_TOKEN')}`,
			'content-type': 'application/json',
			'idempotency-key': post.url,
		},
		body: JSON.stringify({ status, visibility: 'public', language: 'en' }),
	})
	return { id: res.id, url: res.url, instance }
}

// https://instance/@user/<id> -> { id, instance }
export function parseMastodonUrl(url) {
	const u = new URL(url)
	const id = u.pathname.split('/').filter(Boolean).pop()
	if (!/^\d+$/.test(id)) throw new Error(`not a Mastodon status URL: ${url}`)
	return { id, url, instance: u.origin }
}

const mastoPerson = (a) => ({
	name: a.display_name || a.username,
	handle: '@' + (a.acct.includes('@') ? a.acct : `${a.acct}@${new URL(a.url).host}`),
	avatar: a.avatar_static || a.avatar || '',
	url: a.url,
	network: 'mastodon',
})

function htmlToText(html = '') {
	return html
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/p>\s*<p>/gi, '\n\n')
		.replace(/<[^>]+>/g, '')
		.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
		.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.trim()
}

export async function readMastodon({ id, url, instance }) {
	const base = `${instance}/api/v1/statuses/${id}`
	const [status, context, favs, boosts] = await Promise.all([
		fetchJSON(base),
		optional(fetchJSON(`${base}/context`), { descendants: [] }),
		optional(fetchJSON(`${base}/favourited_by?limit=80`), []),
		optional(fetchJSON(`${base}/reblogged_by?limit=80`), []),
	])

	// descendants is a flat list; rebuild the tree from in_reply_to_id
	const nodes = new Map()
	for (const s of context.descendants || []) {
		if (s.visibility !== 'public' && s.visibility !== 'unlisted') continue
		nodes.set(s.id, {
			id: s.id,
			parentId: s.in_reply_to_id,
			network: 'mastodon',
			author: mastoPerson(s.account),
			text: stripLeadingMentions(htmlToText(s.content)),
			date: s.created_at,
			url: s.url || s.uri,
			likes: s.favourites_count || 0,
			replies: [],
		})
	}
	const roots = []
	for (const n of nodes.values()) {
		const parent = nodes.get(n.parentId)
		;(parent ? parent.replies : roots).push(n)
		delete n.parentId
	}

	return {
		url,
		counts: {
			likes: status.favourites_count || 0,
			reposts: status.reblogs_count || 0,
			replies: status.replies_count || 0,
		},
		likes: favs.map(mastoPerson),
		reposts: boosts.map(mastoPerson),
		replies: roots,
	}
}

// ---------- X ----------

// Posting uses OAuth 2.0 user context (apps created from December 2026 can't
// use OAuth 1.0a). Access tokens last ~2 hours, so each run swaps a refresh
// token for a new access token. X rotates the refresh token on every use, so
// the new one is saved in Blobs; X_REFRESH_TOKEN only seeds it.
// Signing in again and setting a new X_REFRESH_TOKEN takes over from the
// stored one.
const X_TOKEN_URL = 'https://api.x.com/2/oauth2/token'
const X_AUTH_KEY = 'auth/x'

export const xEnabled = () => !!(env('X_CLIENT_ID') && env('X_REFRESH_TOKEN'))

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')

// Exchanges a refresh token at X's token endpoint. Confidential clients
// (with X_CLIENT_SECRET) authenticate with Basic auth; public ones send only
// client_id.
export async function xTokenRequest(params) {
	const id = env('X_CLIENT_ID')
	const secret = env('X_CLIENT_SECRET')
	const headers = { 'content-type': 'application/x-www-form-urlencoded' }
	if (secret) headers.authorization = 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64')
	return fetchJSON(X_TOKEN_URL, {
		method: 'POST',
		headers,
		body: new URLSearchParams({ ...params, client_id: id }).toString(),
	})
}

let xAccess // { token, expiresAt }, reused within one function run

async function xAccessToken() {
	if (xAccess && Date.now() < xAccess.expiresAt) return xAccess.token

	const blobs = store()
	const seed = env('X_REFRESH_TOKEN')
	const saved = await blobs.get(X_AUTH_KEY, { type: 'json' })
	// Use the stored (rotated) token unless X_REFRESH_TOKEN changed since it
	// was seeded, which means X was signed in to again.
	const fromStore = saved?.refreshToken && saved.seed === sha256(seed)
	const refreshToken = fromStore ? saved.refreshToken : seed

	const res = await xTokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken })
	// Save the rotated refresh token before anything else can fail; the old
	// one no longer works.
	await blobs.setJSON(X_AUTH_KEY, {
		refreshToken: res.refresh_token,
		seed: sha256(seed),
		updatedAt: new Date().toISOString(),
	})
	xAccess = { token: res.access_token, expiresAt: Date.now() + ((res.expires_in ?? 7200) - 60) * 1000 }
	return xAccess.token
}

export async function postToX(post) {
	const endpoint = 'https://api.x.com/2/tweets'
	// X builds the link card from the URL, and counts every link as 23
	// characters.
	const text = compose(post, { limit: 280, urlLength: 23 })
	const { data } = await fetchJSON(endpoint, {
		method: 'POST',
		headers: { authorization: `Bearer ${await xAccessToken()}`, 'content-type': 'application/json' },
		body: JSON.stringify({ text }),
	})
	const user = env('X_USERNAME', xUsername())
	return { id: data.id, url: `https://x.com/${user}/status/${data.id}` }
}

export function parseXUrl(url) {
	const m = url.match(/(?:x|twitter)\.com\/[^/]+\/status\/(\d+)/)
	if (!m) throw new Error(`not an X post URL: ${url}`)
	return { id: m[1], url }
}

// X's read API is paid, so it's only called when a bearer token is set, and
// /api/social caches the result for 6 hours. Likers and reposters aren't
// listed (counts only). Replies come from recent search, which only covers
// the last 7 days, so replies found earlier are kept from `previous` (the
// last cached result) and merged with new ones.
const xPerson = (u = {}) => ({
	name: u.name || u.username || 'Unknown',
	handle: '@' + (u.username || 'unknown'),
	// _normal is 48px; _bigger is 73px and still small.
	avatar: (u.profile_image_url || '').replace('_normal.', '_bigger.'),
	url: `https://x.com/${u.username}`,
	network: 'x',
})

const xText = (s = '') => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

async function searchXReplies(id) {
	const q = new URLSearchParams({
		query: `conversation_id:${id}`,
		max_results: '100',
		'tweet.fields': 'created_at,author_id,referenced_tweets,public_metrics',
		expansions: 'author_id',
		'user.fields': 'name,username,profile_image_url',
	})
	const res = await fetchJSON(`https://api.x.com/2/tweets/search/recent?${q}`, {
		headers: { authorization: `Bearer ${env('X_BEARER_TOKEN')}` },
	})
	const users = new Map((res.includes?.users || []).map((u) => [u.id, u]))
	return (res.data || []).map((t) => {
		const user = users.get(t.author_id)
		return {
			id: t.id,
			parentId: t.referenced_tweets?.find((r) => r.type === 'replied_to')?.id,
			network: 'x',
			author: xPerson(user),
			text: stripLeadingMentions(xText(t.text)),
			date: t.created_at,
			url: `https://x.com/${user?.username || 'i'}/status/${t.id}`,
			likes: t.public_metrics?.like_count || 0,
		}
	})
}

// Flattens a reply tree back into a list with parentId, so cached replies
// can be merged with fresh ones.
function flattenReplies(list = [], parentId) {
	return list.flatMap(({ replies, ...r }) => [{ ...r, parentId }, ...flattenReplies(replies, r.id)])
}

function buildTree(flat, rootId) {
	const nodes = new Map(flat.map((r) => [r.id, { ...r, replies: [] }]))
	const roots = []
	for (const n of nodes.values()) {
		const parent = n.parentId !== rootId && nodes.get(n.parentId)
		;(parent ? parent.replies : roots).push(n)
		delete n.parentId
	}
	return roots
}

export async function readX({ id, url }, previous) {
	const out = { url, counts: { likes: 0, reposts: 0, replies: 0 }, likes: [], reposts: [], replies: [] }
	if (!env('X_BEARER_TOKEN')) return out

	const [{ data }, found] = await Promise.all([
		fetchJSON(`https://api.x.com/2/tweets/${id}?tweet.fields=public_metrics`, {
			headers: { authorization: `Bearer ${env('X_BEARER_TOKEN')}` },
		}),
		optional(searchXReplies(id), null),
	])
	const m = data?.public_metrics || {}
	out.counts = {
		likes: m.like_count || 0,
		reposts: (m.retweet_count || 0) + (m.quote_count || 0),
		replies: m.reply_count || 0,
	}

	// Fresh results win; anything only in the cache (older than 7 days, or a
	// failed search) is kept.
	const merged = new Map(flattenReplies(previous?.replies, id).map((r) => [r.id, r]))
	for (const r of found || []) merged.set(r.id, r)
	// The conversation search also returns the post itself; it isn't a reply.
	// (Also drops it from copies cached before this check existed.)
	merged.delete(id)
	out.replies = buildTree([...merged.values()], id)
	return out
}

// ---------- shared ----------

function stripLeadingMentions(text) {
	return text.replace(/^(?:@[\w.-]+(?:@[\w.-]+)?\s+)+/, '').trim()
}

export const networks = {
	bluesky: { enabled: bskyEnabled, post: postToBluesky, parse: parseBlueskyUrl, read: readBluesky },
	mastodon: { enabled: mastodonEnabled, post: postToMastodon, parse: parseMastodonUrl, read: readMastodon },
	x: { enabled: xEnabled, post: postToX, parse: parseXUrl, read: readX },
}
