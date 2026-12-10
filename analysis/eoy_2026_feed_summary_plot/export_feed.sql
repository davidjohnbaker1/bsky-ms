-- Every row in `post` is served by the feed (src/algos/musicscience.ts has no
-- time window), so this exports everything currently in the feed.
-- Run read-only on the server; see README.md in this directory.
SELECT
  uri,
  author,       -- DID; handles are resolved in feed_timeline.qmd
  createdAt,    -- client-reported post time (null for pre-migration-002 rows)
  indexedAt,    -- when the feed generator stored it
  matchedTerm,  -- filter term that caught the post (null for pre-migration-002 rows)
  langs,
  text
FROM post
ORDER BY indexedAt;
