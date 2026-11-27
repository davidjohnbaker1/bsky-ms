import { JetstreamEvent, JetstreamSubscriptionBase } from './util/jetstream'
import { matchPost } from './filter'
import { Post } from './db/schema'

type PostRecord = {
  text?: unknown
  createdAt?: unknown
  langs?: unknown
  reply?: { parent?: { uri?: string }; root?: { uri?: string } }
}

// Turns a Jetstream event into a row to archive, or null if it doesn't match
export const toPostRow = (evt: JetstreamEvent): Post | null => {
  const commit = evt.commit
  if (evt.kind !== 'commit' || !commit) return null
  if (commit.operation !== 'create' || commit.collection !== 'app.bsky.feed.post') {
    return null
  }
  const record = (commit.record ?? {}) as PostRecord
  if (typeof record.text !== 'string' || !commit.cid) return null

  const matchedTerm = matchPost(record.text, evt.did)
  if (!matchedTerm) return null

  return {
    uri: `at://${evt.did}/${commit.collection}/${commit.rkey}`,
    cid: commit.cid,
    replyParent: record.reply?.parent?.uri ?? null,
    replyRoot: record.reply?.root?.uri ?? null,
    indexedAt: new Date().toISOString(),
    author: evt.did,
    text: record.text,
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : null,
    langs: Array.isArray(record.langs) ? JSON.stringify(record.langs) : null,
    record: JSON.stringify(commit.record),
    matchedTerm,
  }
}

export class FirehoseSubscription extends JetstreamSubscriptionBase {
  async handleEvent(evt: JetstreamEvent) {
    const commit = evt.commit
    if (evt.kind !== 'commit' || !commit) return
    if (commit.collection !== 'app.bsky.feed.post') return

    // Authors' deletions are honoured in the archive too
    if (commit.operation === 'delete') {
      const uri = `at://${evt.did}/${commit.collection}/${commit.rkey}`
      await this.db.deleteFrom('post').where('uri', '=', uri).execute()
      return
    }

    const row = toPostRow(evt)
    if (!row) return
    console.log(`Found post by ${row.author} [${row.matchedTerm}]`)
    await this.db
      .insertInto('post')
      .values(row)
      .onConflict((oc) => oc.doNothing())
      .execute()
  }
}
