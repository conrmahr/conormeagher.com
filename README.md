## conr.dev

Cloned from https://github.com/kailoon/kailoon.com, @kailoon is the 🐐.

> Simple portfolio blog built using [11ty](https://www.11ty.dev/) and [tailwindcss](http://tailwindcss.com/) based on [11ty base blog](https://github.com/11ty/eleventy-base-blog) Now come with dark mode.

## Drafts

Posts without `published: true` are drafts. Production builds leave them out entirely: no page, RSS or JSON feed entry, sitemap entry, tag page, or previous/next link. `npm start` still renders them, so you can preview a draft at its URL locally.

To publish a draft, set `published: true` and `date` to today, then push to `main`. The deploy builds the post and shares it to Bluesky, Mastodon and X.

## Social syndication (POSSE + backfeed)

Published posts get shared to Bluesky, Mastodon and X automatically, and each post page shows the likes, reposts and replies they collect.

- `src/syndication.njk` builds `/syndication.json`, a manifest of published posts.
- `netlify/functions/deploy-succeeded.mjs` runs after every **production** deploy. It posts every published post dated within the last `SYNDICATE_MAX_AGE_DAYS` (default 7) that hasn't been posted yet, then saves the resulting post IDs in Netlify Blobs (store `syndication`). A network that fails is retried on the next deploy.
- `netlify/functions/social.mjs` serves `GET /api/social?url=/posts/…/`. It merges reactions from every network and is cached on Netlify's CDN for 15 minutes per post. X charges per request, so X counts are also kept in Netlify Blobs and refreshed at most every 6 hours.
- `src/_components/_social.njk` and `src/js/social.js` render the reactions under published posts. The section stays hidden until the post has been syndicated.

### Environment variables (Netlify → Site configuration → Environment variables)

Account handles, the Mastodon instance and the X username all come from `socials` in `src/_data/metadata.json`, so only secrets go here. Each network is optional, and any network without credentials is skipped.

| Network  | Variables |
| -------- | --------- |
| Bluesky  | `BLUESKY_APP_PASSWORD` (Settings → App passwords), optional `BLUESKY_SERVICE` if your PDS isn't bsky.social |
| Mastodon | `MASTODON_ACCESS_TOKEN` (Preferences → Development → New application, scope `write:statuses`) |
| X        | `X_CLIENT_ID`, `X_CLIENT_SECRET` (OAuth 2.0 keys) and `X_REFRESH_TOKEN` (see below); optional `X_BEARER_TOKEN` for like/repost/reply counts |

On X only counts are backfed. Listing likers and replies needs X's paid read API.

#### Connecting X

X apps created from December 2026 can't use OAuth 1.0a, so posting uses OAuth 2.0 with a refresh token.

1. In the X developer console, open your app's **User authentication settings**: set permissions to **Read and write**, type **Web App (confidential client)**, and add the callback URL `http://127.0.0.1:8787/callback`.
2. Sign in once with the OAuth 2.0 authorization code flow (PKCE), scopes `tweet.read tweet.write users.read offline.access`, while signed in as the account that should post.
3. Save the printed refresh token in Netlify as `X_REFRESH_TOKEN` and redeploy.

X replaces the refresh token every time it's used, so the function keeps the latest one in Netlify Blobs (`auth/x` in the `syndication` store). `X_REFRESH_TOKEN` only seeds it. If posting to X starts failing with `invalid_request` or `invalid_grant`, sign in again and save the new refresh token.

### Front matter

```yaml
syndicate: false            # never auto-post this post
socialText: Custom blurb    # the whole post text, shown above the link card (falls back to metaDescription)
syndication:                # link posts you shared by hand (older posts, or a manual thread)
  bluesky: https://bsky.app/profile/<handle>/post/<id>
  mastodon: https://<instance>/@<user>/<id>
  x: https://x.com/<user>/status/<id>
```

Links set by hand are recorded on the next production deploy and are never re-posted.
