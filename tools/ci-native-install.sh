#!/usr/bin/env bash
set -euo pipefail
evidence="$PWD/install-evidence"
mkdir -p "$evidence"
case "${1:-}" in
linux)
  sudo apt-get -o Acquire::Retries=3 update
  sudo apt-get -o Acquire::Retries=3 install -y "$PWD/bundle/deb/Seneternal_0.1.0_amd64.deb" xvfb xauth xdotool dbus-x11 rpm
  dpkg-query -W -f='${Package} ${Version} ${Status}\n' seneternal | tee "$evidence/deb-install.txt"
  grep -F 'install ok installed' "$evidence/deb-install.txt"
  dpkg-query -L seneternal | grep -Fx '/usr/bin/seneternal'
  rpm -qp --queryformat '%{NAME} %{VERSION} %{ARCH}\n' bundle/rpm/Seneternal-0.1.0-1.x86_64.rpm | tee "$evidence/rpm-metadata.txt"
  chmod +x bundle/appimage/Seneternal_0.1.0_amd64.AppImage
  cat > "$RUNNER_TEMP/seneternal-window-check.sh" <<'CHECK'
#!/usr/bin/env bash
set -euo pipefail
label="$1"; shift
"$@" >"$EVIDENCE/$label.stdout.txt" 2>"$EVIDENCE/$label.stderr.txt" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
window=''
for attempt in $(seq 1 60); do
  kill -0 "$pid" || { echo "$label process exited early" >&2; exit 1; }
  window=$(xdotool search --onlyvisible --name '^Seneternal$' 2>/dev/null | head -n 1) || window=''
  if [ -n "$window" ]; then break; fi
  sleep 1
done
test -n "$window"
sleep 5
kill -0 "$pid"
xdotool getwindowname "$window" | grep -Fx Seneternal
xdotool getwindowgeometry "$window" | tee "$EVIDENCE/$label.window.txt"
echo "PASS: $label running with visible Seneternal window" | tee "$EVIDENCE/$label.result.txt"
CHECK
  export EVIDENCE="$evidence"
  timeout 100s dbus-run-session -- xvfb-run -a -s '-screen 0 1600x1000x24' bash "$RUNNER_TEMP/seneternal-window-check.sh" deb /usr/bin/seneternal
  # GitHub's runner has no guaranteed FUSE device. Exercise the actual
  # AppImage executable's supported extraction-and-run mode, not a rebuilt binary.
  timeout 100s dbus-run-session -- xvfb-run -a -s '-screen 0 1600x1000x24' bash "$RUNNER_TEMP/seneternal-window-check.sh" appimage env APPIMAGE_EXTRACT_AND_RUN=1 "$PWD/bundle/appimage/Seneternal_0.1.0_amd64.AppImage"
  ;;
macos)
  mountpoint=$(mktemp -d "$RUNNER_TEMP/seneternal-dmg.XXXXXX")
  dest="$RUNNER_TEMP/Seneternal.app"
  pid=''
  cleanup() {
    if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
    hdiutil detach "$mountpoint" >/dev/null 2>&1 || true
    rmdir "$mountpoint" 2>/dev/null || true
  }
  trap cleanup EXIT
  hdiutil attach -readonly -nobrowse -mountpoint "$mountpoint" bundle/dmg/Seneternal_0.1.0_aarch64.dmg | tee "$evidence/dmg-mount.txt"
  test -d "$mountpoint/Seneternal.app"
  test ! -e "$dest"
  ditto "$mountpoint/Seneternal.app" "$dest"
  executable=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$dest/Contents/Info.plist")
  test -x "$dest/Contents/MacOS/$executable"
  file "$dest/Contents/MacOS/$executable" | tee "$evidence/macos-executable.txt"
  cat > "$RUNNER_TEMP/seneternal-window-check.swift" <<'SWIFT'
import CoreGraphics
import Foundation
let pid = Int(CommandLine.arguments[1])!
guard let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { exit(1) }
for w in windows {
  guard (w[kCGWindowOwnerPID as String] as? Int) == pid,
        (w[kCGWindowLayer as String] as? Int) == 0,
        let bounds = w[kCGWindowBounds as String] as? [String: Any],
        let width = bounds["Width"] as? NSNumber,
        let height = bounds["Height"] as? NSNumber,
        width.doubleValue >= 100, height.doubleValue >= 100 else { continue }
  print("Visible native window: \(width)x\(height)")
  exit(0)
}
exit(1)
SWIFT
  swiftc "$RUNNER_TEMP/seneternal-window-check.swift" -o "$RUNNER_TEMP/seneternal-window-check"
  "$dest/Contents/MacOS/$executable" >"$evidence/macos.stdout.txt" 2>"$evidence/macos.stderr.txt" &
  pid=$!
  visible=0
  for attempt in $(seq 1 60); do
    kill -0 "$pid" || { echo 'macOS app exited before showing a window' >&2; exit 1; }
    if "$RUNNER_TEMP/seneternal-window-check" "$pid" >"$evidence/macos-window.txt"; then visible=1; break; fi
    sleep 1
  done
  test "$visible" = 1
  sleep 5
  kill -0 "$pid"
  "$RUNNER_TEMP/seneternal-window-check" "$pid" | tee "$evidence/macos-window.txt"
  echo 'PASS: DMG mounted, application copied and running with native window' | tee "$evidence/macos-result.txt"
  ;;
*) exit 1 ;;
esac
