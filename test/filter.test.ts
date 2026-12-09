import { describe, expect, it } from 'vitest'
import { makeMatcher, matchPost } from '../src/filter'

describe('matchPost', () => {
  it('matches tags case-insensitively', () => {
    expect(matchPost('Great talk at #ICMPC2023!', 'did:x')).toBe('icmpc2023')
    expect(matchPost('See you at SMPC24', 'did:x')).toBe('smpc24')
    expect(matchPost('ESCOM12 abstracts due', 'did:x')).toBe('escom12')
    expect(matchPost('#MusicScience', 'did:x')).toBe('#musicscience')
  })

  it('matches community tags and current conferences', () => {
    expect(matchPost('#ICMPC19 is coming', 'did:x')).toBe('icmpc19')
    expect(matchPost('#ICMPCESCOM2027 Helsinki', 'did:x')).toBe('icmpcescom2027')
    expect(matchPost('Slides from #SMPC2026', 'did:x')).toBe('smpc2026')
    expect(matchPost('Abstracts due for #ICMPC2027 / #ESCOM2027', 'did:x')).toBe('escom2027')
    expect(matchPost('Poster session at #APSCOM2026', 'did:x')).toBe('apscom2026')
    expect(matchPost('Join the #SysMus committee', 'did:x')).toBe('sysmus')
    expect(matchPost('Next NEUROMUSIC is in Japan', 'did:x')).toBe('neuromusic')
  })

  it('no longer matches removed community terms', () => {
    for (const t of ['musicscience', 'music and science', '#MusicPsychology', '#MusicCognition', '#MusicPerception', '#MusicNeuroscience'])
      expect(matchPost(`talking about ${t}`, 'did:x')).toBeNull()
  })

  it('avoids known false positives from bare acronyms', () => {
    expect(matchPost('The Spanish diazepam SmPC adds a warning', 'did:x')).toBeNull()
    expect(matchPost('Sempre meu bem', 'did:x')).toBeNull()
    expect(matchPost('youtube.com/watch?v=rPpw', 'did:x')).toBeNull()
  })

  it('matches emoji crossings with no space between them', () => {
    expect(matchPost('new paper 🎵🧠', 'did:x')).toBe('🎵🧠')
    expect(matchPost('🎧🔬', 'did:x')).toBe('🎧🔬')
    expect(matchPost('catches a fair amount of non 🎧🧪 tweets', 'did:x')).toBe('🎧🧪')
  })

  it('no longer matches spaced emoji crossings', () => {
    expect(matchPost('new paper 🎵 🧠', 'did:x')).toBeNull()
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
