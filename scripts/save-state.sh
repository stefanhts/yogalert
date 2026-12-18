#!/usr/bin/env bash
# Commits and pushes ./state, rebasing onto concurrent pushes (retries up to 6 times).
# Usage: save-state.sh [mine|theirs]
#   mine   = if the same class file was changed concurrently, my version wins (register)
#   theirs = the other writer's version wins (check, so it never undoes a registration)
set -euo pipefail
PREFER="${1:-theirs}"
cd state
git config user.name "yogalert[bot]"
git config user.email "yogalert@users.noreply.github.com"
git add -A
if git diff --cached --quiet; then echo "state unchanged"; exit 0; fi
git commit -q -m "update state"
# During a rebase git's "ours" is upstream and "theirs" is the commit being replayed (mine).
if [ "$PREFER" = "mine" ]; then STRAT=theirs; else STRAT=ours; fi
for attempt in 1 2 3 4 5 6; do
  if git push -q origin HEAD:state 2>/dev/null; then echo "state pushed"; exit 0; fi
  git fetch -q origin state
  git rebase -q -X "$STRAT" origin/state || { git rebase --abort || true; git reset -q --hard origin/state; echo "rebase failed" >&2; exit 1; }
  sleep $((attempt))
done
echo "could not push state" >&2; exit 1
