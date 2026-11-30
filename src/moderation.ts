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
