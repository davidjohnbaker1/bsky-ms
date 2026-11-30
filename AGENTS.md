# Project notes for AI assistants

- Node 24 LTS (`.nvmrc`); package manager is **npm** (not yarn). Run commands after `source ~/.nvm/nvm.sh && nvm use`.
- Checks before committing: `npm run typecheck && npm test && scripts/check-secrets.sh`.
- Ingestion uses **Jetstream** (`src/util/jetstream.ts`), not the CBOR firehose. The 2023 `@atproto/*` firehose code could not parse the current relay and was removed.
- `src/lexicon/` is generated code from 2023, used only to serve `getFeedSkeleton`/`describeFeedGenerator`. Don't hand-edit it.
- Pinned on purpose: `kysely` stays on 0.28.x (0.29 is ESM-only and this project is CommonJS); `@atproto/*` stays on its old versions until there's a deliberate migration. The remaining `npm audit` zod advisory comes from those packages; inbound data is small, size-limited XRPC params.
- DB changes: add a new numbered migration in `src/db/migrations.ts` and update `src/db/schema.ts`. Never edit existing migrations, because production data depends on them.
- Never commit `.env`, `data/`, or backups. Never print secrets.
- Deployment is Docker Compose + Caddy on a droplet; see `docs/deploy.md`.
- Commits use author `davidjohnbaker1 <davidjohnbaker1@gmail.com>`. No git identity is configured on the Mac, so pass it via `GIT_AUTHOR_*`/`GIT_COMMITTER_*` env vars. The user pushes; don't push without asking.
- The user is learning Docker. Explain the *why* behind server and Docker steps. The user runs all droplet commands.
- **Never put server login/SSH instructions, IPs, or usernames in tracked files.** They live only in the gitignored `.posit/` (e.g. the `ban-users` skill).
- Banning accounts: use the `ban-users` skill. `banned_users/README.md` (public table) must match `BANNED_USERS`; the server purges their archived posts at startup.

## Status (last session: 2026-11-27)

- **Feed is live.** `#musicscience` is served from `bsky-ms.davidjohnbaker.dev`, a DigitalOcean droplet (Ubuntu 24.04, 1 GB, NYC). The repo lives at `/opt/bsky-ms`.
  - Docker is installed from Docker's apt repo, and there's a 1 GB swapfile.
  - The DO Cloud Firewall allows 22, 80, 443/tcp, and 443/udp.
  - DNS is the `bsky-ms` A record (Squarespace Domains, old Google Domains nameservers), TTL lowered.
  - The reboot test passed. Bluesky AppView reports `isOnline/isValid: true`; 67 likes preserved.
- **Archive:** 193 posts in `data/db.sqlite`, from a 1-year search backfill plus the live stream.
- **Old app password:** the one leaked in the 2024 `init` commit has been revoked by the user and removed from the code. It still exists in git history.
- **Code:** all commits are pushed (`main` at `8477b90`). Tracked terms were updated (see `src/filter.ts` and the README table).
- **Local only (untracked):** `README.html`, `README_files/` (rendered by the user), `agent_files.md` (original relaunch notes, now superseded by README/docs), and `.posit/`.

## Open items (pick up here)

1. **4-year backfill: unresolved.**
   - Goal: `--days 1461`. From the droplet, every `api.bsky.app/xrpc/app.bsky.feed.searchPosts` request for `musicscience` returns HTTP 403 even after the built-in retries. It's an HTML block page (bot protection), most likely an IP/reputation block on the droplet after many searches.
   - The same requests return 200 from the Mac.
   - Planned workaround, attempted but the user reported it "not working" with no details yet. Ask what failed first.
     1. On the Mac: `FEEDGEN_SQLITE_LOCATION=./data/backfill.sqlite node dist/backfill.js --days 1461`
     2. `scp` the file to `/opt/bsky-ms/backups/`
     3. On the droplet: `ATTACH` it and `INSERT OR IGNORE INTO post (...explicit columns...) SELECT ... FROM b.post`, using `.timeout 10000`
     4. Check `ls -ln data/` stays `1000:1000`. Take a backup first.
   - Alternatives:
     - Add `--out/--in` JSONL options to `src/backfill.ts`.
     - Retry from the droplet after a cool-down (`curl` the search URL; expect 200).
   - `MAX_PAGES_PER_TERM = 20` caps each term at 2,000 results. A `searched 2000` line means the cap was hit.
   - Once working, add the Mac-side backfill/merge steps to `docs/deploy.md`.
2. **Confirm the nightly backup cron:** `crontab -l` on the droplet should contain `17 3 * * * cd /opt/bsky-ms && scripts/backup.sh >> backups/backup.log 2>&1`. Backups are on-droplet only; consider DO droplet backups or periodic `scp` off-box.
3. **Moderation decisions.** Two AI-content accounts banned on 2026-11-30 (see `banned_users/README.md`). Remaining candidates:
   - `@zomartmarketplace.bsky.social` (`did:plc:xynfxcqy4yyjudtzxefxesma`), which looks like a spam/marketplace account using `#musicscience`
   - `@rrenizerse.bsky.social`, an off-topic "musicc mann" post

   Use the `ban-users` skill.
4. **Optional cleanup:**
   - Add `README.html` and `README_files/` to `.gitignore`, or delete them.
   - Decide whether to keep `agent_files.md`.
   - Optionally scrub the old password from git history (`git filter-repo` plus force-push). It's harmless now that it's revoked.
   - Enable GitHub secret scanning and push protection in the repo settings.
5. **Ideas not started:**
   - Caddy access logging, so failed feed requests are visible.
   - A GitHub issue template for conference requests.
   - An R script to download the latest backup and summarise posts per term over time.
   - The `music cognition` / `music psychology` phrases were considered but not added; they're noisier than the compound hashtags.
   - Re-check terms before ICMPC–ESCOM 2027 (Helsinki, 16–20 Aug 2027) and the next SMPC.
6. **Known limits:**
   - `npm audit` reports high-severity zod advisories via the old `@atproto/*` packages; removing them needs an `@atproto` migration.
   - Redeploys (`docker compose up -d --build`) cause a few seconds of "feed unavailable".
