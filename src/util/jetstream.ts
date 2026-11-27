import { Database } from '../db'

// Minimal Jetstream client: https://github.com/bluesky-social/jetstream
// Jetstream re-encodes the firehose as JSON and can filter by collection
// server-side, so we only receive app.bsky.feed.post events.

export type JetstreamCommit = {
  rev: string
  operation: 'create' | 'update' | 'delete'
  collection: string
  rkey: string
  record?: Record<string, unknown>
  cid?: string
}

export type JetstreamEvent = {
  did: string
  time_us: number
  kind: 'commit' | 'identity' | 'account'
  commit?: JetstreamCommit
}

const CURSOR_SAVE_INTERVAL_MS = 5_000
// Rewind on reconnect so nothing is missed; inserts ignore duplicates
const CURSOR_REWIND_US = 5_000_000

export abstract class JetstreamSubscriptionBase {
  private ws?: WebSocket
  private lastTimeUs?: number
  private lastSavedAt = 0
  private queue: Promise<void> = Promise.resolve()
  private stopped = false

  constructor(
    public db: Database,
    public endpoint: string,
    public wantedCollections: string[] = ['app.bsky.feed.post'],
  ) {}

  abstract handleEvent(evt: JetstreamEvent): Promise<void>

  async run(reconnectDelay: number) {
    if (this.stopped) return
    const url = await this.buildUrl()
    console.log(`connecting to ${url}`)
    const ws = new WebSocket(url)
    this.ws = ws

    ws.onmessage = (msg) => {
      let evt: JetstreamEvent
      try {
        evt = JSON.parse(String(msg.data))
      } catch (err) {
        console.error('jetstream: could not parse message', err)
        return
      }
      // Chain handlers so events are processed in order
      this.queue = this.queue
        .then(() => this.handleEvent(evt))
        .catch((err) => console.error('jetstream: could not handle event', err))
        .then(() => this.maybeSaveCursor(evt.time_us))
    }
    ws.onerror = (evt) => {
      const message = (evt as Event & { message?: string }).message ?? ''
      console.error('jetstream: socket error', message)
    }
    ws.onclose = () => {
      if (this.stopped) return
      console.error(`jetstream: closed, reconnecting in ${reconnectDelay}ms`)
      setTimeout(() => this.run(reconnectDelay), reconnectDelay)
    }
  }

  async stop() {
    this.stopped = true
    this.ws?.close()
    await this.queue
    if (this.lastTimeUs) await this.saveCursor(this.lastTimeUs)
  }

  private async buildUrl(): Promise<string> {
    const url = new URL('/subscribe', this.endpoint)
    for (const c of this.wantedCollections) {
      url.searchParams.append('wantedCollections', c)
    }
    const cursor = await this.getCursor()
    if (cursor) {
      url.searchParams.set('cursor', String(cursor - CURSOR_REWIND_US))
    }
    return url.toString()
  }

  private async maybeSaveCursor(timeUs: number) {
    this.lastTimeUs = timeUs
    const now = Date.now()
    if (now - this.lastSavedAt < CURSOR_SAVE_INTERVAL_MS) return
    this.lastSavedAt = now
    await this.saveCursor(timeUs)
  }

  async saveCursor(cursor: number) {
    await this.db
      .insertInto('sub_state')
      .values({ service: this.endpoint, cursor })
      .onConflict((oc) => oc.column('service').doUpdateSet({ cursor }))
      .execute()
  }

  async getCursor(): Promise<number | undefined> {
    const res = await this.db
      .selectFrom('sub_state')
      .selectAll()
      .where('service', '=', this.endpoint)
      .executeTakeFirst()
    return res?.cursor
  }
}
