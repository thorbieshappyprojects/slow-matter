# The production service has no install step. The container smoke test uses this same list.
score_files=(
  packages/feedback/src/main.ts
  packages/feedback/src/server.ts
  packages/feedback/src/scores.ts
  packages/feedback/src/scoreName.ts
  packages/feedback/src/scores-page.ts
)
