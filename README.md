# #musicscience Bluesky feed

Source for the [#musicscience](https://bsky.app/profile/did:plc:em3ihtqv63pcsgyvtz6x3oa4/feed/musicscience) custom feed on Bluesky. It reads new posts from [Jetstream](https://github.com/bluesky-social/jetstream), keeps the ones that match music-science terms, serves them as a feed, and archives them in SQLite for research.

Forked in 2024 from [bluesky-social/feed-generator](https://github.com/bluesky-social/feed-generator).

## How it works

```mermaid
flowchart LR
  JS[Jetstream<br/>app.bsky.feed.post] --> SUB[src/subscription.ts<br/>+ src/filter.ts]
  SUB --> DB[(SQLite: post)]
  BSKY[Bluesky app] -- getFeedSkeleton --> ALG[src/algos/musicscience.ts]
  ALG --> DB
```

| File | Purpose |
|---|---|
| `src/filter.ts` | **Terms that put a post in the feed.** Edit this file to change the feed. |
| `src/subscription.ts` | Turns Jetstream events into archive rows; applies author deletions |
| `src/util/jetstream.ts` | WebSocket client with resume cursor and reconnect |
| `src/algos/musicscience.ts` | Serves the feed (newest first, cursor pagination) |
| `src/db/migrations.ts` | Schema. Add new migrations; never edit old ones |
| `scripts/publishFeedGen.ts` | Publishes the feed record (rarely needed) |
| `scripts/backup.sh` | Consistent SQLite backup with rotation |
| `docs/deploy.md` | Server setup and operations (Docker Compose + Caddy) |

## Local development

Requires Node 24 (`nvm use` reads `.nvmrc`).

```bash
nvm use
npm ci
cp .env.example .env    # defaults work for local dev
npm test                # unit tests
npm run dev             # starts on http://localhost:3000, archive in ./data/db.sqlite
```

Watch for `Found post by …` lines, then try:

```bash
curl "http://localhost:3000/xrpc/app.bsky.feed.getFeedSkeleton?feed=at://did:plc:em3ihtqv63pcsgyvtz6x3oa4/app.bsky.feed.generator/musicscience&limit=10"
```

## Changing the feed's terms

1. Edit `MATCH_TERMS` (or `MATCH_PATTERNS`, `MATCH_USERS`, `BANNED_USERS`) in `src/filter.ts`. Matching is case-insensitive substring matching, so `icmpc` also matches `#ICMPC2023`.
2. `npm test`
3. Commit, push, and redeploy (`docs/deploy.md`).

## Secrets

Credentials live only in `.env`, which is git-ignored. `BSKY_APP_PASSWORD` is needed only for `npm run publishFeed`, and it must be a Bluesky **App Password**. Leave it empty on the server. `scripts/check-secrets.sh` (also run in CI) fails if anything shaped like an app password is committed.

## Archive schema (`post` table)

`uri` (PK), `cid`, `replyParent`, `replyRoot`, `indexedAt`, `author` (DID), `text`, `createdAt`, `langs` (JSON), `record` (full post JSON), `matchedTerm`.

When an author deletes a post, the row is removed from the archive too. If you publish research from this data, report aggregates and follow Bluesky's developer guidelines.
