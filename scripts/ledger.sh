#!/bin/bash
# Appends a result to the results ledger: LEDGER.md on the "results" branch of this repository, so every match,
# training run and benchmark stays readable later with plain git (artifacts expire and need a browser to download).
# usage: scripts/ledger.sh "<title>" <markdown file> [file to keep on the branch, e.g. trained weights] [path on the branch]
set -e
title="$1"; body="$2"; keep="$3"; keep_as="$4"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
dir=$(mktemp -d)
# a detached worktree, so the script can run more than once in one job
if git fetch -q origin results 2>/dev/null; then git worktree add -q --detach "$dir" FETCH_HEAD
else git worktree add -q --detach "$dir" HEAD && git -C "$dir" checkout -q --orphan "ledger-$$" && git -C "$dir" rm -rfq --ignore-unmatch .; fi
for attempt in 1 2 3 4 5; do
  {
    echo "## $(date -u '+%Y-%m-%d %H:%M UTC') · $title"
    echo
    echo "Run: ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID} · commit ${GITHUB_SHA:0:7}"
    echo
    cat "$body"
    echo
  } >> "$dir/LEDGER.md"
  if [ -n "$keep" ] && [ -f "$keep" ]; then mkdir -p "$dir/$(dirname "$keep_as")"; cp "$keep" "$dir/$keep_as"; git -C "$dir" add "$keep_as"; fi
  git -C "$dir" add LEDGER.md
  git -C "$dir" commit -q -m "Ledger: $title"
  git -C "$dir" push -q origin HEAD:refs/heads/results && { git worktree remove --force "$dir"; exit 0; }
  # someone else wrote first: start again from their version
  git -C "$dir" fetch -q origin results && git -C "$dir" reset -q --hard FETCH_HEAD
  sleep $((attempt * 3))
done
echo "could not write the ledger" >&2; exit 1
