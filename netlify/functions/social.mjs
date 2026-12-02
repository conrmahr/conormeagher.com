// GET /api/social?url=/posts/2026/10/slug/
// Returns merged likes, reposts and replies for a post from every network it
// was syndicated to. Responses are cached on Netlify's CDN per `url` for 15
// minutes, so Bluesky and Mastodon are hit at most every 15 minutes per post.
// X charges per request, so its counts are also kept in Netlify Blobs and
// only re-fetched every 6 hours.
import { networks, store, keyFor } from '../lib/social.mjs'

const CDN_TTL = 15 * 60 // seconds
const NETWORK_TTL = { x: 6 * 60 * 60 * 1000 } // ms; networks not listed use the CDN TTL only

// Read a network's reactions, reusing a copy stored in Blobs while it's
// fresher than NETWORK_TTL. Stored under `cache/<network>/…`, apart from the
// syndication record, so it can never clobber it.
async function readNetwork(name, net, ref, key) {
	const ttl = NETWORK_TTL[name]
	if (!ttl) return net.read(ref)

	const blobs = store()
	const cacheKey = `cache/${name}/${key}`
	const cached = await blobs.get(cacheKey, { type: 'json' })
	if (cached && Date.now() - cached.at < ttl) return cached.data

	try {
		// The previous copy lets a reader keep things the API no longer
		// returns (X search only covers the last 7 days).
		const data = await net.read(ref, cached?.data)
		await blobs.setJSON(cacheKey, { at: Date.now(), data })
		return data
	} catch (err) {
		// Serve the last good copy if the API errors or we hit a limit.
		if (cached) return cached.data
		throw err
	}
}

const headers = (maxAge) => ({
	'content-type': 'application/json; charset=utf-8',
	'cache-control': 'public, max-age=60',
	'netlify-cdn-cache-control': `public, durable, s-maxage=${maxAge}, stale-while-revalidate=604800`,
	'netlify-vary': 'query=url',
})

const byDate = (a, b) => new Date(a.date) - new Date(b.date)
const sortTree = (list) => list.sort(byDate).map((r) => ({ ...r, replies: sortTree(r.replies || []) }))

export default async (req) => {
	const path = new URL(req.url).searchParams.get('url') || ''
	if (!/^\/posts\/[\w/-]+\/$/.test(path)) {
		return new Response(JSON.stringify({ error: 'invalid url' }), { status: 400, headers: headers(60) })
	}

	const key = keyFor(path)
	const record = await store().get(key, { type: 'json' })
	const out = {
		links: {},
		counts: { likes: 0, reposts: 0, replies: 0 },
		likes: [],
		reposts: [],
		replies: [],
	}
	if (!record) return new Response(JSON.stringify(out), { headers: headers(CDN_TTL) })

	const results = await Promise.allSettled(
		Object.entries(networks)
			.filter(([name]) => record[name])
			.map(async ([name, net]) => {
				out.links[name] = record[name].url
				return readNetwork(name, net, record[name], key)
			}),
	)

	for (const r of results) {
		if (r.status === 'rejected') {
			console.warn(r.reason?.message)
			continue
		}
		const v = r.value
		for (const k of ['likes', 'reposts', 'replies']) out.counts[k] += v.counts[k]
		out.likes.push(...v.likes)
		out.reposts.push(...v.reposts)
		out.replies.push(...v.replies)
	}
	out.replies = sortTree(out.replies)

	return new Response(JSON.stringify(out), { headers: headers(CDN_TTL) })
}

export const config = { path: '/api/social' }
