# Plan: r/musiccognition → Bluesky bot posts in the #musicscience feed

Status: **not started** (written 2026-11-30)

## Goal

When someone posts on https://www.reddit.com/r/musiccognition/, a bot account
posts a short summary and link on Bluesky, and that post appears in the
`#musicscience` feed.

## Why it needs a bot account

A feed generator only returns URIs of posts that already exist on Bluesky
(`getFeedSkeleton`), so it can't show outside content directly. The plan is:

```
r/musiccognition --poll--> reddit-bot container --createRecord--> @bot account
                                                                     |
                               bsky-ms feed <------ Jetstream -------+
```

The bot gets into the feed through `MATCH_USERS` in `src/filter.ts`, which
already exists. No feed-side logic changes are needed.

## Decisions to make before building

| Decision | Options | Leaning |
|---|---|---|
| Post content | (a) title + link only; (b) LLM summary + link | (a) first; add (b) later if wanted |
| Reddit access | (a) public `.json`/`.rss`; (b) OAuth "script" app | (b). Datacenter IPs get 403'd, as with `searchPosts` |
| Feed inclusion | (a) DID in `MATCH_USERS`; (b) bot adds `#musicscience` | (a). Saves characters and keeps the hashtag clean |
| Bot handle | e.g. `musiccog-reddit.bsky.social` or a subdomain handle | TBD |
| Backfill old Reddit posts? | none / last N | None; start from "now" so the feed isn't flooded |
| Mod permission | ask r/musiccognition mods first | Yes |

## Phase 0: Feasibility (on the Mac, about 30 min)

1. Check how active the subreddit is: count posts in the last 6–12 months from
   `https://www.reddit.com/r/musiccognition/new.json?limit=100`. If it's only a
   few posts a year, reconsider whether the bot is worth building.
2. From the droplet, `curl -I` the same URL with a descriptive User-Agent. If
   it returns 403, OAuth (or polling from somewhere else) is required.
3. Read Reddit's Data API terms and Developer Platform rules on redistributing
   content. Plan to post only title + short summary + link, never full bodies.
4. Message the subreddit's moderators about the bot.

## Phase 1: Accounts and secrets

1. Create the Bluesky bot account. Its bio should say it's automated, which
   subreddit it mirrors, and that it's run by @davidjohnbaker. Create an app
   password for it.
2. Register a Reddit app (type "script") under your Reddit account. Note the
   client id and secret.
3. Add these to `.env.example` (placeholders) and to `.env` locally and on the
   droplet (real values, never committed):
   ```
   REDDIT_BOT_ENABLED=false
   REDDIT_SUBREDDIT=musiccognition
   REDDIT_CLIENT_ID=
   REDDIT_CLIENT_SECRET=
   REDDIT_USERNAME=
   REDDIT_PASSWORD=
   REDDIT_USER_AGENT=bsky-ms-reddit-bot/1.0 (by /u/<you>)
   REDDIT_POLL_MINUTES=15
   BOT_BSKY_HANDLE=
   BOT_BSKY_APP_PASSWORD=
   BOT_SQLITE_LOCATION=/data/reddit-bot.sqlite
   ```
4. Make sure `scripts/check-secrets.sh` catches the new secret names.

## Phase 2: Code

New files, kept separate from the feed server so a bot failure can't take the
feed down:

- `src/redditBot/reddit.ts`
  - Gets an OAuth token (`POST https://www.reddit.com/api/v1/access_token`,
    password grant) and caches it until it expires.
  - `fetchNew(sub, limit=25)` calls `GET https://oauth.reddit.com/r/<sub>/new`.
  - Returns `{ id, title, permalink, url, author, created_utc, selftext, over_18, stickied }`.
  - Skips removed/deleted posts, NSFW posts, and stickied mod posts.
- `src/redditBot/format.ts`
  - Builds the post text, which must stay within 300 graphemes. Example:
    `New on r/musiccognition: "<title>"` plus the link. Truncate the title with
    an ellipsis if needed.
  - Uses `RichText.detectFacets()` from `@atproto/api` so the link is clickable.
  - Optional: an `app.bsky.embed.external` link card (title, description,
    thumbnail blob). It's nice to have, so add it once the basics work.
  - Pure functions, so they're unit-testable.
