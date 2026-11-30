# Deploying the feed

The feed record `at://did:plc:em3ihtqv63pcsgyvtz6x3oa4/app.bsky.feed.generator/musicscience` points at `did:web:bsky-ms.davidjohnbaker.dev`. Any server reachable over HTTPS at that hostname that serves this app brings the feed back. You don't need to republish the record.

Stack: Docker Compose with two containers, `feedgen` (this app) and `caddy` (reverse proxy with automatic Let's Encrypt HTTPS). See `docker-compose.yml`, `Dockerfile`, and `Caddyfile`.

## First-time setup

1. **Droplet.** Create a small Ubuntu droplet. The DigitalOcean "Docker on Ubuntu" 1-click image works, or install Docker Engine plus the compose plugin yourself. Add your SSH key.
2. **Firewall.** Allow 22, 80, and 443 only (DO Cloud Firewall or `ufw`). Port 3000 is never published.
3. **DNS.** Point the `A` record for `bsky-ms.davidjohnbaker.dev` at the droplet IP. Wait until `dig +short bsky-ms.davidjohnbaker.dev` returns it. Caddy needs this before it can get a certificate.
4. **Code and config:**
   ```bash
   sudo apt-get install -y sqlite3          # for backups / ad-hoc queries
   sudo git clone https://github.com/davidjohnbaker1/bsky-ms /opt/bsky-ms
   cd /opt/bsky-ms
   sudo cp .env.example .env && sudo nano .env   # check hostname/DID; leave BSKY_APP_PASSWORD empty
   sudo chmod 600 .env
   sudo mkdir -p data backups && sudo chown 1000:1000 data   # container runs as uid 1000
   ```
5. **Start:**
   ```bash
   sudo docker compose up -d --build
   sudo docker compose logs -f
   ```
6. **Verify:**
   ```bash
   curl https://bsky-ms.davidjohnbaker.dev/.well-known/did.json
   curl "https://bsky-ms.davidjohnbaker.dev/xrpc/app.bsky.feed.getFeedSkeleton?feed=at://did:plc:em3ihtqv63pcsgyvtz6x3oa4/app.bsky.feed.generator/musicscience&limit=5"
   ```
   Then open the feed in the Bluesky app.
7. **Backups (cron).** Run `sudo crontab -e` and add:
   ```
   17 3 * * * cd /opt/bsky-ms && scripts/backup.sh >> backups/backup.log 2>&1
   ```

## Day-to-day

| Task | Command (in `/opt/bsky-ms`) |
|---|---|
| Deploy new code | `sudo git pull && sudo docker compose up -d --build` |
| Logs | `sudo docker compose logs -f feedgen` |
| Status / health | `sudo docker compose ps` |
| Restart | `sudo docker compose restart feedgen` |
| Query archive | `sqlite3 -readonly data/db.sqlite "select count(*) from post"` |
| Manual backup | `sudo scripts/backup.sh` |
| Exclude accounts | Push the `BANNED_USERS` change, then `sudo scripts/backup.sh && sudo git pull && sudo docker compose up -d --build`. Startup deletes their archived posts (see README "Excluding an account"). |
| Copy latest backup to laptop | `scp root@bsky-ms.davidjohnbaker.dev:/opt/bsky-ms/backups/db-*.sqlite.gz .` (then `gunzip`) |

Containers restart on their own after crashes and reboots (`restart: unless-stopped`, and Docker starts at boot).

## Reading the archive in R

```r
library(DBI)
con <- dbConnect(RSQLite::SQLite(), "db-YYYYMMDDTHHMMSSZ.sqlite", flags = RSQLite::SQLITE_RO)
posts <- dbGetQuery(con, "select uri, author, createdAt, matchedTerm, text, langs from post")
```

Rows indexed before migration `002` have `NULL` in the archive columns. Posts that their authors delete are removed from the archive as well.

## Already running a reverse proxy?

If the host already has Traefik, nginx-proxy, or another Caddy on 80/443, delete the `caddy` service from `docker-compose.yml`. Then attach `feedgen` to that proxy's Docker network and route `bsky-ms.davidjohnbaker.dev` to `feedgen:3000`.
