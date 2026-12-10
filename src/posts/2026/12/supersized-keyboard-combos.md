---
templateEngineOverride: njk,md
metaTitle: Supersized Keyboard Combos
metaDescription: Day 9 of Blogvent. What if we had common keyboard combos across modern web apps?
title: Supersized Keyboard Combos
description: What if we had common keyboard combos across modern web apps?
socialText: "📝 Day 9 of #Blogvent. What if we had common keyboard combos across modern web apps?"
featuredImg: supersized-keyboard-combos
subHeading: What if we had common keyboard combos across modern web apps?
tags: ["Blogvent", "W3C", "UX"]
date: 2026-12-09T12:00:00Z
updated:
published: true
---

<div class="col-start-3 col-end-9">

> Day 9 of [Blogvent](/tags/Blogvent/), where I publish one post per day until Dec. 25th.

When writing my blog post yesterday, [Web Command Palettes, Please](/posts/2026/12/web-command-palettes-please/), I noticed that the command palette keyboard combo is <kbd>Ctrl / Cmd</kbd> + <kbd>p</kbd> for Sublime Text 2 and VS Code, but for GitHub, it's <kbd>Ctrl / Cmd</kbd> + <kbd>k</kbd>. That's a shame. What if we standardized these keyboard combos for apps and complex websites, and there was an organization that made these standards?

There are plenty of standards for operating systems: IBM's Common User Access (CUA)[^1] guidelines, which Windows adopted, Apple's Human Interface Guidelines[^2], and GNOME's own HIG[^3]. These define which shortcuts apps should respect on that platform. But what about across web apps or complex websites?

After some research, I found that the World Wide Web Consortium (W3C) has a WCAG 3 draft, "Standard Keyboard Navigation & Operation Keys,"[^4] that lists the canonical set of keys expected to work for keyboard-only navigation: <kbd>Tab</kbd> / <kbd>Shift + Tab</kbd>, <kbd>Arrow keys</kbd>, <kbd>Enter</kbd>, <kbd>Space</kbd>, <kbd>Escape</kbd>, <kbd>Home / End</kbd>, <kbd>Ctrl + /</kbd>.

I propose adding the following keyboard combos to this draft or a future one. Modern interfaces should let users go "mouse-less," making these combos part of their muscle memory across websites, web apps, Progressive Web Apps (PWAs) and developer applications.

### Proposed Keyboard Combos
- Command Palette - <kbd>Ctrl / Cmd</kbd> + <kbd>p</kbd>
- Search - <kbd>Ctrl / Cmd</kbd> + <kbd>/</kbd>
- Settings - <kbd>Ctrl / Cmd</kbd> + <kbd>,</kbd>
- Help/Docs - <kbd>Ctrl / Cmd</kbd> + <kbd>?</kbd>

[^1]: [IBM Systems Application Architecture: Common User Access](https://ieeexplore.ieee.org/document/197773). Published January 27, 1989.
[^2]: [Keyboards | Apple Developer Documentation](https://developer.apple.com/design/human-interface-guidelines/keyboards#Standard-keyboard-shortcuts). Retrieved December 9, 2026.
[^3]: [GNOME Human Interface Guidelines](https://developer.gnome.org/hig/). Retrieved December 9, 2026.
[^4]: [Standard Keyboard Navigation & Operation Keys and Techniques](https://github.com/w3c/wcag3/wiki/Standard-Keyboard-Navigation-&-Operation-Keys-and-Techniques). Updated January 23, 2026.
</div>
