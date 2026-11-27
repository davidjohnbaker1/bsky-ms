import { InvalidRequestError } from '@atproto/xrpc-server'
import { QueryParams } from '../lexicon/types/app/bsky/feed/getFeedSkeleton'
import { AppContext } from '../config'

// max 15 chars
export const shortname = 'musicscience'

export const handler = async (ctx: AppContext, params: QueryParams) => {
  let builder = ctx.db
    .selectFrom('post')
    .selectAll()
    .orderBy('indexedAt', 'desc')
    .orderBy('cid', 'desc')
    .limit(params.limit)

  if (params.cursor) {
    const [indexedAt, cid] = params.cursor.split('::')
    const time = parseInt(indexedAt, 10)
    if (!indexedAt || !cid || Number.isNaN(time)) {
      throw new InvalidRequestError('malformed cursor')
    }
    const timeStr = new Date(time).toISOString()
    // indexedAt < t OR (indexedAt = t AND cid < c), grouped explicitly
    builder = builder.where((eb) =>
      eb.or([
        eb('post.indexedAt', '<', timeStr),
        eb.and([
          eb('post.indexedAt', '=', timeStr),
          eb('post.cid', '<', cid),
        ]),
      ]),
    )
  }
  const res = await builder.execute()

  const feed = res.map((row) => ({
    post: row.uri,
  }))

  let cursor: string | undefined
  const last = res.at(-1)
  if (last) {
    cursor = `${new Date(last.indexedAt).getTime()}::${last.cid}`
  }

  return {
    cursor,
    feed,
  }
}
