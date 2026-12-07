import { Database } from './db'

// Deletes archived posts by banned accounts. Rows indexed before migration 002
// have no author, so the DID embedded in the post URI is matched as well.
export const purgeBannedPosts = async (
  db: Database,
  banned: string[],
): Promise<number> => {
  if (banned.length === 0) return 0
  const res = await db
    .deleteFrom('post')
    .where((eb) =>
      eb.or([
        eb('author', 'in', banned),
        ...banned.map((did) => eb('uri', 'like', `at://${did}/%`)),
      ]),
    )
    .executeTakeFirst()
  return Number(res.numDeletedRows)
}

// Deletes archived posts that matched only because of a term that has since
// been removed from the filter. Only rows whose stored matchedTerm is no longer
// a current term are re-checked, and a row is deleted only if the current
// matcher also rejects its text (so posts that also contain a kept term stay).
// Rows without text (pre-migration 002) can't be re-checked and are kept.
export const purgeStaleTermPosts = async (
  db: Database,
  currentTerms: string[],
  match: (text: string, author: string) => string | null,
): Promise<number> => {
  const keep = new Set(currentTerms.map((t) => t.trim().toLowerCase()))
  const rows = await db
    .selectFrom('post')
    .select(['uri', 'author', 'text', 'matchedTerm'])
    .where('text', 'is not', null)
    .where('matchedTerm', 'is not', null)
    .execute()
  const doomed = rows
    .filter(
      (r) =>
        !r.matchedTerm!.startsWith('pattern:') &&
        !r.matchedTerm!.startsWith('user:') &&
        !keep.has(r.matchedTerm!.toLowerCase()) &&
        match(r.text!, r.author ?? '') === null,
    )
    .map((r) => r.uri)
  let deleted = 0
  for (let i = 0; i < doomed.length; i += 500) {
    const res = await db
      .deleteFrom('post')
      .where('uri', 'in', doomed.slice(i, i + 500))
      .executeTakeFirst()
    deleted += Number(res.numDeletedRows)
  }
  return deleted
}
