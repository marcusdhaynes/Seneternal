#!/usr/bin/env bash
set -euo pipefail
umask 077
prior=$(realpath "$1")
current=$(realpath "$2")
evidence=$(realpath "$3")
mkdir -p "$evidence"
root=$(mktemp -d "$HOME/.ci-ssh-drill.XXXXXX")
port=22222
runner_user=$(id -un)
cleanup(){
  if [[ -f "$root/sshd.pid" ]]; then sudo kill "$(cat "$root/sshd.pid")" 2>/dev/null || true; fi
  if [[ -f "$root/sshd.log" ]]; then sudo cat "$root/sshd.log" > "$evidence/sshd.log"; fi
  rm -rf "$root"
}
trap cleanup EXIT
ssh-keygen -q -t ed25519 -N '' -f "$root/host"
ssh-keygen -q -t ed25519 -N '' -f "$root/client"
ssh-keygen -q -t ed25519 -N '' -f "$root/wrong"
cp "$root/client.pub" "$root/authorized_keys"
# Trust the host public key we just generated locally, NOT a network scan.
printf '[127.0.0.1]:%s %s\n' "$port" "$(cut -d' ' -f1,2 "$root/host.pub")" > "$root/known_hosts"
printf '[127.0.0.1]:%s %s\n' "$port" "$(cut -d' ' -f1,2 "$root/wrong.pub")" > "$root/wrong_hosts"
cat > "$root/sshd_config" <<EOF
Port $port
ListenAddress 127.0.0.1
HostKey $root/host
PidFile $root/sshd.pid
AuthorizedKeysFile $root/authorized_keys
StrictModes yes
PubkeyAuthentication yes
AuthenticationMethods publickey
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
UsePAM yes
AllowUsers $runner_user
LogLevel VERBOSE
EOF
cat > "$root/ssh_config" <<EOF
Host staging
  HostName 127.0.0.1
  Port $port
  User $runner_user
  IdentityFile $root/client
  IdentitiesOnly yes
  BatchMode yes
  StrictHostKeyChecking yes
  UserKnownHostsFile $root/known_hosts
  GlobalKnownHostsFile /dev/null
  ConnectTimeout 3
  ConnectionAttempts 1
EOF
sudo mkdir -p /run/sshd
sudo /usr/sbin/sshd -t -f "$root/sshd_config"
sudo /usr/sbin/sshd -f "$root/sshd_config" -E "$root/sshd.log"
ssh -F "$root/ssh_config" staging true
echo 'PASS: actual loopback SSH accepts independently generated trusted host identity'
if ssh -F "$root/ssh_config" -o "UserKnownHostsFile=$root/wrong_hosts" staging true >"$evidence/wrong-host.txt" 2>&1; then echo 'Wrong host accepted' >&2; exit 1; fi
grep -E 'Host key verification failed|REMOTE HOST IDENTIFICATION HAS CHANGED' "$evidence/wrong-host.txt"
echo 'PASS: mismatched host identity rejected before remote execution'
if timeout 10s ssh -F "$root/ssh_config" -p 22223 staging true >"$evidence/connection-failure.txt" 2>&1; then echo 'Unexpected connection' >&2; exit 1; fi
grep -Ei 'Connection refused|Connection timed out|connect to host' "$evidence/connection-failure.txt"
echo 'PASS: bounded connection failure'
if timeout 10s ssh -F "$root/ssh_config" -o HostName=seneternal-ci-nonexistent.invalid staging true >"$evidence/dns-failure.txt" 2>&1; then echo 'Unexpected DNS success' >&2; exit 1; fi
grep -Ei 'Could not resolve hostname|Name or service not known|Temporary failure in name resolution' "$evidence/dns-failure.txt"
echo 'PASS: bounded DNS failure'
tree_hash(){ (cd "$1" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) | sha256sum | cut -d' ' -f1; }
remote="$root/releases"
mkdir -p "$remote/previous" "$remote/interrupted" "$remote/candidate"
cp -a "$prior/." "$remote/previous/"
# Explicit synthetic old asset to exercise retention even if source builds are byte-identical.
mkdir -p "$remote/previous/assets"
printf 'CI ONLY old hashed asset\n' > "$remote/previous/assets/ci-retention-fixture-9a5619.js"
ln -s previous "$remote/live"
oldhash=$(tree_hash "$remote/live")
# Stage through the real SSH transport; interrupt during a throttled transfer.
set +e
timeout --kill-after=3s 2s rsync -av --bwlimit=128 -e "ssh -F $root/ssh_config" "$current/" "staging:$remote/interrupted/" >"$evidence/interrupted.txt" 2>&1
status=$?
set -e
test "$status" -eq 124
test "$(readlink "$remote/live")" = previous
test "$(tree_hash "$remote/live")" = "$oldhash"
echo 'PASS: interrupted real rsync cannot modify current live tree'
# Copy previous to a fresh staging directory; preserve old hashed assets
# with the same receiver-side protect rule as production, but promote only
# after verifying every candidate file against the source tree.
cp -a "$remote/previous/." "$remote/candidate/"
rsync -av --delay-updates --delete-delay --delete --filter='P /assets/***' -e "ssh -F $root/ssh_config" "$current/" "staging:$remote/candidate/" >"$evidence/transfer.txt"
(cd "$current" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) > "$evidence/candidate-files.sha256"
(cd "$remote/candidate" && sha256sum -c "$evidence/candidate-files.sha256") > "$evidence/verified-files.txt"
cmp "$remote/previous/assets/ci-retention-fixture-9a5619.js" "$remote/candidate/assets/ci-retention-fixture-9a5619.js"
test "$(tree_hash "$remote/live")" = "$oldhash"
echo 'PASS: real SSH retry transferred exact candidate files and retained old synthetic hashed asset'
ssh -F "$root/ssh_config" staging "cd '$remote' && ln -s candidate next && mv -Tf next live"
test "$(readlink "$remote/live")" = candidate
(cd "$remote/live" && sha256sum -c "$evidence/candidate-files.sha256") >/dev/null
echo 'PASS: verified staging directory promoted atomically on isolated SSH host'
ssh -F "$root/ssh_config" staging "cd '$remote' && ln -s previous next && mv -Tf next live"
test "$(tree_hash "$remote/live")" = "$oldhash"
echo 'PASS: SSH rollback restores previous full tree exactly'
