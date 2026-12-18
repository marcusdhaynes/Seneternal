#!/usr/bin/env bash
set -euo pipefail
npm ci --no-audit --no-fund
npm run build
test -s apps/web/dist/index.html
mkdir -p .android-durable/public
cp -a apps/web/dist/. .android-durable/public/
