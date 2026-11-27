export type DatabaseSchema = {
  post: Post
  sub_state: SubState
}

export type Post = {
  uri: string
  cid: string
  replyParent: string | null
  replyRoot: string | null
  indexedAt: string
  // Archive columns (migration 002); null for rows indexed before it
  author: string | null
  text: string | null
  createdAt: string | null
  langs: string | null
  record: string | null
  matchedTerm: string | null
}

export type SubState = {
  service: string
  cursor: number
}
