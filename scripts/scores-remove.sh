#!/usr/bin/env bash
# Removes a founder's published scores from playslowmatter.com/scores (docs/WEBSITE.md).
# Matches the name as shown on the page (case ignored), or the first 6 or more hex digits of a
# player number printed by an earlier listing. Several founders may share a name: list first.
#   scripts/scores-remove.sh "Ada Vey"            list matching entries, change nothing
#   scripts/scores-remove.sh "Ada Vey" --delete   stop the inbox, remove them, start it again
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source deploy.env
: "${DEPLOY_HOST:?set in deploy.env}" "${DEPLOY_DIR:?set in deploy.env}"
match="${1:?name as shown on the Scores page, or a player number prefix}"
delete=0
[[ "${2:-}" == "--delete" ]] && delete=1

ssh_opts=(-o BatchMode=yes)
# The running inbox keeps the scores in memory and would write them back: stop it while editing.
run="docker compose run --rm --no-deps -T -e MATCH=$(printf %q "$match") -e DELETE=$delete feedback node --input-type=module -"
if [[ $delete -eq 1 ]]; then
  remote="cd $DEPLOY_DIR && docker compose stop feedback && { $run; status=\$?; docker compose start feedback; exit \$status; }"
else
  remote="cd $DEPLOY_DIR && $run"
fi

ssh "${ssh_opts[@]}" "$DEPLOY_HOST" "$remote" <<'JS'
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
const file = '/data/scores.json';
const data = JSON.parse(readFileSync(file, 'utf8'));
const raw = process.env.MATCH ?? '';
const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const prefix = /^[0-9a-f]{6,32}$/.test(raw) ? raw : null;
const ids = Object.keys(data.players).filter(
  (id) => (prefix !== null && id.startsWith(prefix)) || data.players[id].name.toLowerCase() === name,
);
for (const id of ids) {
  const p = data.players[id];
  console.log(`${id.slice(0, 8)}  ${p.name}  updated ${p.updatedAt}  ${Object.keys(p.best).length} records`);
}
if (process.env.DELETE === '1' && ids.length > 0) {
  for (const id of ids) delete data.players[id];
  writeFileSync('/data/.scores.json.tmp', `${JSON.stringify(data)}\n`);
  renameSync('/data/.scores.json.tmp', file);
  console.log(`removed ${ids.length}`);
} else {
  console.log(`${ids.length} matching, nothing changed`);
}
JS
