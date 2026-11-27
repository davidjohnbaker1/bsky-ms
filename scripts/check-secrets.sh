#!/usr/bin/env bash
# Fails if tracked files contain something shaped like a Bluesky app password
# (xxxx-xxxx-xxxx-xxxx). Run locally before committing; CI runs it too.
set -euo pipefail
cd "$(dirname "$0")/.."

pattern='\b[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}\b'
hits="$(git grep -nIE "$pattern" -- ':!package-lock.json' | grep -v 'xxxx-xxxx-xxxx-xxxx' || true)"

if [ -n "$hits" ]; then
  echo "Possible app password found in tracked files:" >&2
  # Show file:line only, not the value
  echo "$hits" | cut -d: -f1,2 >&2
  exit 1
fi
echo "No app-password-shaped strings found."
