import { beforeEach, describe, expect, it } from 'vitest'
import { createDb, migrateToLatest, Database } from '../src/db'
import { handler } from '../src/algos/musicscience'
import { AppContext } from '../src/config'
import { Post } from '../src/db/schema'

const makePost = (i: number, indexedAt: string): Post => ({
  uri: `at://did:plc:test/app.bsky.feed.post/${i}`,
  cid: `cid${String(i).padStart(3, '0')}`,
  replyParent: null,
  replyRoot: null,
  indexedAt,
  author: 'did:plc:test',
  text: `post ${i} #musicscience`,
  createdAt: indexedAt,
  langs: '["en"]',
  record: '{}',
  matchedTerm: '#musicscience',
})

describe('feed skeleton', () => {
  let db: Database
  let ctx: AppContext

  beforeEach(async () => {
    db = createDb(':memory:')
    await migrateToLatest(db)
    ctx = { db, cfg: {} as AppContext['cfg'] }
    // Several posts share a timestamp to exercise the cid tie-break
    const posts = Array.from({ length: 25 }, (_, i) =>
      makePost(i, new Date(Date.UTC(2026, 0, 1, 0, 0, Math.floor(i / 3))).toISOString()),
    )
    await db.insertInto('post').values(posts).execute()
  })

  it('pages through every post exactly once', async () => {
    const seen: string[] = []
    let cursor: string | undefined
    for (let page = 0; page < 10; page++) {
      const res = await handler(ctx, { feed: 'x', limit: 7, cursor })
      seen.push(...res.feed.map((f) => f.post))
      if (res.feed.length < 7) break
      cursor = res.cursor
    }
    expect(seen).toHaveLength(25)
    expect(new Set(seen).size).toBe(25)
  })

  it('rejects malformed cursors', async () => {
    await expect(
      handler(ctx, { feed: 'x', limit: 5, cursor: 'nope' }),
    ).rejects.toThrow('malformed cursor')
    await expect(
      handler(ctx, { feed: 'x', limit: 5, cursor: 'abc::cid1' }),
    ).rejects.toThrow('malformed cursor')
  })

  it('stores archive columns', async () => {
    const row = await db
      .selectFrom('post')
      .selectAll()
      .where('uri', '=', 'at://did:plc:test/app.bsky.feed.post/0')
      .executeTakeFirstOrThrow()
    expect(row.matchedTerm).toBe('#musicscience')
    expect(row.text).toContain('post 0')
  })
})
