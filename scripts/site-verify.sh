#!/usr/bin/env bash
# Read-only checks of playslowmatter.com after a deploy (docs/WEBSITE.md).
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source deploy.env
url="${DEPLOY_URL:?set in deploy.env}"
check() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' "${@:2}")
  if [[ "$code" == "$1" ]]; then echo "ok   $code ${*: -1}"; else echo "FAIL $code (want $1) ${*: -1}"; fi
}
check 200 "$url/"
check 200 "$url/glossary"
check 200 "$url/privacy"
check 200 "$url/terms"
check 404 "$url/no-such-page"
check 200 "$url/api/health"
check 200 "$url/api/ready"
check 404 -X POST -H 'Content-Type: application/json' -d '{}' "$url/api/feedback"
check 204 -X OPTIONS -H 'Origin: capacitor://localhost' "$url/api/scores"
check 200 "$url/scores"
check 200 "$url/api/scores.json"
check 400 -X POST -H 'Content-Type: application/json' -d '{}' "$url/api/scores"
