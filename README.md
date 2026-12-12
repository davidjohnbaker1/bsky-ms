# #musicscience Bluesky feed

[**#musicscience**](https://bsky.app/profile/did:plc:em3ihtqv63pcsgyvtz6x3oa4/feed/musicscience) is a custom Bluesky feed for music cognition, music psychology, and the science of music. It collects posts that mention the community's hashtags and conferences into one place. Pin it in the Bluesky app to follow along.

Run by [@davidjohnbaker.bsky.social](https://bsky.app/profile/davidjohnbaker.bsky.social).

## How to get your post in the feed

Put **any one** of the tracked tags in the text of your post:

| | Tracked ✅ | Not tracked ❌ |
|---|---|---|
| Community | `#musicscience` | `musicscience` (no #), `music and science`, `#musicpsych`, `#musicpsychology`, `#musiccognition`, `#musicperception`, `#musicneuroscience` |
| ICMPC | `#ICMPC` + anything after it, e.g. `#ICMPC19`, `#ICMPC2027`, `#ICMPCESCOM2027` | |
| ESCOM | `#ESCOM2027`, `#ESCOM13`, `#ESCOM12` | `#ESCOM` |
| SMPC | `#SMPC2027`, `#SMPC27`, `#SMPC2026`, `#SMPC26`, `#SMPC2024`, `#SMPC24` | `#SMPC` |
| APSCOM | `#APSCOM2026` | `#APSCOM` |
| Other meetings | `#SysMus`, `#Neuromusic` | `#RPPW` |
| Emoji | 🎧🧪<br>🎧🔬<br>🎧🧬<br>🎧⚕️<br>🎧🥼<br>🎧📏<br>🎧⚙️<br>🎧🧠<br>🎵🧪<br>🎵🔬<br>🎵🧬<br>🎵⚕️<br>🎵🥼<br>🎵📏<br>🎵⚙️<br>🎵🧠<br>🎻🧠 | 🎧 🧪 (any pair with a space between) |

Capitals don't matter. Only the text of the post counts, not image alt text or link previews. Full details are [below](#what-gets-a-post-into-the-feed).

- [What gets a post into the feed](#what-gets-a-post-into-the-feed)
- [What is saved](#what-is-saved)
- [Moderation and excluded accounts](#moderation-and-excluded-accounts)
- [Add your conference or hashtag](#add-your-conference-or-hashtag)
- [Maintainer notes](#maintainer-notes)

---

## What gets a post into the feed

A post appears in the feed if its **text** contains any of the terms below. Matching ignores case. Inside @mentions and links, a term only counts at the start of a word, so `@sysmus.bsky.social` matches `sysmus` but `@sydosysmusic.bsky.social` does not.

| Kind | Terms |
|---|---|
| Community tag | `#musicscience` |
| ICMPC & ESCOM | `icmpc` (every ICMPC, e.g. `#ICMPC2027`, `ICMPC19`), `escom2027`, `icmpc19`, `icmpcescom2027`, `escom13`, plus past `escom12` |
| SMPC | `smpc2026`, `smpc26`, `smpc2027`, `smpc27`, plus past `smpc2024`, `smpc24` |
| APSCOM | `apscom2026` (Asia-Pacific Society for the Cognitive Sciences of Music) |
| Other meetings | `sysmus` (SysMus student conference), `neuromusic` (Neurosciences and Music) |
| Emoji pairs | 🎧 or 🎵 directly followed by one of 🧪 🔬 🧬 ⚕️ 🥼 📏 ⚙️ 🧠, plus 🎻🧠 |

Coming up: the joint **ICMPC–ESCOM 2027** conference, Helsinki and online, 16–20 August 2027. Use `#ICMPC19`, `#ESCOM2027` or `#ICMPCESCOM2027`.

How matching works:

- **Case doesn't matter.** `#ICMPC2023`, `#icmpc2023`, and `ICMPC 2023` all match.
- **A term can appear inside a longer word.** For example, `icmpc` matches `#ICMPC2025` and `ICMPC17`, and `smpc24` matches `#SMPC24`. You don't need the `#`.
- **Emoji pairs must have no space between them**, e.g. `🎵🧠`.
- **Only the post's text is checked.** Image alt text, link previews, and quoted posts are not searched. Reposts don't count; replies and quote posts do if their own text matches.
- **Coverage starts when the feed's server is running.** The feed can't pick up posts made while it was offline.

The authoritative list is `MATCH_TERMS` in [`src/filter.ts`](src/filter.ts).

## What is saved

Besides showing posts in the feed, the server keeps an archive of **matched posts only**, for research on how the music-science community uses Bluesky. It does not store anything about the rest of Bluesky.

For each matched post it stores:

| Saved | Details |
|---|---|
| Post identifiers | The post's `at://` URI and content hash (CID), plus the URIs of the post it replies to and of the thread's root post |
| Author | The author's DID (a permanent account ID like `did:plc:…`). Handles and display names are not stored. |
| Content | The post text, its language tags, when it was written, and the full post record as Bluesky publishes it (including links, mentions, and references to attached images) |
| Feed metadata | When the feed saw the post, and which term matched |

**Not saved:** images or video files, likes, reposts, follower lists, profiles, or any post that didn't match a term.

**Deletions are respected.** If you delete a post on Bluesky, it's removed from the feed *and* from the archive.

**Research use.** Any analysis published from the archive will report aggregate patterns (e.g. term usage over time) rather than republish individual posts. Everything stored is already public on Bluesky.

**Opting out.** You can ask to have your posts excluded at any time; see [Moderation and excluded accounts](#moderation-and-excluded-accounts).

## Moderation and excluded accounts

The feed is curated by its maintainer. The maintainer may exclude any account from the feed and archive at their discretion, for example for:

- spam, advertising, or automated posting that uses the feed's tags
- off-topic or abusive posts
- a request from the account owner (opt-out)

**Spam advertising.** Anything that feels like spam advertising will get the account excluded, even if it mentions music, the brain, or hearing. Examples include product or supplement promotions, link-shortener sales links, marketplace listings, and engagement bait. This is a judgment call by the maintainer, and one post is enough. If you are a researcher or organisation sharing your own work, events, or publications, that is welcome and is not treated as advertising.

An excluded account's posts stop appearing in the feed. Posts already stored are removed from the archive.

**Opting out of the feed.** Message [@davidjohnbaker.bsky.social](https://bsky.app/profile/davidjohnbaker.bsky.social) or [open an issue](https://github.com/davidjohnbaker1/bsky-ms/issues/new). Opt-out requests are always granted, and they are listed below without your handle.

**Appealing an exclusion.** If you think your account was excluded by mistake, message the maintainer or open an issue. Exclusions can be reversed.

### Currently excluded accounts

The list of excluded accounts, with evidence and reasons, is in [`banned_users/README.md`](banned_users/README.md). It mirrors `BANNED_USERS` in [`src/filter.ts`](src/filter.ts), which is what the server actually enforces.

## Add your conference or hashtag

Organising a conference, or using a tag that belongs in this feed? Suggestions are welcome. There are two ways:

### Option 1: Open an issue (no coding)

[Open an issue](https://github.com/davidjohnbaker1/bsky-ms/issues/new) with:

- the conference or community name and a link
- the tag(s) people will use (e.g. `#SMPC2028`)
- dates, if it's an event

### Option 2: Open a pull request

You can do this entirely in the browser.

1. Open [`src/filter.ts` in GitHub's editor](https://github.com/davidjohnbaker1/bsky-ms/edit/main/src/filter.ts). GitHub will offer to fork the repository for you; accept.
2. Add your term to `MATCH_TERMS`, under the `// Conferences` comment. Write it **in lowercase**, as one entry per term:
   ```ts
     // Conferences
     'icmpc',
     ...
     'smpc2028', // SMPC 2028, City, https://...
   ```
3. Commit to a new branch and click **Create pull request**. In the description, say what the conference is and link to it.

Automated checks run on every pull request. If you'd like to add a test as well, add a line to the first block of [`test/filter.test.ts`](test/filter.test.ts):

```ts
expect(matchPost('See you at #SMPC2028!', 'did:x')).toBe('smpc2028')
```

### Choosing a good term

- **Be specific.** Because terms also match inside longer words, short or common terms produce false matches. Real examples that were rejected for this feed:
  - `smpc` alone matches pharmacology posts about drug "SmPCs".
  - `escom` alone matches posts about a Mexican engineering school.
  - `rppw` turns up inside YouTube links.
  - `sempre` is Portuguese and Italian for "always".

  Conference acronyms with a year (`smpc2026`) or distinctive acronyms (`icmpc`) work well.
- **You don't need separate `#` versions or case variants.** `smpc2028` already covers `#SMPC2028`.
- **Long-term vs. one-off.** If a conference uses the same acronym every year and it's distinctive, the bare acronym (like `icmpc`) covers future years automatically.

Once a change is merged and deployed, the feed picks up matching posts from that point on.

---

## Maintainer notes

Forked in 2024 from [bluesky-social/feed-generator](https://github.com/bluesky-social/feed-generator).

### How it works

```mermaid
flowchart LR
  JS[Jetstream<br/>app.bsky.feed.post] --> SUB[src/subscription.ts<br/>+ src/filter.ts]
  SUB --> DB[(SQLite: post)]
  BSKY[Bluesky app] -- getFeedSkeleton --> ALG[src/algos/musicscience.ts]
  ALG --> DB
```

The server reads every new public post from [Jetstream](https://github.com/bluesky-social/jetstream), keeps the matches in SQLite, and answers Bluesky's `getFeedSkeleton` requests with the newest matches first.

| File | Purpose |
|---|---|
| `src/filter.ts` | **Terms that put a post in the feed**, plus always-include and excluded accounts |
| `src/subscription.ts` | Turns Jetstream events into archive rows; applies author deletions |
| `src/util/jetstream.ts` | WebSocket client with resume cursor and reconnect |
| `src/algos/musicscience.ts` | Serves the feed (newest first, cursor pagination) |
| `src/db/migrations.ts` | Schema. Add new migrations; never edit old ones |
| `scripts/publishFeedGen.ts` | Publishes the feed record (rarely needed) |
| `scripts/backup.sh` | Consistent SQLite backup with rotation |
| `docs/deploy.md` | Server setup and operations (Docker Compose + Caddy) |

### Local development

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

### Merging a term change

1. Review the term for false-positive risk (see [Choosing a good term](#choosing-a-good-term)).
2. Check that CI is green, then merge.
3. Deploy on the server: `cd /opt/bsky-ms && git pull && docker compose up -d --build` (see [`docs/deploy.md`](docs/deploy.md)).

### Excluding an account

1. Find the account's DID: `curl "https://bsky.social/xrpc/com.atproto.identity.resolveHandle?handle=HANDLE"`.
2. Add it to `BANNED_USERS` in `src/filter.ts` with a short comment:
   ```ts
   export const BANNED_USERS: string[] = [
     'did:plc:xxxx', // AI spam, 2026-11-30
   ]
   ```
3. Add a row to [`banned_users/README.md`](banned_users/README.md) with the handle, DID, a link to an evidence post, a short note, and the date. For opt-outs, write "Opt-out request" in place of the handle, and leave out the evidence. `npm test` fails if the table and `BANNED_USERS` disagree.
4. Commit, push, take a backup, and deploy (see [`docs/deploy.md`](docs/deploy.md)). At startup the server deletes archived posts by every account in `BANNED_USERS`, and logs `removed N archived posts by banned accounts`. No manual SQL is needed.

To reverse an exclusion, remove the DID from `BANNED_USERS` and the table row, then deploy. Deleted posts can be recovered from a backup or with `docker compose exec feedgen node dist/backfill.js --days N`.

### Secrets

Credentials live only in `.env`, which is git-ignored. `BSKY_APP_PASSWORD` is needed only for `npm run publishFeed`, and it must be a Bluesky **App Password**. Leave it empty on the server. `scripts/check-secrets.sh` (also run in CI) fails if anything shaped like an app password is committed.

### Archive schema (`post` table)

`uri` (PK), `cid`, `replyParent`, `replyRoot`, `indexedAt`, `author` (DID), `text`, `createdAt`, `langs` (JSON), `record` (full post JSON), `matchedTerm`.

Rows indexed before migration `002` have `NULL` in the archive columns.
