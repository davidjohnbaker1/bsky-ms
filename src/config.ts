import { Database } from './db'

// The feed is public and not personalised, so requests are not authenticated.
// If per-user results are ever needed, see upstream feed-generator's src/auth.ts.
export type AppContext = {
  db: Database
  cfg: Config
}

export type Config = {
  port: number
  listenhost: string
  hostname: string
  sqliteLocation: string
  subscriptionEndpoint: string
  serviceDid: string
  publisherDid: string
  subscriptionReconnectDelay: number
}
