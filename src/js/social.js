// Renders backfed likes/reposts/replies from /api/social into #social.
// Everything is built with textContent, so no remote HTML ever reaches the page.
const root = document.getElementById('social')

const NETWORKS = {
	bluesky: 'Bluesky',
	mastodon: 'Mastodon',
	x: 'X',
}
const FACE_LIMIT = 40
const dateFmt = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

const el = (tag, cls, text) => {
	const n = document.createElement(tag)
	if (cls) n.className = cls
	if (text != null) n.textContent = text
	return n
}
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : null)

function avatar(person, size = 'w-9 h-9') {
	const src = safeUrl(person.avatar)
	if (src) {
		const img = el('img', `${size} rounded-full bg-gray-200 dark:bg-gray-700 object-cover`)
		img.src = src
		img.alt = ''
		img.loading = 'lazy'
		img.decoding = 'async'
		img.width = img.height = 36
		return img
	}
	return el('span', `${size} rounded-full bg-gray-300 dark:bg-gray-700 inline-flex items-center justify-center text-xs font-bold`, (person.name || '?')[0])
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

function facepile(key, people, total, verb) {
	const box = root.querySelector(`[data-social="${key}"]`)
	if (!total) return
	box.hidden = false
	box.querySelector('h3').textContent = plural(total, verb)
	const ul = box.querySelector('ul')
	for (const p of people.slice(0, FACE_LIMIT)) {
		const li = el('li', '-ml-2')
		const img = avatar(p)
		img.classList.add('ring-2', 'ring-white', 'dark:ring-gray-900', 'hover:scale-110', 'transition-transform')
		li.append(personLink(p, img))
		ul.append(li)
	}
	const rest = total - Math.min(people.length, FACE_LIMIT)
	if (rest > 0) {
		ul.append(el('li', '-ml-2 w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 ring-2 ring-white dark:ring-gray-900 inline-flex items-center justify-center text-xs font-bold', `+${rest}`))
	}
}

function reply(r) {
	const li = el('li', '')
	const head = el('div', 'flex items-center gap-3 mb-1')
	head.append(personLink(r.author, avatar(r.author)))

	const who = el('div', 'leading-tight text-sm')
	const name = personLink(r.author, el('span', 'font-semibold text-gray-900 dark:text-white hover:underline', r.author.name))
	who.append(name, el('span', 'block text-gray-500 dark:text-gray-400', r.author.handle))
	head.append(who)

	const meta = el('a', 'ml-auto text-xs text-gray-500 dark:text-gray-400 hover:underline whitespace-nowrap')
	meta.href = safeUrl(r.url) || '#'
	meta.target = '_blank'
	meta.rel = 'noreferrer'
	meta.textContent = `${dateFmt.format(new Date(r.date))} · ${NETWORKS[r.network]}`
	head.append(meta)

	li.append(head, el('p', 'pl-12 whitespace-pre-line break-words text-base', r.text))

	if (r.replies?.length) {
		const ol = el('ol', 'mt-4 ml-4 pl-6 border-l-2 border-gray-200 dark:border-gray-800 space-y-4')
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
	const links = Object.entries(data.links || {}).filter(([, u]) => safeUrl(u))
	if (!links.length) return

	const linkBox = root.querySelector('[data-social="links"]')
	for (const [net, url] of links) {
		const a = el('a', 'u-syndication text-sm font-bold tracking-tight py-1 px-3 rounded-full text-purple-800 bg-purple-100 hover:text-purple-100 hover:bg-purple-800 dark:text-yellow-900 dark:bg-yellow-400 dark:hover:bg-yellow-200 transition-colors', NETWORKS[net])
		a.href = url
		a.target = '_blank'
		a.rel = 'syndication noreferrer'
		linkBox.append(a)
	}

	const { likes, reposts, replies } = data.counts
	root.querySelector('[data-social="summary"]').textContent =
		likes + reposts + replies
			? [plural(likes, 'like'), plural(reposts, 'repost'), plural(replies, 'reply', 'replies')].join(' · ')
			: 'No reactions yet. Be the first.'

	facepile('likes', data.likes, Math.max(likes, data.likes.length), 'like')
	facepile('reposts', data.reposts, Math.max(reposts, data.reposts.length), 'repost')

	if (data.replies.length) {
		const box = root.querySelector('[data-social="replies"]')
		box.hidden = false
		box.querySelector('h3').textContent = plural(replies, 'reply', 'replies')
		data.replies.forEach((r) => box.querySelector('ol').append(reply(r)))
	}

	root.hidden = false
}

load().catch((err) => console.warn('social:', err))
