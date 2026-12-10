# #musicscience feed: end-of-year 2026 summary plot

First rendered 2026-12-10.

A snapshot of every post currently in the feed, plotted cumulatively over time
with conference dates overlaid.

| File | Purpose | Tracked in git? |
|------|---------|-----------------|
| `export_feed.sql` | Query that exports the `post` table | yes |
| `conferences.csv` | Conference dates for the dashed lines (edit freely) | yes |
| `feed_timeline.qmd` | Imports the CSV, resolves handles, draws the plot | yes |
| `data/feed_posts.csv` | The exported posts | no (`data/` is gitignored) |
| `data/handles.csv` | Cached DID -> handle lookups | no |

## 1. Export the posts on the server

The live archive only exists on the droplet (the local `data/db.sqlite` is
empty). On the droplet, from the repo directory:

```sh
cd /opt/bsky-ms
sqlite3 -readonly -header -csv data/db.sqlite "
  SELECT uri, author, createdAt, indexedAt, matchedTerm, langs, text
  FROM post ORDER BY indexedAt;" > ~/feed_posts.csv
wc -l ~/feed_posts.csv
```

`-readonly` means the export can't modify the database, and it is safe while the
container is running. The CSV goes to your home directory, not `data/`, so file
ownership in `data/` (uid 1000) is untouched. `wc -l` will be a bit more than the
post count because post text can contain newlines.

## 2. Copy it to the Mac

From the repo root on the Mac (use the same login you use for `ssh`):

```sh
scp <you>@<droplet>:feed_posts.csv analysis/eoy_2026_feed_summary_plot/data/feed_posts.csv
```

Then remove `~/feed_posts.csv` on the droplet.

## 3. Render

```sh
quarto render analysis/eoy_2026_feed_summary_plot/feed_timeline.qmd
```

Or open the `.qmd` in Positron and click Preview. The first render looks up
handles from the public Bluesky API and caches them in `data/handles.csv`.
