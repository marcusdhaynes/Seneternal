# Seneternal CI/CD completion register
Infrastructure only. Checkpoint branches `checkpoint-001` and `checkpoint-001-live` are not modified. Baseline revision 543b1881180bd8d5d71980db39e76ce623e4b5b1. Implementation evidence is the commit adding this register; qualification remains pending until actual workflow runs complete. No acceptance criteria are relaxed.

## Baseline (wall time from run_started_at to updated_at, includes queue/service delays)
| Revision | CI | DreamHost | Pages | Evidence |
|---|---:|---:|---:|---|
| ed3ae6da | 15m07s | 15m08s | 1m50s | 47238316018 / 47238315815 / 47238315935 (all success) |
| 543b188 | 19m48s | 19m11s | 5m10s | 47242501134 / 47242501295 (failure), 47242501205 (success) |

Latest failed jobs 144736592834 and 144736666444: 931 unit tests passed; ten hand transfers passed; final focus test used a strict locator matching Pixi and Three.js canvases. This is a harness defect; corrected selector preserves the test. Pages 47156190961 failed at deployment service after artifact indexing; later successful run 47158776089. Superseded 0582220 runs cancelled. Prior Play 00 server parity restored by application work before this directive. No new application changes permitted.

## Register
| ID | Priority | Requirement / acceptance | Status | Implementation / evidence | Verification / remaining blocker |
|---|---|---|---|---|---|
| AUD-01 | High | Inspect all workflows, recent failures and timings | Implemented | Above; all 4 workflows inspected | More historical and native-run review needed |
| AUD-02 | High | Check manifests, permissions, platform and external service configs | Partial | npm workspaces, Tauri, Pages, DreamHost, relay audited | Host key, signing, release policy and settings access not confirmed |
| FAIL-01 | Critical | Preserve all browser assertions and fix strict selector | Implemented | tools/browser-controls-smoke.mjs | New run must prove all focus assertions pass |
| FAIL-02 | High | Classify further application vs infrastructure defects | Open | Existing tests retained | Do not alter application code if failure is genuine |
| SPEED-01 | High | One shared unit/type/security gate and relay test per revision | Implemented | ci.yml | Compare measured cold/warm runs |
| SPEED-02 | High | Independent browser shards; preserve all 10-round sequences | Implemented | ci.yml, browser harness | Confirm both shards pass |
| SPEED-03 | High | Build each distinct base-path variant once and deploy exact artifact | Implemented | ci.yml, ci-artifact.mjs | Verify artifact downloads and live checks |
| SPEED-04 | Medium | Cache npm downloads, reduce repeat work | Implemented | setup-node cache keyed by manifests | Lockfile absent; warm timings pending |
| SPEED-05 | Medium | Dependency-aware change detection/compiler cache/checkout reduction | Open | Full shared checks preserved | No safe path filter proven; no identical variant rebuild |
| PLATFORM-01 | High | Independent web target builds and publications after shared qualification | Implemented | separate jobs with distinct dependencies | Verify one target can fail without blocking other |
| PLATFORM-02 | High | Independent Windows/macOS/Linux packaging | Partial | native matrix retained, fail-fast false, per-platform concurrency/timeouts | No native release triggered; validate packages/signing |
| TEST-01 | High | Preserve coverage and deterministic fixtures | Implemented | Only harness selector and sharding changed | Actual runs pending |
| TEST-02 | Medium | Replace remaining fragile waits and arbitrary delays | Open | No assertions removed | Profile and verify individually |
| RES-01 | High | Bounded transient publication fetch retry; explicit timeouts | Implemented | verify-public-multiplayer.mjs, workflow timeouts | Exercise failure cases |
| RES-02 | Medium | Artifact indexing and integrity validation | Implemented | Pages bounded polling; SHA256 archive manifest | Confirm live deployment |
| RES-03 | Medium | Registry/cache/runner/emulator/SSH recovery | Open | No blind retry of deterministic failures | Classify observed errors first |
| TOOL-01 | High | Pin tested Node and verified web Actions revisions | Implemented | 22.23.5 from CI logs; immutable action commits | Native Rust/Tauri action still floating |
| TOOL-02 | High | Commit verified npm/Cargo lockfiles, use reproducible installs | Partial | Conditional npm ci, dependency inventory artifact | Neither lockfile tracked; generate/verify separately; local registry unavailable |
| TOOL-03 | High | Audit known vulnerabilities without suppressing findings | Implemented | npm audit high/critical gate | Findings not yet verified; report rather than change application dependencies |
| QUEUE-01 | Critical | Cancel superseded qualification only, serialize publication, reject stale revisions | Implemented | job-level concurrency, main head guards | Verify overlapping runs; old active deployment completes before next |
| ART-01 | Critical | Revision-bound target archive, SHA256, required assets, retention | Implemented | ci-artifact.mjs, 30-day build artifact | Verify downloads; permanent release archive strategy open |
| WEB-01 | Critical | Correct distinct base paths, existing domains and exact live asset checks | Implemented | Pages case check, JS/CSS/SW verification | Run against both sites |
| WEB-02 | High | Preserve active sessions, offline and old assets | Partial | existing asset protection retained, no SW/source changes | Full offline/cache qualification open |
| SEC-01 | Critical | Least privilege, credentials never exposed, no additional services | Partial | web qualification contents read, Pages grants restricted to deploy caller/job; SSH key cleanup | Existing host-key checking disabled; require independently verified host key before enforcing |
| SEC-02 | High | Native signing and security configuration | Open | No existing signing safeguards changed | Verify native release |
| PRE-01 | Critical | Inspect diff and verify syntax; no application modification | Partial | infrastructure-only diff | Local dependency registry unavailable; GitHub verification required |
| LIVE-01 | Critical | Live qualified revision and checksum verification | Open | Deployment verification strengthened | Await actual publication results |
| ROLLBACK-01 | Critical | Preserve checkpoints and data; atomic publish where feasible | Partial | checkpoint refs unchanged; delayed rsync updates, stale guards | Full directory atomicity and rollback drill not established |
| PREVENT-01 | High | Regression evidence, durable register and clear diagnostics | Implemented | this register + failure-specific fix | Update with real run evidence |
| REPORT-01 | High | Measured improvements and complete final report | Open | Baselines recorded | No optimized times until runs complete |

