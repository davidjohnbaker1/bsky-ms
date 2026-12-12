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

// DID part of at://DID/collection/rkey
const didFromUri = (uri: string) => uri.split('/')[2] ?? ''

// Deletes archived posts that the current matcher no longer accepts, e.g. after
// a term is removed or the matching rules change. Every row with stored text is
// re-checked. Rows without text (pre-migration 002) can't be re-checked and are
// kept.
export const purgeUnmatchedPosts = async (
  db: Database,
  match: (text: string, author: string) => string | null,
): Promise<number> => {
  const rows = await db
    .selectFrom('post')
    .select(['uri', 'author', 'text'])
    .where('text', 'is not', null)
    .execute()
  const doomed = rows
    .filter((r) => match(r.text!, r.author ?? didFromUri(r.uri)) === null)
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