- `src/redditBot/state.ts`
  - Its own SQLite file (`BOT_SQLITE_LOCATION`) with a table
    `reddit_seen(redditId PRIMARY KEY, bskyUri, postedAt)`.
  - Uses a separate file, not a new migration in `src/db/migrations.ts`. That
    keeps the production feed DB untouched and avoids two containers writing
    to one SQLite file. If we'd rather have one DB, add migration `003`
    instead. Don't edit 001/002.
- `src/redditBot/index.ts`
  - On first run (empty table), marks all current posts as seen *without*
    posting them, so there's no flood.
  - Loop: fetch new posts → filter out ones already seen → post the oldest
    first → record each one right after posting. Post at most 3 per cycle, with
    a few seconds between posts.
  - On errors, logs them, backs off, and keeps running. If a post was made but
    recording it failed, the next cycle could post it again, so record
    immediately after posting and log loudly.
  - Supports a `--dry-run` flag that prints what it would post without posting.
  - Exits cleanly on SIGTERM.
- `src/filter.ts`: add the bot's DID to `MATCH_USERS`, with a comment.
- `package.json`: add `"redditBot": "node dist/redditBot/index.js"`.

`@atproto/api` 0.6.x already supports `agent.login` and `agent.post`, so no
`@atproto` upgrade is needed (see the pinning note in AGENTS.md).

### Optional: LLM summary (Phase 2b)

- `src/redditBot/summarise.ts` calls an LLM API with the title and `selftext`.
  The output is capped at about 200 characters, written in a neutral tone with
  no claims beyond the post.
- Falls back to title-only on any error or if the output is too long.
- Prefix or label the post as "AI summary" so readers know.
- Adds an API key to `.env`. Cost is negligible at this subreddit's volume.

## Phase 3: Tests (vitest, in `test/`)

- `format`: truncation at 300 graphemes, emoji and non-ASCII titles, facet
  byte offsets for the link.
- Seen-state: the first run seeds without posting; posts that were already
  seen are skipped; posting happens in chronological order.
- Filtering: removed, NSFW, and stickied posts are skipped.
- A mocked Reddit response fixture (no network calls in tests).
- The existing test that `banned_users/README.md` matches `BANNED_USERS` still passes.
- `npm run typecheck && npm test && scripts/check-secrets.sh`

## Phase 4: Deploy

1. Add a service to `docker-compose.yml`. It reuses the same image with a
   different command, so it can be restarted independently and can't crash
   the feed:
   ```yaml
   reddit-bot:
     build: .
     command: ["node", "dist/redditBot/index.js"]
     restart: unless-stopped
     env_file: .env
     volumes:
       - ./data:/data
     logging: { driver: json-file, options: { max-size: "10m", max-file: "3" } }
   ```
   It needs no ports because it only makes outbound requests.
2. Make sure `data/reddit-bot.sqlite` is owned by uid 1000, like `db.sqlite`.
3. Run a dry run first:
   `docker compose run --rm reddit-bot node dist/redditBot/index.js --dry-run`
4. Set `REDDIT_BOT_ENABLED=true`, then `docker compose up -d --build reddit-bot`
   and check `docker compose logs -f reddit-bot`.
5. Redeploy `feedgen` so the new `MATCH_USERS` entry takes effect.
6. Add the bot DB to `scripts/backup.sh`. It's small, but losing it means the
   bot re-seeds rather than reposting, which is fine.
7. Document it in `docs/deploy.md` and the README (what the bot is and how to
   turn it off).

## Risks and limits

- Reddit may still block the droplet's IP even with OAuth. If so, the fallback
  is polling from somewhere else, the same open problem as the 4-year
  backfill.
- Reddit API terms and policy can change, so keep a kill switch
  (`REDDIT_BOT_ENABLED`).
- Reposting users' content: post only titles and links, and remove posts on
  request (delete the Bluesky post, keep the row in `reddit_seen`).
- Low volume may make this not worth maintaining. Check in Phase 0.
- LLM summaries can misrepresent research posts. That's why Phase 2b is
  optional and labeled.

## Rough effort

About 200 lines of TypeScript plus tests, one compose service, and account
setup. Roughly a day, mostly testing and deployment.
