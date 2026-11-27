import { describe, expect, it } from 'vitest'
import { makeMatcher, matchPost } from '../src/filter'

describe('matchPost', () => {
  it('matches tags case-insensitively', () => {
    expect(matchPost('Great talk at #ICMPC2023!', 'did:x')).toBe('icmpc2023')
    expect(matchPost('See you at SMPC24', 'did:x')).toBe('smpc24')
    expect(matchPost('ESCOM12 abstracts due', 'did:x')).toBe('escom12')
    expect(matchPost('#MusicScience', 'did:x')).toBe('#musicscience')
  })

  it('matches emoji crossings at the end of a post', () => {
    expect(matchPost('new paper 🎵 🧠', 'did:x')).toBe('🎵 🧠')
    expect(matchPost('🎧 🔬', 'did:x')).toBe('🎧 🔬')
  })

  it('returns null for unrelated posts', () => {
    expect(matchPost('just had lunch', 'did:x')).toBeNull()
    expect(matchPost('', 'did:x')).toBeNull()
  })
})

describe('makeMatcher', () => {
  const match = makeMatcher({
    terms: ['Foo', ' foo ', 'foobar'],
    patterns: [/\bbaz\d+\b/],
    users: ['did:plc:fan'],
    banned: ['did:plc:spam'],
  })

  it('prefers the most specific term', () => {
    expect(match('FOOBAR!', 'did:x')).toBe('foobar')
  })

  it('applies patterns and always-include users', () => {
    expect(match('baz42', 'did:x')).toBe('pattern:\\bbaz\\d+\\b')
    expect(match('anything', 'did:plc:fan')).toBe('user:did:plc:fan')
  })

  it('excludes banned users even when text matches', () => {
    expect(match('foo', 'did:plc:spam')).toBeNull()
  })
})
