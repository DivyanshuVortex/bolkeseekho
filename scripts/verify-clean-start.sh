#!/usr/bin/env bash
# verify-clean-start.sh
# Clones the committed repo state into a temp dir, starts Docker, checks:
#   MAIN_SCREEN_OK — port 3000 serves the BolKeSeekho page
#   NO_KEY_OK      — /api/health reports ai:false
# Run after every change to Docker, deps or environment handling.

set -euo pipefail

TMP=$(mktemp -d)
echo "Cloning into $TMP/repo …"
git clone --quiet . "$TMP/repo"
cd "$TMP/repo"

echo "Starting docker compose (no env file) …"
env -u LLM_API_KEY docker compose up --build -d

echo "Waiting for health …"
for i in $(seq 1 40); do
  if curl -fs http://localhost:3000/api/health > /dev/null 2>&1; then
    break
  fi
  echo "  attempt $i/40 …"
  sleep 2
done

if curl -fs http://localhost:3000/ | grep -q "BolKeSeekho"; then
  echo "MAIN_SCREEN_OK"
else
  echo "MAIN_SCREEN_FAIL — page did not contain 'BolKeSeekho'"
fi

if curl -fs http://localhost:3000/api/health | grep -q '"ai":false'; then
  echo "NO_KEY_OK"
else
  echo "NO_KEY_FAIL — /api/health did not return ai:false"
fi

echo "Stopping …"
docker compose down -v
rm -rf "$TMP"

