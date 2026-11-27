import dotenv from 'dotenv'
import { AtpAgent, BlobRef } from '@atproto/api'
import fs from 'fs/promises'
import { ids } from '../src/lexicon/lexicons'

// Publishes (or overwrites) the feed record on your Bluesky account.
// Only needed if the feed's name/description/avatar/hostname changes.
// Credentials come from .env: BSKY_HANDLE and BSKY_APP_PASSWORD
// (an App Password, never your main password).

const requireEnv = (name: string): string => {
  const val = process.env[name]
  if (!val) throw new Error(`Missing ${name} in .env`)
  return val
}

const run = async () => {
  dotenv.config()

  const handle = requireEnv('BSKY_HANDLE')
  const password = requireEnv('BSKY_APP_PASSWORD')

  // Short name used in the feed URL. Must match src/algos/musicscience.ts
  const recordName = 'musicscience'
  const displayName = '#musicscience'
  const description = 'A community for all things music and science!'
  const avatar: string = './sound-waves.png'

  if (!process.env.FEEDGEN_SERVICE_DID && !process.env.FEEDGEN_HOSTNAME) {
    throw new Error('Please provide a hostname in the .env file')
  }
  const feedGenDid =
    process.env.FEEDGEN_SERVICE_DID ?? `did:web:${process.env.FEEDGEN_HOSTNAME}`

  const agent = new AtpAgent({ service: 'https://bsky.social' })
  await agent.login({ identifier: handle, password })

  let avatarRef: BlobRef | undefined
  if (avatar) {
    let encoding: string
    if (avatar.endsWith('png')) {
      encoding = 'image/png'
    } else if (avatar.endsWith('jpg') || avatar.endsWith('jpeg')) {
      encoding = 'image/jpeg'
    } else {
      throw new Error('expected png or jpeg')
    }
    const img = await fs.readFile(avatar)
    const blobRes = await agent.api.com.atproto.repo.uploadBlob(img, {
      encoding,
    })
    avatarRef = blobRes.data.blob
  }

  await agent.api.com.atproto.repo.putRecord({
    repo: agent.session?.did ?? '',
    collection: ids.AppBskyFeedGenerator,
    rkey: recordName,
    record: {
      did: feedGenDid,
      displayName: displayName,
      description: description,
      avatar: avatarRef,
      createdAt: new Date().toISOString(),
    },
  })

  console.log('All done')
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
