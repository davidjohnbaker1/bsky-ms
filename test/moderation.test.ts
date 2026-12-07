import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { createDb, migrateToLatest } from '../src/db'
import { Post } from '../src/db/schema'
import { BANNED_USERS, makeMatcher } from '../src/filter'
import { purgeBannedPosts, purgeStaleTermPosts } from '../src/moderation'

const row = (did: string, i: number, withAuthor = true): Post => ({
  uri: `at://${did}/app.bsky.feed.post/${i}`,
  cid: `cid${i}`,
  replyParent: null,
  replyRoot: null,
  indexedAt: '2026-01-01T00:00:00Z',
  author: withAuthor ? did : null,
  text: '#musicscience',
  createdAt: '2026-01-01T00:00:00Z',
  langs: null,
  record: null,
  matchedTerm: '#musicscience',
})

describe('purgeBannedPosts', () => {
  it('deletes posts by banned DIDs, including rows with no author', async () => {
    const db = createDb(':memory:')
    await migrateToLatest(db)
    await db
      .insertInto('post')
      .values([
        row('did:plc:spam', 1),
        row('did:plc:spam', 2, false),
        row('did:plc:ok', 3),
        // Prefix of a banned DID must not match
        row('did:plc:spammer', 4),
      ])
      .execute()

    expect(await purgeBannedPosts(db, ['did:plc:spam'])).toBe(2)
    const left = await db.selectFrom('post').select('uri').orderBy('uri').execute()
    expect(left.map((r) => r.uri)).toEqual([
      'at://did:plc:ok/app.bsky.feed.post/3',
      'at://did:plc:spammer/app.bsky.feed.post/4',
    ])
    expect(await purgeBannedPosts(db, [])).toBe(0)
  })
})

describe('purgeStaleTermPosts', () => {
  it('deletes only rows that matched solely via a removed term', async () => {
    const db = createDb(':memory:')
    await migrateToLatest(db)
    const mk = (i: number, text: string, matchedTerm: string | null) => ({
      ...row('did:plc:ok', i),
      text,
      matchedTerm,
    })
    await db
      .insertInto('post')
      .values([
        mk(1, '#musicscience', '#musicscience'),
        mk(2, 'musiccognition lab', 'musiccognition'),
        mk(3, 'musiccognition at #icmpc19', 'musiccognition'),
        { ...mk(4, '', null), text: null },
      ])
      .execute()
    const match = makeMatcher({ terms: ['#musicscience', 'icmpc'], patterns: [], users: [], banned: [] })
    expect(await purgeStaleTermPosts(db, ['#musicscience', 'icmpc'], match)).toBe(1)
    const left = await db.selectFrom('post').select('uri').orderBy('uri').execute()
    expect(left.map((r) => r.uri.split('/').pop())).toEqual(['1', '3', '4'])
  })
})

describe('banned_users/README.md', () => {
  it('lists exactly the DIDs in BANNED_USERS', () => {
    const md = fs.readFileSync(
      path.join(__dirname, '..', 'banned_users', 'README.md'),
      'utf8',
    )
    // Only table rows count; the example row lives inside an HTML comment
    const table = md.replace(/<!--[\s\S]*?-->/g, '')
    const listed = table
      .split('\n')
      .filter((l) => l.startsWith('|'))
      .flatMap((l) => l.match(/did:[a-z]+:[A-Za-z0-9._:%-]+/g) ?? [])
    expect([...listed].sort()).toEqual([...BANNED_USERS].sort())
    expect(new Set(listed).size).toBe(listed.length)
  })
})
