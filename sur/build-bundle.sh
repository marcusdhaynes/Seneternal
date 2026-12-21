#!/usr/bin/env bash
set -uo pipefail
exec > >(tee /tmp/sur-bundle.log) 2>&1
set -e
redact(){ sed -E 's/AIza[0-9A-Za-z_-]+/[REDACTED]/g; s/sk-[A-Za-z0-9_-]+/[REDACTED]/g; s/eyJ[A-Za-z0-9_.-]+/[REDACTED]/g; s/(ghp|github_pat)_[A-Za-z0-9_]+/[REDACTED]/g'; }
on_exit(){ c=$?; sleep 1; if [ $c -ne 0 ]; then echo "::error::ERRORS: $(grep -iE 'error|failed|exception|not found|VERIFY|SECRET|cannot|TS[0-9]{4}|panic' /tmp/sur-bundle.log | tail -n 25 | redact | tr '\n' ' ' | tail -c 2200)"; echo "::error::TAIL: $(tail -c 1800 /tmp/sur-bundle.log | redact | tr '\n' ' ')"; fi; }; trap on_exit EXIT
cd "$(dirname "$0")/.."
node --version; node --test sur/tests/sur.test.mjs
bash sur/prepare.sh
rm -rf sur/dist/bundle && mkdir -p sur/dist/bundle
node sur/tools/build-bundle.mjs --src sur/dist/interface --out sur/dist/bundle --version 1.0.0 --build "${GITHUB_RUN_NUMBER:-1}" --created "$(date -u +%FT%TZ)" --blob-base https://marcusdhaynes.github.io/Seneternal/sur/objects/
# containers need interface too (bundled fallback) - same tarball
cp -R sur/dist/interface sur/dist/bundle/interface
tar -czf sur/dist/sur-bundle.tar.gz -C sur/dist/bundle .
ls -l sur/dist/sur-bundle.tar.gz && cat sur/dist/bundle/bundled-release.json
LIST=$(tar -tzf sur/dist/sur-bundle.tar.gz)
grep -q 'interface/index.html$' <<<"$LIST" && grep -q 'bundled-release.json$' <<<"$LIST" && grep -qE 'objects/[0-9a-f]{64}$' <<<"$LIST" && grep -qE 'interface/.+\.js$' <<<"$LIST" || { echo "VERIFY FAILED: bundle tar missing interface/index/manifest/objects/js"; echo "$LIST" | head -n 60; exit 1; }
if grep -q 'interface/sw.js$' <<<"$LIST"; then echo "VERIFY FAILED: sw.js in bundle"; exit 1; fi
echo "VERIFY OK: bundle contains interface+manifest+objects"
