---
templateEngineOverride: njk,md
metaTitle: Web Command Palettes, Please
metaDescription: Day 8 of Blogvent. Every complex website should have a command palette.
title: Web Command Palettes, Please
description: Every complex website should have a command palette.
socialText: "📝 Day 8 of #Blogvent. Every complex website should have a command palette."
featuredImg: web-command-palettes-please
subHeading: Every complex website should have a command palette.
tags: ["Blogvent", "GitHub", "Productivity", "UX"]
date: 2026-12-08T22:00:00Z
updated:
published: true
---

<div class="col-start-3 col-end-9">

> Day 8 of [Blogvent](/tags/Blogvent/), where I publish one post per day until Dec. 25th.

https://x.com/github/status/2128966394305708259

This was an announcement by GitHub of what I think is a very underrated feature compared to all the other releases the team pumps out weekly. Navigating the complex hierarchy of their website without it has always been a point of frustration. You have your personal account's repos, your work's enterprise organization repos, repos you contribute to, personal settings... aaaaaaahhhhhhhhhhhh.

Oh, by the way, here are two pop-out menus and a search box to help you find what you're looking for. 🫣

{% figure 'github-home-menus', 'Screenshot of GitHub.com Expanded Menus', 'Screenshot of GitHub.com Expanded Menus' %}

Now a simple <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>, a keyword that matches where you need to go, and <kbd>Enter</kbd> will jump you there in less than a second. Bravo, GitHub, bravo. 👏

### Sublime Text 2
If you remember coding in a Notepad-style editor and then migrating to Sublime Text 2, you'll remember it introduced something revolutionary to the dev community: the command palette. I can still remember watching Wes Bos's [Sublime Text Power User](https://sublimetextbook.com/)[^1] videos, where he'd type a few keystrokes with [Emmet](https://emmet.io/), a Sublime plugin, to make 15 nested `<li>` tags in less than a second. Whoa, I wanna do that.

### Modern Navigation
As websites grew in complexity and features, the dev community took the next step and moved the command palette into websites. This broke the mental model of how we find things on websites. We've come a long way, baby...

- Text
- Graphical
- Flash (oh, how could I forget you)
- Drop-downs
- Mega-menus
- Search boxes

Now we could type what we wanted, rather than navigating the menus or search options the website strictly defined. "What org was that repo under again?" and "Is that under Settings or Profile?" are eliminated by typing the repo name or "notifications" and jumping directly to the result. Let's keep this going, making it easier for users to find what they need quickly, without battling the maze of menus we force upon them.

### Sites Implementing a Command Palette
- [GitHub](https://github.com) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd> ([Docs](https://docs.github.com/en/get-started/accessibility/github-command-palette))
- [Vercel](https://vercel.com/) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd> ([Docs](https://vercel.com/docs/dashboard-features/command-menu#using-the-command-menu-))
- [Netlify](https://www.netlify.com/) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd> (turn it on in Netlify Labs) ([Docs](https://docs.netlify.com/welcome/command-palette/))
- [Sentry](https://sentry.io) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>
- [Datadog](https://app.datadoghq.com) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>
- [CircleCI](https://app.circleci.com) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>
- [Todoist](https://todoist.com/app/) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>
- [Webflow](https://webflow.com/) - <kbd>Ctrl / Cmd</kbd> + <kbd>e</kbd>
- [PostHog](https://posthog.com/) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd> ([Docs](https://posthog.com/docs/cmd-k))
- [Stripe Docs](https://docs.stripe.com) - <kbd>/</kbd>
- [Metabase](https://www.metabase.com/) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>
- [Liam ERD](https://liambx.com/) - <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>

For more, see [stefanjudis/awesome-command-palette](https://github.com/stefanjudis/awesome-command-palette).[^2]

[^1]: [Sublime Text Power User](https://sublimetextbook.com/). Retrieved December 8, 2026.
[^2]: [stefanjudis/awesome-command-palette](https://github.com/stefanjudis/awesome-command-palette). Updated April 1, 2026.
</div>