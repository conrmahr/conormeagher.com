// Netlify event-triggered function: runs after every successful deploy.
// On production deploys it reads /syndication.json from the new deploy and
// posts any newly published post that hasn't been syndicated yet to each
// configured network. Results (post IDs/URLs) are stored in Netlify Blobs so
// the /api/social endpoint can backfeed likes, reposts and replies.
import { networks, store, keyFor } from '../lib/social.mjs'

// Only posts newer than this get auto-posted, so the archive never floods
// your timelines (e.g. on the first deploy with this function).
const MAX_AGE_DAYS = Number(process.env.SYNDICATE_MAX_AGE_DAYS || 7)

export default async (req) => {
	const { payload = {} } = await req.json().catch(() => ({}))
	if (payload.context !== 'production') {
		const msg = `skipped: ${payload.context || 'unknown'} deploy (payload keys: ${Object.keys(payload).join(', ') || 'none'})`
		console.log(msg)
		return new Response(msg)
	}

	// Read the manifest from this exact deploy so it can't be a stale copy.
	const origin = payload.deploy_ssl_url || payload.ssl_url || process.env.URL
	const res = await fetch(new URL('/syndication.json', origin))
	if (!res.ok) return new Response(`manifest fetch failed: ${res.status}`, { status: 500 })
	const posts = await res.json()
	// The manifest is newest first; post oldest first so catch-ups go out in order.
	posts.sort((a, b) => new Date(a.date) - new Date(b.date))

	const blobs = store()
	const cutoff = Date.now() - MAX_AGE_DAYS * 864e5
	const log = []

	for (const post of posts) {
		const key = keyFor(post.path)
		const record = (await blobs.get(key, { type: 'json' })) || {}
		let changed = false

		for (const [name, net] of Object.entries(networks)) {
			if (record[name]) continue

			// Links set by hand in front matter (`syndication.bluesky: <url>`)
			// are recorded as-is and never re-posted.
			const manual = post.syndication?.[name]
			if (manual) {
				try {
					record[name] = await net.parse(manual)
					changed = true
					log.push(`${name}: linked ${post.path}`)
				} catch (err) {
					log.push(`${name}: bad link on ${post.path}: ${err.message}`)
				}
				continue
			}

			if (!net.enabled() || new Date(post.date).getTime() < cutoff) continue

			try {
				record[name] = await net.post(post)
				changed = true
				log.push(`${name}: posted ${post.path} -> ${record[name].url}`)
			} catch (err) {
				// Leave it unset so the next deploy retries this network.
				log.push(`${name}: FAILED ${post.path}: ${err.message}`)
			}
		}

		if (changed) {
			record.updatedAt = new Date().toISOString()
			await blobs.setJSON(key, record)
		}
	}

	console.log(log.join('\n') || 'nothing to syndicate')
	return new Response(log.join('\n') || 'nothing to syndicate')
}
