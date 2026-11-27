import { describe, expect, it } from 'vitest'
import { toPostRow } from '../src/subscription'
import { JetstreamEvent } from '../src/util/jetstream'

const event = (
  record: Record<string, unknown>,
  overrides: Partial<JetstreamEvent['commit']> = {},
): JetstreamEvent => ({
  did: 'did:plc:abc',
  time_us: 1_764_000_000_000_000,
  kind: 'commit',
  commit: {
    rev: 'r1',
    operation: 'create',
    collection: 'app.bsky.feed.post',
    rkey: '3kxyz',
    cid: 'bafycid',
    record,
    ...overrides,
  },
})

describe('toPostRow', () => {
  it('builds an archive row for a matching post', () => {
    const row = toPostRow(
      event({
        $type: 'app.bsky.feed.post',
        text: 'Off to #SMPC2024',
        createdAt: '2026-11-27T10:00:00Z',
        langs: ['en'],
        reply: {
          parent: { uri: 'at://p', cid: 'c' },
          root: { uri: 'at://r', cid: 'c' },
        },
      }),
    )
    expect(row).toMatchObject({
      uri: 'at://did:plc:abc/app.bsky.feed.post/3kxyz',
      cid: 'bafycid',
      author: 'did:plc:abc',
      matchedTerm: 'smpc2024',
      createdAt: '2026-11-27T10:00:00Z',
      langs: '["en"]',
      replyParent: 'at://p',
      replyRoot: 'at://r',
    })
    expect(JSON.parse(row!.record!).text).toBe('Off to #SMPC2024')
  })

  it('ignores non-matching, non-create, and malformed events', () => {
    expect(toPostRow(event({ text: 'hello' }))).toBeNull()
    expect(toPostRow(event({ text: '#musicscience' }, { operation: 'update' }))).toBeNull()
    expect(toPostRow(event({ text: 42 }))).toBeNull()
    expect(toPostRow({ did: 'x', time_us: 1, kind: 'identity' })).toBeNull()
  })
})
