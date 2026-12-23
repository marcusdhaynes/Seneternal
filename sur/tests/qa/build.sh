#!/usr/bin/env bash
set -euo pipefail
tools=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n1)
platform=$(find "$ANDROID_HOME/platforms" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n1)/android.jar
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/classes" "$tmp/dex"
javac -source 8 -target 8 -bootclasspath "$platform" -d "$tmp/classes" sur/tests/qa/DumpInstrumentation.java
"$tools/d8" --lib "$platform" --min-api 26 --output "$tmp/dex" "$tmp/classes/com/somniel/qa/DumpInstrumentation.class"
"$tools/aapt" package -f -M sur/tests/qa/AndroidManifest.xml -I "$platform" -F "$tmp/unsigned.apk"
(cd "$tmp/dex" && zip -q -j "$tmp/unsigned.apk" classes.dex)
"$tools/zipalign" -f 4 "$tmp/unsigned.apk" "$tmp/aligned.apk"
keytool -genkeypair -alias qa -keyalg RSA -keysize 2048 -validity 1 -dname CN=DisposableQA -keystore "$tmp/qa.jks" -storepass qa123456 -keypass qa123456 >/dev/null
"$tools/apksigner" sign --ks "$tmp/qa.jks" --ks-pass pass:qa123456 --key-pass pass:qa123456 --out qualification/qa-helper.apk "$tmp/aligned.apk"
"$tools/apksigner" verify qualification/qa-helper.apk
