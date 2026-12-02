// Renders backfed likes/reposts/replies from /api/social into #social.
// Everything is built with textContent, so no remote HTML ever reaches the page.
const root = document.getElementById('social')

const NETWORKS = {
	bluesky: 'Bluesky',
	mastodon: 'Mastodon',
	x: 'Twitter', // matches the bird icon
}
const FACE_LIMIT = 40

// Brand marks from Simple Icons (CC0), 24x24 viewBox, in display order.
const ICONS = {
	// Twitter bird (simple-icons@10), used for X on purpose
	x: 'M21.543 7.104c.015.211.015.423.015.636 0 6.507-4.954 14.01-14.01 14.01v-.003A13.94 13.94 0 0 1 0 19.539a9.88 9.88 0 0 0 7.287-2.041 4.93 4.93 0 0 1-4.6-3.42 4.916 4.916 0 0 0 2.223-.084A4.926 4.926 0 0 1 .96 9.167v-.062a4.887 4.887 0 0 0 2.235.616A4.928 4.928 0 0 1 1.67 3.148 13.98 13.98 0 0 0 11.82 8.292a4.929 4.929 0 0 1 8.39-4.49 9.868 9.868 0 0 0 3.128-1.196 4.941 4.941 0 0 1-2.165 2.724A9.828 9.828 0 0 0 24 4.555a10.019 10.019 0 0 1-2.457 2.549z',
	bluesky: 'M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026',
	mastodon: 'M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 0 0 .023-.043v-1.809a.052.052 0 0 0-.02-.041.053.053 0 0 0-.046-.01 20.282 20.282 0 0 1-4.709.545c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 0 1-.319-1.433.053.053 0 0 1 .066-.054c1.517.363 3.072.546 4.632.546.376 0 .75 0 1.125-.01 1.57-.044 3.224-.124 4.768-.422.038-.008.077-.015.11-.024 2.435-.464 4.753-1.92 4.989-5.604.008-.145.03-1.52.03-1.67.002-.512.167-3.63-.024-5.545zm-3.748 9.195h-2.561V8.29c0-1.309-.55-1.976-1.67-1.976-1.23 0-1.846.79-1.846 2.35v3.403h-2.546V8.663c0-1.56-.617-2.35-1.848-2.35-1.112 0-1.668.668-1.67 1.977v6.218H4.822V8.102c0-1.31.337-2.35 1.011-3.12.696-.77 1.608-1.164 2.74-1.164 1.311 0 2.302.5 2.962 1.498l.638 1.06.638-1.06c.66-.999 1.65-1.498 2.96-1.498 1.13 0 2.043.395 2.74 1.164.675.77 1.012 1.81 1.012 3.12z',
}

function icon(net) {
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
	svg.setAttribute('viewBox', '0 0 24 24')
	svg.setAttribute('width', '16')
	svg.setAttribute('height', '16')
	svg.setAttribute('fill', 'currentColor')
	svg.setAttribute('aria-hidden', 'true')
	const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
	path.setAttribute('d', ICONS[net])
	svg.append(path)
	return svg
}
const dateFmt = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

const el = (tag, cls, text) => {
	const n = document.createElement(tag)
	if (cls) n.className = cls
	if (text != null) n.textContent = text
	return n
}
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : null)
// Counts every reply in a thread tree.
const countReplies = (list = []) => list.reduce((n, r) => n + 1 + countReplies(r.replies), 0)

function avatar(person, size = 'w-7 h-7') {
	const src = safeUrl(person.avatar)
	if (src) {
		const img = el('img', `${size} rounded-full bg-gray-200 dark:bg-gray-700 object-cover`)
		img.src = src
		img.alt = ''
		img.loading = 'lazy'
		img.decoding = 'async'
		img.width = img.height = 28
		return img
	}
	return el('span', `${size} rounded-full bg-gray-300 dark:bg-gray-700 inline-flex items-center justify-center text-[10px] font-bold`, (person.name || '?')[0])
}

function personLink(person, child) {
	const a = el('a', 'inline-block')
	const href = safeUrl(person.url)
	if (href) a.href = href
	a.target = '_blank'
	a.rel = 'noreferrer'
	a.title = `${person.name} (${person.handle}) on ${NETWORKS[person.network]}`
	a.append(child)
	return a
}

const NAME_LIMIT = 3

// "391 likes" as a count bubble plus a label.
function heading(h3, total, one, many = one + 's') {
	const bubble = el('span', 'inline-flex items-center justify-center min-w-8 px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium tabular-nums', String(total))
	h3.replaceChildren(bubble, el('span', 'text-black dark:text-white', total === 1 ? one : many))
}

