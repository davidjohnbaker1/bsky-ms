// Terms that put a post in the #musicscience feed. Matching is a
// case-insensitive substring match, so 'icmpc' also catches 'icmpc2023' etc.
// Edit this list to change what the feed picks up.
export const MATCH_TERMS: string[] = [
  // Tags
  '#musicscience',
  'musicscience',
  'music and science',
  // Conferences
  'icmpc',
  'icmpc17',
  'icmpc2023',
  'icmpc23',
  'escom12',
  'smpc2024',
  'smpc24',
  // Emoji crossings
  '🎧 🧪',
  '🎧 🔬',
  '🎧 🧬',
  '🎧 ⚕️',
  '🎧 🥼',
  '🎧 📏',
  '🎧 ⚙️',
  '🎧 🧠',
  '🎵 🔬',
  '🎵 🧪',
  '🎵 🧬',
  '🎵 ⚕️',
  '🎵 🥼',
  '🎵 📏',
  '🎵 ⚙️',
  '🎵 🧠', // Sinead addition
  '🎻 🧠', // Psyche addition
]

export const MATCH_PATTERNS: RegExp[] = []

// DIDs whose posts are always included
export const MATCH_USERS: string[] = []

// DIDs whose posts are never included
export const BANNED_USERS: string[] = []

export type FilterConfig = {
  terms: string[]
  patterns: RegExp[]
  users: string[]
  banned: string[]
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
    const txt = text.toLowerCase()
    const term = terms.find((t) => txt.includes(t))
    if (term) return term
    const pattern = cfg.patterns.find((p) => p.test(txt))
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
