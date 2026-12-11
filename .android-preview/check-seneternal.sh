
set -euo pipefail
mkdir -p diagnostic
adb logcat -c
rc=0
(
  set -e
  adb shell cmd connectivity airplane-mode enable
  adb shell svc wifi disable
  adb shell svc data disable
  adb install preview/Seneternal-Preview.apk
  adb shell am start -W -n com.somniel.seneternal.preview/.MainActivity
  node .android-preview/smoke.mjs com.somniel.seneternal.preview Seneternal
) 2>&1 | tee diagnostic/smoke.txt || rc=$?
adb exec-out screencap -p > diagnostic/runtime.png || true
adb logcat -d -v brief -s chromium AndroidRuntime Capacitor > diagnostic/webview.txt || true
if (( rc != 0 )); then exit "$rc"; fi
cp diagnostic/runtime.png preview/offline-launch.png
