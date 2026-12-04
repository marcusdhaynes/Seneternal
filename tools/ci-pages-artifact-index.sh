#!/usr/bin/env bash
set -euo pipefail
: "${PAGES_ARTIFACT_NAME:?missing name}"
: "${PAGES_ARTIFACT_ID:?missing id}"
[[ "$PAGES_ARTIFACT_ID" =~ ^[0-9]+$ ]]
for attempt in $(seq 1 8); do
  if artifacts=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/artifacts?per_page=100"); then
    count=$(jq --arg name "$PAGES_ARTIFACT_NAME" '[.artifacts[] | select(.name == $name and .expired == false)] | length' <<< "$artifacts")
    [[ "$count" -le 1 ]] || { echo 'Ambiguous Pages artifact' >&2; exit 1; }
    if [[ "$count" == 1 ]]; then
      actual=$(jq -r --arg name "$PAGES_ARTIFACT_NAME" '.artifacts[] | select(.name == $name and .expired == false) | .id' <<< "$artifacts")
      [[ "$actual" == "$PAGES_ARTIFACT_ID" ]] || { echo 'Pages artifact ID mismatch' >&2; exit 1; }
      echo "PASS: indexed exact Pages artifact $PAGES_ARTIFACT_NAME id=$actual"
      exit 0
    fi
  fi
  if [[ "$attempt" != 8 ]]; then sleep "$(( attempt < 5 ? attempt * 2 : 10 ))"; fi
done
echo 'Pages artifact unavailable within bounded indexing window' >&2
exit 1
