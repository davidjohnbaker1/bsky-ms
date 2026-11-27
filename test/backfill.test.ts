import { describe, expect, it } from 'vitest'
import { parseArgs, searchPostToRow, SearchPost } from '../src/backfill'

const post = (text: string, createdAt?: string): SearchPost => ({
  uri: 'at://did:plc:abc/app.bsky.feed.post/3kxyz',
  cid: 'bafycid',
  author: { did: 'did:plc:abc' },
  record: { $type: 'app.bsky.feed.post', text, createdAt },
  indexedAt: '2026-11-20T12:00:00.000Z',
})

describe('searchPostToRow', () => {
  it('maps a matching search result and orders by createdAt', () => {
    const row = searchPostToRow(post('Loved #MusicScience today', '2026-11-19T08:30:00Z'))
    expect(row).toMatchObject({
      uri: 'at://did:plc:abc/app.bsky.feed.post/3kxyz',
      author: 'did:plc:abc',
      matchedTerm: '#musicscience',
      indexedAt: '2026-11-19T08:30:00.000Z',
    })
  })

  it('re-checks the filter, since search is fuzzy', () => {
    expect(searchPostToRow(post('music and other science things'))).toBeNull()
  })

  it('falls back to indexedAt for missing or future createdAt', () => {
    expect(searchPostToRow(post('#musicscience'))?.indexedAt).toBe('2026-11-20T12:00:00.000Z')
    expect(searchPostToRow(post('#musicscience', '2999-01-01T00:00:00Z'))?.indexedAt).toBe(
      '2026-11-20T12:00:00.000Z',
    )
  })
})

describe('parseArgs', () => {
  it('parses days, terms and dry-run', () => {
    expect(parseArgs(['--days', '365', '--terms', 'SysMus, neuromusic', '--dry-run'])).toEqual({
      days: 365,
      terms: ['sysmus', 'neuromusic'],
      dryRun: true,
    })
    expect(parseArgs([])).toEqual({ days: 30, terms: undefined, dryRun: false })
    expect(() => parseArgs(['--days', 'x'])).toThrow('--days')
  })
})
