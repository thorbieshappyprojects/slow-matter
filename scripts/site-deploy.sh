#!/usr/bin/env bash
# Builds playslowmatter.com and uploads it, the scores service and the stack config to the netcup
# VPS (docs/WEBSITE.md). Run from the repository root. Deploy only when the owner asks.
#   scripts/site-deploy.sh --dry-run   build and show what would change
#   scripts/site-deploy.sh             build, upload, and bring the stack up to date
set -euo pipefail
cd "$(dirname "$0")/.."

dry=()
[[ "${1:-}" == "--dry-run" ]] && dry=(--dry-run)

[[ -f deploy.env ]] || { echo "deploy.env missing: copy deploy/deploy.env.example" >&2; exit 1; }
# shellcheck disable=SC1091
source deploy.env
: "${DEPLOY_HOST:?set in deploy.env}" "${DEPLOY_DIR:?set in deploy.env}"

pnpm --filter @slow-matter/site build
dist=packages/site/dist

# Refuse an unsafe or incomplete build.
for page in index imprint privacy terms; do
  [[ -s "$dist/$page.html" ]] || { echo "missing $page.html in $dist" >&2; exit 1; }
done
[[ "$(cat "$dist/.legal")" == "complete" ]] || {
  echo "legal contact details are incomplete: fill in site.env (deploy/site.env.example)" >&2
  exit 1
}
if find "$dist" \( -name '*.env' -o -name '*.key' -o -name '*.db' -o -name '*.sqlite*' \) | grep -q .; then
  echo "refusing: secrets-like files in $dist" >&2
  exit 1
fi
if grep -rq "$HOME" "$dist"; then
  echo "refusing: a local path under $HOME is in $dist" >&2
  exit 1
fi

ssh_opts=(-o BatchMode=yes)
rsync_opts=(-rlt --perms --delete --delay-updates -e "ssh ${ssh_opts[*]}" ${dry[@]+"${dry[@]}"})

echo "== site"
rsync "${rsync_opts[@]}" --exclude .legal "$dist/" "$DEPLOY_HOST:$DEPLOY_DIR/site/"
echo "== stack config"
rsync "${rsync_opts[@]}" deploy/compose.yml deploy/Caddyfile "$DEPLOY_HOST:$DEPLOY_DIR/"
echo "== scores service"
changed=$(rsync "${rsync_opts[@]}" --itemize-changes \
  packages/feedback/src/server.ts packages/feedback/src/main.ts \
  packages/feedback/src/scores.ts packages/feedback/src/scores-page.ts \
  "$DEPLOY_HOST:$DEPLOY_DIR/feedback-server/")
echo "$changed"

if [[ ${#dry[@]} -eq 0 ]]; then
  ssh "${ssh_opts[@]}" "$DEPLOY_HOST" "cd $DEPLOY_DIR && docker compose up -d --remove-orphans"
  if [[ -n "$changed" ]]; then
    ssh "${ssh_opts[@]}" "$DEPLOY_HOST" "cd $DEPLOY_DIR && docker compose restart feedback web"
  fi
  ssh "${ssh_opts[@]}" "$DEPLOY_HOST" "cd $DEPLOY_DIR && docker compose ps"
fi
