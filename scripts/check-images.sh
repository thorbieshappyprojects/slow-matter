#!/usr/bin/env bash
# Exercise the exact deployment images with disposable storage and no network outside each container.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/score-files.sh

image() {
  awk -v service="$1:" '/^  [a-z]+:$/ { selected = ($1 == service) } selected && $1 == "image:" { print $2 }' deploy/compose.yml
}

docker run --rm --network none -v "$PWD/deploy/Caddyfile:/etc/caddy/Caddyfile:ro" \
  "$(image web)" caddy validate --config /etc/caddy/Caddyfile
docker run --rm --network none "$(image tunnel)" --version
docker run --rm --network none --read-only --tmpfs /tmp --user node \
  -v "$PWD/packages/feedback/src:/source:ro" -v "$PWD/packages/tools/src/check-scores.ts:/check.ts:ro" \
  -e FEEDBACK_DIR=/tmp/data -e PORT=8080 "$(image feedback)" sh -ec '
    mkdir /tmp/app
    cd /tmp/app
    for file in "$@"; do cp "/source/${file##*/}" .; done
    exec node /check.ts
  ' check "${score_files[@]}"
