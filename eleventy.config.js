import { DateTime } from 'luxon'
import fs from 'node:fs'
import pluginNavigation from '@11ty/eleventy-navigation'
import markdownIt from 'markdown-it'
import mila from 'markdown-it-link-attributes'
import markdownItAnchor from 'markdown-it-anchor'
import markdownItFootnote from 'markdown-it-footnote'
import pluginRss from '@11ty/eleventy-plugin-rss'
import pluginSyntaxHighlight from '@11ty/eleventy-plugin-syntaxhighlight'
import embedEverything from 'eleventy-plugin-embed-everything'
import eleventyPluginLlms from 'eleventy-plugin-llms'
import { xUsername, fediverseHandle } from './lib/socials.js'

export default function (eleventyConfig) {
	eleventyConfig.addPassthroughCopy('./src/css/styles.css')
	eleventyConfig.addPassthroughCopy('./src/browserconfig.xml')
	eleventyConfig.addPassthroughCopy('./src/site.webmanifest')
	eleventyConfig.addPassthroughCopy('./src/img')
	eleventyConfig.addPassthroughCopy('./src/js')
	eleventyConfig.addPassthroughCopy('./src/_redirects')

	eleventyConfig.addPlugin(pluginNavigation)
	eleventyConfig.addPlugin(pluginRss)
	eleventyConfig.addPlugin(pluginSyntaxHighlight)
	eleventyConfig.addPlugin(embedEverything, {
		add: ['twitter', 'soundcloud', 'youtube']
	  });
	eleventyConfig.addPlugin(eleventyPluginLlms, {
		siteUrl: 'https://conr.dev',
		headerText: [
			'# conr.dev',
			'',
			'> The personal blog and portfolio of Conor Meagher. Tech posts to educate, elevate, but mostly entertain.',
			'',
			'## Pages',
			''
		].join('\n')
	})

	eleventyConfig.setDataDeepMerge(true)

	// Drafts: posts without `published: true` are left out of production
	// builds entirely (no page, feed, sitemap or prev/next link), but still
	// render under `npm start` so they can be previewed locally.
	eleventyConfig.addPreprocessor('drafts', 'md', (data) => {
		const isPost = data.tags?.includes('posts')
		if (isPost && !data.published && process.env.ELEVENTY_RUN_MODE === 'build') {
			return false
		}
	})
	// Lets listings show drafts (with a badge) under `npm start` only.
	eleventyConfig.addGlobalData('showDrafts', () => process.env.ELEVENTY_RUN_MODE !== 'build')

	eleventyConfig.addFilter('xUsername', xUsername)
	eleventyConfig.addFilter('fediverseHandle', fediverseHandle)
	// A post's own tags, without the internal `posts`/`works` collection tags.
	eleventyConfig.addFilter('postTags', (tags = []) => tags.filter((t) => t !== 'posts' && t !== 'works'))

	eleventyConfig.addShortcode('respimg', (path, alt, style) => {
		const fetchBase = `https://res.cloudinary.com/${eleventyConfig.cloudinaryCloudName}/image/upload/`
		const src = `${fetchBase}q_auto,f_auto,w_400/conr.dev/${path}.${eleventyConfig.format}`
		const srcset = eleventyConfig.srcsetWidths
			.map(({ w, v }) => {
				return `${fetchBase}dpr_auto,q_auto,w_${w}/conr.dev/${path}.${eleventyConfig.format} ${v}w`
			})
			.join(', ')

		return `<img class="${
			style ? style : ''
		}" loading="lazy" src="${src}" srcset="${srcset}" alt="${
			alt ? alt : ''
		}" width="400" height="300" sizes="100vw">`
	})

	eleventyConfig.addShortcode('figure', (path, alt, caption) => {
		const fetchBase = `https://res.cloudinary.com/${eleventyConfig.cloudinaryCloudName}/image/upload/`
		const src = `${fetchBase}q_auto,f_auto,w_400/conr.dev/${path}.${eleventyConfig.format}`
		const srcset = eleventyConfig.srcsetWidths
			.map(({ w, v }) => {
				return `${fetchBase}dpr_auto,q_auto,w_${w}/conr.dev/${path}.${eleventyConfig.format} ${v}w`
			})
			.join(', ')

		return `<figure class="mb-10"><img loading="lazy" src="${src}" srcset="${srcset}" alt="${
			alt ? alt : ''
		}" width="400" height="300"><figcaption class="text-center text-sm mt-3 text-gray-600 dark:text-gray-200">${
			caption ? caption : ''
		}</figcaption></figure>`
	})

	// https://github.com/eeeps/eleventy-respimg
	eleventyConfig.cloudinaryCloudName = 'conrmahr'
	eleventyConfig.srcsetWidths = [
		{ w: 400, v: 400 },
		{ w: 600, v: 600 },
		{ w: 768, v: 768 },
		{ w: 820, v: 820 },
		{ w: 1240, v: 1240 }
	]
	eleventyConfig.format = 'webp'
	eleventyConfig.fallbackWidth = 800

	/* Markdown Overrides */
	let markdownLibrary = markdownIt({
		html: true,
		breaks: true,
		linkify: true

	})
		.use(mila, {
			pattern: /^(?!(https:\/\/conormeagher\.com|#)).*$/gm,
			attrs: {
				target: '_blank',
				rel: 'noreferrer'
			}
		})
		.use(markdownItAnchor, {
			permalink: markdownItAnchor.permalink.ariaHidden({
				class: 'direct-link text-gray-400 dark:text-gray-600',
				symbol: '#',
				placement: 'after'
			})
		})
		.use(markdownItFootnote)

	markdownLibrary.renderer.rules.footnote_block_open = () =>
		'<section class="footnotes col-start-3 col-end-9" aria-label="Footnotes">\n' +
		'<ol class="footnotes-list">\n'
	eleventyConfig.setLibrary('md', markdownLibrary)

	eleventyConfig.addFilter('readableDate', (dateObj) => {
		return DateTime.fromJSDate(dateObj, { zone: 'utc' }).toFormat('dd LLL yyyy')
	})

	// https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
	eleventyConfig.addFilter('htmlDateString', (dateObj) => {
		return DateTime.fromJSDate(dateObj, { zone: 'utc' }).toFormat('yyyy-LL-dd')
	})

	// Get the first `n` elements of a collection.
	eleventyConfig.addFilter('head', (array, n) => {
		if (n < 0) {
			return array.slice(n)
		}

		return array.slice(0, n)
	})

	eleventyConfig.addFilter('min', (...numbers) => {
		return Math.min.apply(null, numbers)
	})

	eleventyConfig.addCollection('tagList', function (collection) {
		let tagSet = new Set()
		collection.getAll().forEach(function (item) {
			if ('tags' in item.data) {
				let tags = item.data.tags

				tags = tags.filter(function (item) {
					switch (item) {
						// internal tags; tags.njk builds one page per tag in this list
						case 'works':
						case 'posts':
							return false
					}

					return true
				})

				if (item.data.published) {
					for (const tag of tags) {
						tagSet.add(tag)
					}
				}
			}
		})

		// sort so the tag list order is stable between builds
		return [...tagSet].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
	})

	return {
		dir: {
			input: 'src',
			output: '_site',
			data: '_data',
			includes: '_components',
			layouts: '_layouts'
		}
	}
}