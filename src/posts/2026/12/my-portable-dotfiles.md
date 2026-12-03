---
templateEngineOverride: njk,md
metaTitle: My Portable Dotfiles
metaDescription: Day 3 of Blogvent. A small, modular Zsh setup and one script to install it.
title: My Portable Dotfiles
description: A small, modular Zsh setup and one script to install it.
socialText: "📝 Day 3 of #Blogvent. A small, modular Zsh setup and one script to install it."
featuredImg: my-portable-dotfiles
subHeading: A small, modular Zsh setup and one script to install it.
tags: ["Blogvent", "Zsh", "Productivity"]
date: 2026-12-03T12:00:00Z
updated:
published: true
---

<div class="col-start-3 col-end-9">

> Day 3 of [Blogvent](/tags/Blogvent/), where I publish one post per day until Dec. 25th.

[https://github.com/conrmahr/dotfiles](https://github.com/conrmahr/dotfiles)

This repo holds my shell configuration for macOS and Warp, commonly known as "dotfiles". I moved away from `oh-my-zsh` to a small, modular setup where aliases, completion, exports, functions, history, and plugins each have their own file. [zinit](https://github.com/zdharma-continuum/zinit) installs itself on first launch and manages the plugins, including autosuggestions and a few borrowed `oh-my-zsh` snippets for [Git](https://git-scm.com/) and [Homebrew](https://brew.sh). [Powerlevel10k](https://github.com/romkatv/powerlevel10k) provides the prompt.

One install script sets up Homebrew packages and apps, symlinks the config into place, and downloads the prompt font. Done!
<small>The script expects Homebrew to be installed already.[^1]</small>

### Install My Core Packages and Casks
Instead of spending a whole workday downloading and setting up your core packages and casks, the script will do it all for you.
```bash
  declare -a packages=('vim' 'git' 'gh' 'tree' 'htop' 'wget' 'curl' 'rsync' 'openssl' 'ssh-copy-id' 'node' 'pnpm' 'python@3.15')
  declare -a casks=('1password' 'brave-browser' 'google-chrome' 'obsidian' 'raycast' 'slack' 'transmit' 'visual-studio-code' 'warp')
```

### Zsh Aliases, Functions, and Exports
The repo also includes some small helpers: `hs` searches history, `ff` finds files, `fs` searches inside them, and `fa` looks up aliases. Zinit also pulls in open-source alias plugins, like `OMZP::brew` and `OMZP::git`.

### Custom Folder for Local Changes Only
Machine-specific settings stay in a git-ignored folder called `zsh/custom/`. This allows you to install on multiple machines that might require different environment aliases, functions, and/or exports (personal and work).

[^1]: [Homebrew: The Package Manager for Everywhere](https://brew.sh). Retrieved December 3, 2026.
</div>