Native manual/release pipeline retained; browser extensions and mobile native packaging not evidenced in repository. Web publication now uses shared browser/security qualification for both destinations; manual web dispatch uses Seneternal CI. GitHub Pages and DreamHost build variants are intentionally distinct (base path and relay environment). No application source, assets, databases, secrets, or checkpoints modified. No new paid services.

## Round 2: qualification evidence and dependency preparation
Run [47249198425](https://github.com/marcusdhaynes/Seneternal/actions/runs/47249198425) at 7592a9e56229534639bcdd72bc5303f1055187d1: qualify job 144760238992 reports 931 passes, 0 failures, TypeScript success and 0 npm audit vulnerabilities; controls job 144760238759 passed all radial, hold, resize and actual Lua tests; production relay job 144760238917 passed 10/10 Play 00 placements and all other live integration checks. Builds 144760238558 (Pages, Vite 8.06s) and 144760239496 (DreamHost, 7.74s) passed. Vite previous timings 11.73s and 11.85s respectively are observations, not controlled cache-matched comparisons. Artifacts 15798290471 and 15798560799 indexed; final table qualification/publication still pending at preparation time.

TOOL-02: exact npm lock recovered from dependency inventory artifact 15798350463; SHA-256 0ff3d519624810a0f0abbccfd3887f3c5865f92661716fa0c7bb935fc9551d41, lockfile v3, 121 package records. Preparation branch validates the exact bytes with npm ci, audit, unit tests and type checks before committing only package-lock.json. No automatic main merge. Remove the one-time bootstrap workflow before integration. Future installs require lockfile, cache keys use lock content. Native action revisions resolved from upstream refs, actual Rust toolchain/native packages still unverified. DreamHost reusable workflow receives only its three named secrets. This branch is deliberately separate to avoid cancelling the active production qualification. No application files or checkpoints changed.
