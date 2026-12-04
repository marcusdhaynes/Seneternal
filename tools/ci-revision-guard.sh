#!/usr/bin/env bash
set -euo pipefail
: "${GITHUB_REPOSITORY:?repository required}"
: "${GITHUB_SHA:?revision required}"
[[ "$GITHUB_SHA" =~ ^[a-f0-9]{40}$ ]] || { echo 'Invalid expected revision' >&2; exit 1; }
actual=$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha)
[[ "$actual" =~ ^[a-f0-9]{40}$ ]] || { echo 'Invalid current main revision' >&2; exit 1; }
if [[ "$actual" != "$GITHUB_SHA" ]]; then
  echo "::error::Superseded revision $GITHUB_SHA; current main is $actual"
  exit 1
fi
echo "PASS: current main revision $actual"