// "natalie.sh, kripod.dev, ishadeed.com and 364 more"
function names(box, people, total) {
	const shown = people.slice(0, NAME_LIMIT)
	const more = total - shown.length
	const p = box.querySelector('[data-social="names"]')
	shown.forEach((person, i) => {
		const isLast = i === shown.length - 1
		if (i > 0) p.append(isLast && more <= 0 ? ' and ' : ', ')
		const a = personLink(person, document.createTextNode(person.handle.replace(/^@/, '')))
		a.className = 'text-purple-800 dark:text-yellow-200 hover:underline'
		p.append(a)
	})
	if (more > 0) p.append(` and ${more} more`)
}

function facepile(key, people, total, verb) {
	const box = root.querySelector(`[data-social="${key}"]`)
	if (!total) return
	box.hidden = false
	heading(box.querySelector('h3'), total, verb)
	// Only X (counts, no people): just the bubble heading, no faces or names.
	if (!people.length) return

	const ul = box.querySelector('ul')
	for (const p of people.slice(0, FACE_LIMIT)) {
		const li = el('li', '-ml-2')
		const img = avatar(p)
		img.classList.add('ring-2', 'ring-white', 'dark:ring-gray-900', 'hover:scale-110', 'transition-transform')
		li.append(personLink(p, img))
		ul.append(li)
	}
	// `total` includes X, which only reports counts, so the overflow bubble
	// only counts people we actually have avatars for (Bluesky/Mastodon).
	const rest = people.length - FACE_LIMIT
	if (rest > 0) {
		ul.append(el('li', '-ml-2 w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 ring-2 ring-white dark:ring-gray-900 inline-flex items-center justify-center text-[10px] font-bold', `+${rest}`))
	}
	names(box, people, total)
}

function reply(r) {
	const li = el('li', '')
	const head = el('div', 'flex items-center gap-2 mb-1')
	head.append(personLink(r.author, avatar(r.author)))

	const who = el('div', 'leading-tight')
	const name = personLink(r.author, el('span', 'font-semibold text-gray-900 dark:text-white hover:underline', r.author.name))
	who.append(name, el('span', 'block text-gray-500 dark:text-gray-400', r.author.handle))
	head.append(who)

	const meta = el('a', 'ml-auto text-gray-500 dark:text-gray-400 hover:underline whitespace-nowrap')
	meta.href = safeUrl(r.url) || '#'
	meta.target = '_blank'
	meta.rel = 'noreferrer'
	meta.textContent = `${dateFmt.format(new Date(r.date))} · ${NETWORKS[r.network]}`
	head.append(meta)

	li.append(head, el('p', 'pl-9 whitespace-pre-line break-words', r.text))

	if (r.replies?.length) {
		const ol = el('ol', 'mt-3 ml-3 pl-4 border-l-2 border-gray-200 dark:border-gray-800 space-y-3')
		r.replies.forEach((c) => ol.append(reply(c)))
		li.append(ol)
	}
	return li
}

async function load() {
	if (!root) return
	const res = await fetch(`/api/social?url=${encodeURIComponent(root.dataset.url)}`)
	if (!res.ok) return
	const data = await res.json()
	const links = Object.keys(ICONS)
		.filter((net) => safeUrl(data.links?.[net]))
		.map((net) => [net, data.links[net]])
	if (!links.length) return

	const linkBox = root.querySelector('[data-social="links"]')
	for (const [net, url] of links) {
		const a = el('a', 'u-syndication inline-flex text-gray-700 dark:text-gray-300')
		a.append(icon(net))
		a.title = a.ariaLabel = `Reply on ${NETWORKS[net]}`
		a.href = url
		a.target = '_blank'
		a.rel = 'syndication noreferrer'
		linkBox.append(a)
	}

	const { likes, reposts } = data.counts
	// Replies are counted from what's actually listed, so the number always
	// matches the replies on the page (X can count replies it won't return).
	const replies = countReplies(data.replies)
	if (!(likes + reposts + replies)) {
		const summary = root.querySelector('[data-social="summary"]')
		summary.textContent = 'No reactions yet. Be the first.'
		summary.hidden = false
	}

	facepile('likes', data.likes, Math.max(likes, data.likes.length), 'like')
	facepile('reposts', data.reposts, Math.max(reposts, data.reposts.length), 'repost')

	if (replies) {
		const box = root.querySelector('[data-social="replies"]')
		box.hidden = false
		heading(box.querySelector('h3'), replies, 'reply', 'replies')
		data.replies.forEach((r) => box.querySelector('ol').append(reply(r)))
	}

	root.hidden = false
}

load().catch((err) => console.warn('social:', err))
