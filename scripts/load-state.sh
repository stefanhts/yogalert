#!/usr/bin/env bash
# Checks out the `state` branch (creating it if missing) into ./state, then migrates old format.
set -euo pipefail
if git ls-remote --exit-code --heads origin state >/dev/null 2>&1; then
  git fetch --depth=1 origin state:refs/remotes/origin/state
  git worktree add -B state state origin/state
else
  git worktree add --orphan -b state state
fi
node bin/migrate-state.js
