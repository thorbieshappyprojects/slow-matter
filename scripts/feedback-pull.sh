#!/usr/bin/env bash
# Copies new feedback reports from the server into ./feedback (gitignored), one folder per report:
# screenshot.png, note.txt, report.json and save.json. Nothing on the server is changed.
#   scripts/feedback-pull.sh
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck disable=SC1091
source deploy.env
: "${DEPLOY_HOST:?set in deploy.env}" "${DEPLOY_DIR:?set in deploy.env}"
mkdir -p feedback
rsync -rlt --exclude '.tmp-*' -e "ssh -o BatchMode=yes" "$DEPLOY_HOST:$DEPLOY_DIR/feedback/" feedback/
ls -1 feedback | tail -n 20
