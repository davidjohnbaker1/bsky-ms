// Terms that put a post in the #musicscience feed. Matching is a
// case-insensitive substring match, so 'icmpc' also catches 'icmpc2023' etc.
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
