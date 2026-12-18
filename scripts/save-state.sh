#!/usr/bin/env bash
# Commits and pushes ./state if anything changed
set -euo pipefail
cd state
git config user.name "yogalert[bot]"
git config user.email "yogalert@users.noreply.github.com"
git add -A
if git diff --cached --quiet; then echo "state unchanged"; exit 0; fi
git commit -q -m "update state"
git push -q origin HEAD:state
