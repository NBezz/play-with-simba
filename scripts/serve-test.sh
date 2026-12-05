#!/bin/sh
# Serves the built game for the browser checks on port 4173, with the site's schedule pages
# (test/fixtures, copies of the public pages) that the "what's next" calendar reads.
set -e
cd "$(dirname "$0")/.."
for f in test/fixtures/*schedule.html; do cp "$f" dist/; cp "$f" "dist/$(basename "$f" .html)"; done
exec npx vite preview --port 4173 --strictPort
