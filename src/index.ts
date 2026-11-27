import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import FeedGenerator from './server'

const run = async () => {
  dotenv.config()
  const hostname = maybeStr(process.env.FEEDGEN_HOSTNAME) ?? 'example.com'
  const serviceDid =
    maybeStr(process.env.FEEDGEN_SERVICE_DID) ?? `did:web:${hostname}`
  const sqliteLocation =
    maybeStr(process.env.FEEDGEN_SQLITE_LOCATION) ?? ':memory:'
  if (sqliteLocation === ':memory:') {
    console.warn('FEEDGEN_SQLITE_LOCATION is :memory: -- nothing will be archived')
  } else {
    fs.mkdirSync(path.dirname(sqliteLocation), { recursive: true })
  }
  const server = FeedGenerator.create({
    port: maybeInt(process.env.FEEDGEN_PORT) ?? 3000,
    listenhost: maybeStr(process.env.FEEDGEN_LISTENHOST) ?? 'localhost',
    sqliteLocation,
    subscriptionEndpoint:
      maybeStr(process.env.FEEDGEN_SUBSCRIPTION_ENDPOINT) ??
      'wss://jetstream2.us-east.bsky.network',
    publisherDid:
      maybeStr(process.env.FEEDGEN_PUBLISHER_DID) ?? 'did:example:alice',
    subscriptionReconnectDelay:
      maybeInt(process.env.FEEDGEN_SUBSCRIPTION_RECONNECT_DELAY) ?? 3000,
    hostname,
    serviceDid,
  })
  await server.start()
  console.log(
    `running feed generator at http://${server.cfg.listenhost}:${server.cfg.port}`,
  )

  // Docker sends SIGTERM on stop; close cleanly so SQLite checkpoints the WAL
  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down`)
    server.server?.close()
    await server.firehose.stop()
    await server.db.destroy()
    process.exit(0)
  }
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))
}

const maybeStr = (val?: string) => {
  if (!val) return undefined
  return val
}

const maybeInt = (val?: string) => {
  if (!val) return undefined
  const int = parseInt(val, 10)
  if (isNaN(int)) return undefined
  return int
}

run()
