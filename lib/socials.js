// Single source of truth for social accounts: the URLs in metadata.json.
// Shared by eleventy.config.js (templates) and the Netlify functions.
import metadata from '../src/_data/metadata.json' with { type: 'json' }

export const socials = metadata.socials || {}

const firstSegment = (url) => (url ? new URL(url).pathname.split('/').filter(Boolean)[0] || '' : '')

// https://x.com/name -> name (socials key `twitter` or `x`)
export const xUsername = (url = socials.twitter || socials.x) => firstSegment(url).replace(/^@/, '')

// https://instance.example/@name -> https://instance.example
export const mastodonInstance = (url = socials.mastodon) => (url ? new URL(url).origin : '')

// https://instance.example/@name -> @name@instance.example
export const fediverseHandle = (url = socials.mastodon) =>
	url ? `@${firstSegment(url).replace(/^@/, '')}@${new URL(url).host}` : ''

// https://bsky.app/profile/name.tld -> name.tld
export const blueskyHandle = (url = socials.bluesky) => url?.match(/\/profile\/([^/?#]+)/)?.[1] || ''
