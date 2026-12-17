---
templateEngineOverride: njk,md
metaTitle: Running a Local LLM on My Mac mini
metaDescription: Day 16 of Blogvent. My simple setup for running OpenAI's gpt-oss locally on a Mac mini with Ollama and pi.
title: Running a Local LLM on My Mac mini
description: My simple setup for running OpenAI's gpt-oss locally on a Mac mini with Ollama and pi.
socialText: "📝 Day 16 of #Blogvent. My simple setup for running OpenAI's gpt-oss locally on a Mac mini with Ollama and pi."
featuredImg: running-a-local-llm-on-my-mac-mini
subHeading: My simple setup for running OpenAI's gpt-oss locally on a Mac mini with Ollama and pi.
tags: ["Blogvent", "LLM", "Ollama", "Mac mini"]
date: 2026-12-16T12:00:00Z
updated:
published: true
---

<div class="col-start-3 col-end-9">

> Day 16 of [Blogvent](/tags/Blogvent/), where I publish one post per day until Dec. 25th.

Having a stout Mac mini (M4, 32GB) for a personal device, I wanted to utilize it for a local open-weight LLM, so I can use it for light productivity tasks, writing documentation, creating tests, or simple scripting. This allows me to have options if the task is too simple to burn tokens on my Claude Pro subscription. Also, it lets me handle private information without exposing it to the internet. Here are the simple steps to get you up and going without running into some problems I faced.

## What I used
- **[Ollama](https://ollama.com)** serves the model through a web server running on localhost.
- **gpt-oss:20b**, OpenAI's open-weight model, was the one that spec'd out best for my hardware based on [canirun.ai](https://canirun.ai). _Yours might be different_.
- **[pi](https://github.com/earendil-works/pi)** is a simple CLI harness. I started with `claude-code`, but the configuration was tricky to move between the different models. `pi` makes it easy to interface with multiple models. Thanks [Ezell](https://ezell.dev/)!

## 1. Install Ollama

```bash
brew update
brew install ollama
brew services start ollama
```

## 2. Check that the server is up

```bash
ollama --version
curl http://localhost:11434/api/version
```

## 3. Pull the model

```bash
ollama pull gpt-oss:20b
ollama show gpt-oss:20b
```

## 4. Test

```bash
ollama run gpt-oss:20b "Write a one-line zsh command that counts files in the current directory."
```

## 5. Install pi

```bash
brew install pi-coding-agent
pi --version
```

## 6. Connect pi to Ollama (Node.js v22.19 or higher required)

```bash
pi install npm:pi-ollama
```

## 7. Set the defaults

`~/.pi/agent/settings.json`:

```json
{
  "packages": ["npm:pi-ollama"],
  "defaultProvider": "ollama",
  "defaultModel": "gpt-oss:20b"
}
```

## 8. Give it standing instructions

Create a global `AGENTS.md` file in `~/.pi/agent/` for standing rules. This helps a lot with model drift and verbose responses.

```markdown
# Style
- Be terse. No preamble or explanations unless asked.
- Prefer short commands and minimal output.

# Safety
- Stay inside the current working directory. Never touch files outside it.
- Before moving, renaming, or deleting more than a few files: show the plan or script first and wait for "go".
- Never use `rm`. Move files to the Trash with `trash` instead.
- Never use sudo, edit shell profiles, or create LaunchAgents, cron jobs, or other background/system changes. Print the commands for me to run instead.
- Don't invent config keys or environment variables. If unsure a setting exists, say so.

# Correctness
- Verify results before saying a task is done (e.g. list the files after moving them).
- For duplicate detection, compare file contents (hashes), not names or sizes.
```

## 9. Try it

```bash
cd ~/Sites/some-project
pi
"summarize what script.sh does"
```

</div>
