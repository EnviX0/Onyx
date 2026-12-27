#!/bin/bash
# Creates an administrator on the LIVE site: npm run admin:create:live -- person@example.com
# Runs from an empty folder because "vercel env run" lets a local .env override the live settings.
set -euo pipefail
project="$(cd "$(dirname "$0")/.." && pwd)"
read_id() { node -p "require('$project/.vercel/project.json').$1"; }
if [ "${1:-}" = "--inside" ]; then
  case "${DATABASE_URL:-}" in
    *neon.tech*) ;;
    *) echo "The live database settings were not loaded. Nothing was changed."; exit 1 ;;
  esac
  echo "This is the LIVE site's database."
  exec "$project/node_modules/.bin/tsx" "$project/scripts/create-admin.ts" "$2"
fi
[ -n "${1:-}" ] || { echo "Give an email address: npm run admin:create:live -- person@example.com"; exit 1; }
project_id="$(read_id projectId)"; team_id="$(read_id orgId)"
empty="$(mktemp -d)"; trap 'rmdir "$empty" 2>/dev/null || true' EXIT
cd "$empty"
vercel env run -e production --project "$project_id" --scope "$team_id" -- bash "$project/scripts/create-live-admin.sh" --inside "$1"
