---
templateEngineOverride: njk,md
metaTitle: Add llms.txt to Your 11ty Site
metaDescription: Day 19 of Blogvent. How to generate llms.txt files on every build of your 11ty site so AI can read it easily.
title: Add llms.txt to Your 11ty Site
description: How to generate llms.txt files on every build of your 11ty site so AI can read it easily.
socialText: "📝 Day 19 of #Blogvent. How to generate llms.txt files on every build of your 11ty site so AI can read it easily."
featuredImg: add-llms-txt-to-your-11ty-site
subHeading: How to generate llms.txt files on every build of your 11ty site so AI can read it easily.
tags: ["Blogvent", "11ty", "LLM"]
date: 2026-12-19T12:00:00Z
updated:
published: true
---

<div class="col-start-3 col-end-9">

> Day 19 of [Blogvent](/tags/Blogvent/), where I publish one post per day until Dec. 25th.

With more people using AI instead of a search engine, it's important that your website has a way for AI to easily read it and find what it needs. There's a proposed standard for websites to host an `llms.txt` file,[^1] so AI can navigate your site and digest it easily. You can also offer a more expanded version, `llms-full.txt`, with the full content of your site.

It's also important to define how you use AI yourself, and an AI manifesto is a good way to do that.[^2] You can read mine at [/ai](/ai/).

You can write the `llms.txt` files by hand, but that gets very tedious if you have a decent number of blog posts or pages. In my case, I used an 11ty plugin that generates them on every build, dynamically grabbing all of my pages and blog posts and putting them in the text files.[^3] Here are the simple steps to do it on your own [11ty](https://www.11ty.dev) site.

## 1. Install the plugin

Add [eleventy-plugin-llms](https://github.com/cmaas/eleventy-plugin-llms) to your project. It needs Eleventy 3.0 or higher.

```bash
pnpm add -D eleventy-plugin-llms
```

## 2. Add it to your config

Import the plugin in `eleventy.config.js`, then set your site URL and the header text for the top of the files.

```js
import eleventyPluginLlms from 'eleventy-plugin-llms'

export default function (eleventyConfig) {
	eleventyConfig.addPlugin(eleventyPluginLlms, {
		siteUrl: 'https://example.com',
		headerText: [
			'# My Site',
			'',
			'> A short description of your site.',
			'',
			'## Pages',
			''
		].join('\n')
	})
}
```

## 3. Exclude pages you don't want listed

Add this to the front matter of any page you want to leave out:

```yaml
excludeFromLlms: true
```

The plugin also skips anything with `draft: true` or `robots: noindex`.

## 4. Build and check the files

```bash
npx @11ty/eleventy
cat _site/llms.txt
```

You should now have two files in your output folder:

- [llms.txt](/llms.txt) is a list of links to your pages.
- [llms-full.txt](/llms-full.txt) has the full Markdown source of those pages.

## 5. Deploy it

Commit your config, `package.json`, and lockfile together, then push. After your site deploys, visit `/llms.txt` to see it live.

[^1]: [The /llms.txt file, v2.1](https://llmstxt.org/). Retrieved December 19, 2026.
[^2]: [The /ai 'manifesto'](https://www.bydamo.la/p/ai-manifesto). Posted March 4, 2024.
[^3]: [cmaas/eleventy-plugin-llms](https://github.com/cmaas/eleventy-plugin-llms). Retrieved December 19, 2026.

</div>
