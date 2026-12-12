// Terms that put a post in the #musicscience feed. Matching is a
// case-insensitive substring match, so 'icmpc' also catches 'icmpc2023' etc.
// Inside @mentions and URLs a term only counts at the start of a piece (after
// @ . / - etc.; see splitMentionsAndUrls), so @sysmus.bsky.social and
// .../smpc2026-reg match but @sydosysmusic.bsky.social doesn't match 'sysmus'.
// Edit this list to change what the feed picks up.
export const MATCH_TERMS: string[] = [
  // Community tag
  '#musicscience',
  // Conferences. Avoid bare acronyms that collide with other fields:
  // 'smpc' (drug SmPCs), 'escom' (a Mexican engineering school), 'rppw'.
  'icmpc', // every ICMPC, incl. joint ICMPC-ESCOM 2027 (Helsinki, 16-20 Aug 2027)
  'icmpc17',
  'icmpc2023',
  'icmpc23',
  'escom12',
  'escom13',
  'escom2027',
  'icmpc19',
  'icmpcescom2027',
  'smpc2024',
  'smpc24',
  'smpc2026',
  'smpc26',
  'smpc2027',
  'smpc27',
  // Not bare 'apscom': it is also an IET power-systems conference in Hong Kong
  'apscom2026', // Asia-Pacific Society for the Cognitive Sciences of Music, 2026
  'sysmus', // SysMus student conference
  'neuromusic', // Fondazione Mariani Neurosciences and Music
  // Emoji crossings (no space between the two emoji)
  '🎧🧪',
  '🎧🔬',
  '🎧🧬',
  '🎧⚕️',
  '🎧🥼',
  '🎧📏',
  '🎧⚙️',
  '🎧🧠',
  '🎵🔬',
  '🎵🧪',
  '🎵🧬',
  '🎵⚕️',
  '🎵🥼',
  '🎵📏',
  '🎵⚙️',
  '🎵🧠', // Sinead addition
  '🎻🧠', // Psyche addition
]

export const MATCH_PATTERNS: RegExp[] = []

// DIDs whose posts are always included
export const MATCH_USERS: string[] = []

// DIDs whose posts are never included; their archived posts are deleted at
// startup. Must match the table in banned_users/README.md (test enforces it).
export const BANNED_USERS: string[] = [
  'did:plc:jjiytw5aumnfowzxmr4wlq5p', // monumental-movement-records (bridged), AI video, 2026-11-30
  'did:plc:k4fowhugjoo3yv24qahqhvln', // aie-music, AI video, 2026-11-30
  'did:plc:aw3bwefrkzhpt2enywvfzurm', // mmr3cords, AI video, 2026-11-30
  'did:plc:uaxoxlcfq2sral2yvcozvtbn', // baileygvt, emoji-only replies, 2026-12-08
  'did:plc:mklmfhfhwuonvz7kioysdvio', // healthcare1176, supplement spam, 2026-12-11
]

export type FilterConfig = {
  terms: string[]
  patterns: RegExp[]
  users: string[]
  banned: string[]
}

// Common TLDs for bare domains with no path ("sydosysmusic.com"). Bare domains
// need a known TLD so that a missing space after a full stop ("#smpc2026.see")
// isn't mistaken for a link.
const BARE_TLDS =
  'com|org|net|edu|gov|io|dev|app|social|co|uk|de|fr|nl|ca|au|jp|me|info|xyz|ly|gl|gy|be|tv|fm|link'

// Each pattern captures the character before the match (group 1) so it can be
// kept when the match is cut out.
const URL_PATTERNS: RegExp[] = [
  // Scheme or www links, up to the next whitespace
  /()\bhttps?:\/\/\S+/g,
  /()\bwww\.\S+/g,
  // Bare domain with a path, as Bluesky displays shortened links
  // ("youtube.com/watch?v=...", "tinyurl.com/abc")
  /(^|[^\w@.\/-])(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*/g,
  // Bare domain with a known TLD and no path
  new RegExp(`(^|[^\\w@.\\/-])(?:[a-z0-9-]+\\.)+(?:${BARE_TLDS})\\b(?![.\\w-])`, 'g'),
]

// @handle mentions need at least one dot (handles are domains). The '@' must
// not follow a word character, so email addresses aren't treated as mentions.
const MENTION_PATTERN = /(^|[^\w])@[\w-]+(?:\.[\w-]+)+/g

// Splits text into the author's own words (body) and the pieces of any
// @mentions and URLs (e.g. '@sysmus.bsky.social' -> sysmus, bsky, social).
// Expects lowercased text.
export const splitMentionsAndUrls = (
  text: string,
): { body: string; pieces: string[] } => {
  const cut: string[] = []
  const body = [...URL_PATTERNS, MENTION_PATTERN].reduce(
    (out, re) =>
      out.replace(re, (m: string, pre: string) => {
        cut.push(m.slice(pre.length))
        return `${pre} `
      }),
    text,
  )
  const pieces = cut.flatMap((c) => c.split(/[@./\-_?=&:#~%+,]+/)).filter(Boolean)
  return { body, pieces }
}

const normalise = (terms: string[]) =>
  // Longest first so the reported matchedTerm is the most specific one
  [...new Set(terms.map((t) => t.trim().toLowerCase()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  )

export const makeMatcher = (cfg: FilterConfig) => {
  const terms = normalise(cfg.terms)
  const users = new Set(cfg.users)
  const banned = new Set(cfg.banned)

  // Returns the reason a post matched, or null if it should be skipped
  return (text: string, author: string): string | null => {
    if (banned.has(author)) return null
    const { body, pieces } = splitMentionsAndUrls(text.toLowerCase())
    // Substring match in the body; word-start match inside mentions and URLs
    const term = terms.find(
      (t) => body.includes(t) || pieces.some((p) => p.startsWith(t)),
    )
    if (term) return term
    const pattern = cfg.patterns.find((p) => p.test(body))
    if (pattern) return `pattern:${pattern.source}`
    if (users.has(author)) return `user:${author}`
    return null
  }
}

export const matchPost = makeMatcher({
  terms: MATCH_TERMS,
  patterns: MATCH_PATTERNS,
  users: MATCH_USERS,
  banned: BANNED_USERS,
})
