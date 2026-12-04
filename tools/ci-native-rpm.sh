#!/usr/bin/env bash
set -euo pipefail
cat /etc/os-release
rpmfile=/input/Seneternal-0.1.0-1.x86_64.rpm
rpm -qp --queryformat '%{NAME} %{VERSION} %{ARCH}\n' "$rpmfile"
dnf -y --setopt=retries=3 install "$rpmfile" xorg-x11-server-Xvfb xdotool xauth dbus-daemon shadow-utils
rpm -q seneternal
rpm -ql seneternal | grep -Fx /usr/bin/seneternal
test -x /usr/bin/seneternal
useradd -m ci-seneternal
cat > /tmp/check-window.sh <<'CHECK'
#!/usr/bin/env bash
set -euo pipefail
/usr/bin/seneternal >/tmp/app.stdout 2>/tmp/app.stderr &
pid=$!
cleanup(){ kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; cat /tmp/app.stdout /tmp/app.stderr; }
trap cleanup EXIT
window=''
for attempt in $(seq 1 60); do
  kill -0 "$pid" || { echo 'RPM app exited early' >&2; exit 1; }
  window=$(xdotool search --onlyvisible --name '^Seneternal$' 2>/dev/null | head -n 1) || window=''
  if [ -n "$window" ]; then break; fi
  sleep 1
done
test -n "$window"
sleep 5
kill -0 "$pid"
xdotool getwindowname "$window" | grep -Fx Seneternal
xdotool getwindowgeometry "$window"
echo 'PASS: actual RPM installed and running with visible native Seneternal window'
CHECK
# Use an unprivileged user with standard sandboxing; do not disable security.
chmod 755 /tmp/check-window.sh
runuser -u ci-seneternal -- timeout 100s dbus-run-session -- xvfb-run -a -s '-screen 0 1600x1000x24' bash /tmp/check-window.sh
