#!/usr/bin/env bash
# Interface = exactly what web build produces, minus sw.js. Web source untouched.
set -euo pipefail; cd "$(dirname "$0")/.."
DST="$PWD/sur/dist/interface"; rm -rf "$DST"; mkdir -p "$DST"
npm ci --no-audit --no-fund
(cd apps/web && npm run prebuild && npx tsc -b && npx vite build --base=./)
cp -R apps/web/dist/. "$DST/"; find "$DST" -name '*.map' -delete
rm -f "$DST/sw.js"
test -f "$DST/index.html"; test ! -e "$DST/sw.js"
echo "interface files: $(find "$DST" -type f | wc -l) bytes: $(du -sb "$DST" | cut -f1)"
