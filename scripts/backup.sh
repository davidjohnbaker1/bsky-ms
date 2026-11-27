#!/usr/bin/env bash
# Consistent, compressed backup of the SQLite archive. Safe while the app runs.
# Usage: scripts/backup.sh            (defaults below)
#        DB=path DEST=dir KEEP=n scripts/backup.sh
# Cron (daily 03:17 UTC), run from the repo root on the server:
#   17 3 * * * cd /opt/bsky-ms && scripts/backup.sh >> backups/backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."

DB="${DB:-data/db.sqlite}"
DEST="${DEST:-backups}"
KEEP="${KEEP:-14}"

command -v sqlite3 >/dev/null || { echo "sqlite3 not installed (apt install sqlite3)" >&2; exit 1; }
[ -f "$DB" ] || { echo "no database at $DB" >&2; exit 1; }

mkdir -p "$DEST"
out="$DEST/db-$(date -u +%Y%m%dT%H%M%SZ).sqlite"

sqlite3 "$DB" ".backup '$out'"
# The copy inherits WAL mode; switch it back so it's a single self-contained file
sqlite3 "$out" 'PRAGMA journal_mode=DELETE;' >/dev/null
check="$(sqlite3 "$out" 'PRAGMA integrity_check;')"
if [ "$check" != "ok" ]; then
  echo "integrity check failed for $out: $check" >&2
  exit 1
fi
# Copy is closed and in DELETE mode, so any leftover sidecar files are stale
rm -f -- "$out-wal" "$out-shm"
gzip -f "$out"
echo "$(date -u +%FT%TZ) wrote $out.gz ($(sqlite3 "$DB" 'select count(*) from post;') posts)"

# Keep the newest $KEEP backups
ls -1t "$DEST"/db-*.sqlite.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r old; do
  rm -- "$old"
done
