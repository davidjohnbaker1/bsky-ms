// One-off backfill: search Bluesky for recent posts containing the tracked
// terms and archive the ones that pass the same filter as the live stream.
//
//   node dist/backfill.js [--days 30] [--terms a,b] [--dry-run]
//   (in Docker: docker compose exec feedgen node dist/backfill.js --days 30)
//
// Search is fuzzy, so every result is re-checked with matchPost().
import dotenv from 'dotenv'
import { createDb, Database, migrateToLatest } from './db'
import { Post } from './db/schema'
import { MATCH_TERMS } from './filter'
import { toPostRow } from './subscription'

const SEARCH_URL = 'https://api.bsky.app/xrpc/app.bsky.feed.searchPosts'
const MAX_PAGES_PER_TERM = 20
const PAUSE_MS = 300

export type SearchPost = {
  uri: string
  cid: string
  author: { did: string }
  record: Record<string, unknown>
  indexedAt: string
}

// Reuses the live-stream mapping so backfilled rows look identical
export const searchPostToRow = (post: SearchPost): Post | null => {
  const [, , did, collection, rkey] = post.uri.split('/')
  if (collection !== 'app.bsky.feed.post' || !rkey) return null
  const row = toPostRow({
    did,
    time_us: 0,
    kind: 'commit',
    commit: { rev: '', operation: 'create', collection, rkey, cid: post.cid, record: post.record },
  })
  if (!row) return null
  // Order backfilled posts by when they were written, not when we found them.
  // Fall back to Bluesky's indexedAt if createdAt is missing, invalid, or in the future.
  const created = Date.parse(String(post.record.createdAt ?? ''))
  const when = Number.isNaN(created) || created > Date.now() ? Date.parse(post.indexedAt) : created
  row.indexedAt = new Date(when).toISOString()
  return row
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// The search API answers bursts with 403/429; back off and retry
const RETRY_DELAYS_MS = [5_000, 15_000, 45_000]
const fetchWithRetry = async (url: URL): Promise<Response> => {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url)
    const throttled = res.status === 403 || res.status === 429
    if (!throttled || attempt >= RETRY_DELAYS_MS.length) return res
    const wait = RETRY_DELAYS_MS[attempt]
    console.log(`  HTTP ${res.status} for "${url.searchParams.get('q')}", retrying in ${wait / 1000}s`)
    await sleep(wait)
  }
}

async function* searchTerm(q: string, since: string) {
  let cursor: string | undefined
  for (let page = 0; page < MAX_PAGES_PER_TERM; page++) {
    const url = new URL(SEARCH_URL)
    url.searchParams.set('q', q)
    url.searchParams.set('sort', 'latest')
    url.searchParams.set('since', since)
    url.searchParams.set('limit', '100')
    if (cursor) url.searchParams.set('cursor', cursor)
    const res = await fetchWithRetry(url)
    if (!res.ok) throw new Error(`search "${q}" failed: HTTP ${res.status}`)
    const body = (await res.json()) as { posts?: SearchPost[]; cursor?: string }
    yield* body.posts ?? []
    cursor = body.cursor
    if (!cursor || !body.posts?.length) return
    await sleep(PAUSE_MS)
  }
}

export const parseArgs = (argv: string[]) => {
  const flag = (name: string) => {
    const i = argv.indexOf(name)
    return i >= 0 ? argv[i + 1] : undefined
  }
  const days = Number(flag('--days') ?? 30)
  if (!Number.isFinite(days) || days <= 0) throw new Error('--days must be a positive number')
  const terms = flag('--terms')
    ?.split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  return { days, terms, dryRun: argv.includes('--dry-run') }
}

const countPosts = async (db: Database) =>
  Number(
    (await db.selectFrom('post').select((eb) => eb.fn.countAll<number>().as('n')).executeTakeFirstOrThrow()).n,
  )

const run = async () => {
  dotenv.config()
  const { days, terms, dryRun } = parseArgs(process.argv.slice(2))
  const since = new Date(Date.now() - days * 864e5).toISOString()
  const location = process.env.FEEDGEN_SQLITE_LOCATION
  if (!location || location === ':memory:') {
    throw new Error('FEEDGEN_SQLITE_LOCATION must point at the archive file')
  }

  // The search API rejects some '#' queries; the bare word finds the same posts
  const queries = new Set(
    (terms ?? MATCH_TERMS).map((t) => t.trim().toLowerCase().replace(/^#/, '')),
  )

  const db = dryRun ? undefined : createDb(location)
  if (db) await migrateToLatest(db)
  const before = db ? await countPosts(db) : 0

  const rows = new Map<string, Post>()
  const skipped: string[] = []
  for (const term of queries) {
    const termRows: Post[] = []
    let seen = 0
    try {
      for await (const post of searchTerm(term, since)) {
        seen++
        const row = searchPostToRow(post)
        if (row && !rows.has(row.uri)) {
          rows.set(row.uri, row)
          termRows.push(row)
        }
      }
    } catch (err) {
      console.warn(`${term.padEnd(20)} skipped: ${err instanceof Error ? err.message : err}`)
      skipped.push(term)
      continue
    }
    // Write per term so an interrupted run keeps what it already found
    for (const row of db ? termRows : []) {
      await db!.insertInto('post').values(row).onConflict((oc) => oc.doNothing()).execute()
    }
    console.log(`${term.padEnd(20)} searched ${String(seen).padStart(4)}  new matches ${termRows.length}`)
  }
  console.log(`${rows.size} matching posts from the last ${days} days`)
  if (skipped.length) {
    console.log(`some terms were skipped; rerun with --terms ${skipped.join(",")}`)
  }

  if (!db) {
    for (const r of [...rows.values()].slice(0, 10)) {
      console.log(`  ${r.indexedAt.slice(0, 10)} [${r.matchedTerm}] ${r.text?.slice(0, 80).replace(/\n/g, ' ')}`)
    }
    console.log('dry run: nothing written')
    return
  }
  const after = await countPosts(db)
  console.log(`inserted ${after - before} new rows (archive now ${after})`)
  await db.destroy()
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  })
}
