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

## Weighted acceptance ledger — round 3
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified (including open), P=pending qualification, B=blocked. Previous score is reconstructed from the last round's documented evidence using the same fixed denominators; no credit for merely implemented controls. References to 961f807 identify the locked preparation baseline; the new test and qualification workflow evidence is the commit introducing this ledger. No original requirements removed. This ledger supersedes earlier coarse status labels, retaining their acceptance scope.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | P | 7592a9e / 47249198425 | Table shard running; no app change permitted |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | U | U | 7592a9e | Final browser and deployment outcome required |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 2/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | P | P | 7592a9e / 47249198425 | Controls passed, tabletop pending |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | U | P | 961f807 / 47249992851 | Controlled install benchmark newly implemented; cache and build comparisons pending |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 7592a9e | Vite measurements only, full timings pending |

### Independent Platform Qualification (10%) — 1/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | P | P | 7592a9e / 47249198425 | Both publications pending |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | U | P | 961f807 | New non-publishing native qualification |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | U | P | 961f807 | New non-publishing native qualification |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | U | P | 961f807 | New non-publishing native qualification |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | P | 7592a9e / 47249198425 | Table job 144760238916 pending |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 0/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | U | P | 961f807 | New local HTTP failure-injection tests |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | U | P | 961f807 | New actual archive failure-injection tests |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | P | P | 7592a9e / 47249198425 | Publication pending |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | 7592a9e | No verified retry policies yet |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | U | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | U | U | 961f807 | Validated preparation branch not merged |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | U | P | 961f807 | Actions pinned; Rust stable resolution and native validation pending |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | U | P | 961f807 | Native runs generate candidate lockfiles; compare before integration |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 8ccb5a6 / 47249198425 | Separate preparation branch; main unchanged |

### Artifact and Release Management (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | U | P | 961f807 | New archive tests; deployment retrieval pending |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | U | P | 961f807 | Non-publishing qualification artifacts pending; real release verification remains |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 0/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | P | P | 7592a9e / 47249198425 | Await qualified publication |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | P | P | 7592a9e / 47249198425 | Await qualified publication |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 7592a9e | No SW/application change; offline test required |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 7592a9e | Retention configured; behavior qualification pending |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 7592a9e | Trusted host key/host administration not available |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | P | 961f807 | Non-publishing package run pending; signing not yet qualified |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 7592a9e / 961f807 | Git tree and changed paths inspected |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both refs checked |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |

**Previous 32.25%; current 33.25%; +1.00 percentage points.** 22 verified, 18 unverified, 18 pending, 3 blocked. No credit for new tests or native builds until executed. Mobile native and browser-extension packaging not evidenced by current repository; responsive web remains in scope. Existing native release workflow and distribution channels retained. No new releases are published by native qualification. The original one-time lock recovery workflow has been removed after successful validation (47249992851); lockfile remains on preparation branch. Main stays at 7592a9e until active run 47249198425 terminates. Next: verify tabletop result, integration of lockfile/qualified infrastructure, actual publications, then native package/signing and controlled performance evidence.


## Round 4 observed evidence
Production run 47249198425 completed failure: 931 tests, types, audit, both builds, controls and relay passed. Table job 144760238916 passed all ten hand placements but timed out at self focus assertion (line 331); both publications skipped. No application-code change authorized. Diagnostic capture adds exact pointer times, targets, camera state and a failure screenshot without changing any assertion. Next qualification must still pass all checks.

Infrastructure run 47251297263 passed 4/4 fault-injection contracts, 931/931 unit tests, types, zero reported npm vulnerabilities. Same-run npm installation: 4030ms cold, 2462ms warm (38.91% lower); not a complete cold/warm build comparison.

Actual web artifacts independently downloaded and verified: Pages 15798290471 outer SHA256 309733b0650e056535cf84fec62a1ca0d3c013756f4b659ad6a40a520d676942, inner 53160ccc7f18d085544b0409bf2b3be8811268a87d370399b552a6fb0448182b; DreamHost 15798560799 outer ac3248d634deb7d72098abe3ef404bb68c9fd000e9b2adcdbe0b84afc66c4cb7, inner 0f495b7c3b1e88f530156a3313aa45a0e1477a0644259e2b731851f8bd0c6486. Both ZIP CRC checks passed and each tar contained 53 entries with HTML and service worker. macOS ARM64 artifact 15801681602 outer 994cffb7f76bd71be4e92eb59d78786be2f116b6424ff8185898e1706b168bbe; inner 9cd62eacd765bd146fd3b5b70f1bcb07626a42dae00033cb6ac6d8111285f258; real DMG 25,524,955 bytes. Cargo lock candidate fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725; do not adopt before comparing Windows/Linux candidates. No desktop launch/signing verification yet.

### Observed runner timings (GitHub Jobs API, seconds)
| Revision / runs | Job queue per job | Unit tests total | Browser tests total | Relay tests total | Build steps total | Runner-seconds | Publication |
|---|---|---:|---:|---:|---:|---:|---|
| ed3ae6da / 47238316018, 47238315815, 47238315935 | 2–5 | 45 | 1481 | 42 | 72 | 1909 | DreamHost and Pages passed (2s and 7s publication steps) |
| 543b188 / 47242501134, 47242501295, 47242501205 | 2–10 | 51 | 2142 | 21 | 60 | 2402 | Pages only (6s publication step); other workflows failed |
| 7592a9e / 47249198425 | 3–4 | 14 | 1107 | 83 | 42 | 1467 | Both skipped |

Consolidated failed run used 38.93% fewer observed runner-seconds vs previous failed revision's three runs, and 23.15% fewer vs last successful baseline. This is not equivalent successful end-to-end performance qualification: workload and runner timing differ, and publication was skipped. Current packaging steps rounded to 0s by Jobs API; upload steps 2–3s. Build steps 21s each, Vite 7.74/8.06s. Queue time measured job created_at→started_at, runner consumption started_at→completed_at; excludes skipped jobs. Controlled cold/warm compilation measurement added to independent benchmark workflow, not yet run. Main now integrates validated lock and all preparation improvements after prior production run finished; existing native qualification continues on original branch and no checkpoints changed.

## Weighted acceptance ledger — round 4
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 3 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | U | 7592a9e / 47249198425 | Selector fixed; actual self focus assertion timed out at line 331 after ten hand transfers. New non-invasive diagnostics; no application fix authorized. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | U | U | 7592a9e / 47249198425 | Self focus regression unresolved; do not weaken gate or alter app. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 2/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | P | U | 7592a9e / 47249198425 | Controls passed and all ten hand transfers passed, but focus failed; coverage retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | P | P | 9bf9a56 / 47251297263 | Paired npm install: 4030ms cold, 2462ms warm (38.91% less); build benchmark still required. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 7592a9e / 47249198425 | Job timing and runner consumption baseline now recorded below; successful comparable publication and cold/warm build still unverified. |

### Independent Platform Qualification (10%) — 1/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | P | U | 7592a9e / 47249198425 | Shared gate correctly blocked both publications after table failure; independent publication still unverified. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | P | 961f807 | New non-publishing native qualification |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | P | U | 9bf9a56 / 47251297194 | macOS arm64 DMG built and archive retrieved/verified; install/launch compatibility remains unverified. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | P | 961f807 | New non-publishing native qualification |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | U | 7592a9e / 47249198425 | Ten real hand transfer rounds passed; self focus failed. Diagnostic logging retains exact assertions. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | P | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | P | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | P | U | 7592a9e / 47249198425 | Artifact indexed and verified; Pages publication skipped due browser gate. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | 7592a9e | No verified retry policies yet |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | U | P | 961f807 / 47249992851 | Exact tested lockfile integrated on main with this round's commit; repeat full qualification pending. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 961f807 | Actions pinned; Rust stable resolution and native validation pending |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 961f807 | Native runs generate candidate lockfiles; compare before integration |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 8ccb5a6 / 47249198425 | Separate preparation branch; main unchanged |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | P | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 9bf9a56 / 47251297194 | macOS artifact 15801681602 verified zip, inner archive SHA256 and DMG size; other platforms/release verification pending. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 0/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | P | U | 7592a9e / 47249198425 | Production publication skipped; prior known-good site unchanged by workflow. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | P | U | 7592a9e / 47249198425 | Production publication skipped; prior Pages build unchanged by workflow. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 7592a9e | No SW/application change; offline test required |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 7592a9e | Retention configured; behavior qualification pending |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 7592a9e | Trusted host key/host administration not available |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | P | 961f807 | Non-publishing package run pending; signing not yet qualified |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 7592a9e / 961f807 | Git tree and changed paths inspected |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both refs checked |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |

**Previous 33.25%; current 38.25%; +5.00 percentage points.** 25 verified, 25 unverified, 8 pending, 3 blocked. Next: obtain actual focus diagnostics, resolve infrastructure-only findings, verify new main qualification, compare native Cargo lock candidates and run controlled build benchmark. App changes are forbidden under directive.

## Round 4 supplemental Windows qualification evidence
Run 47251297194, job 144767393154: Rust release compilation passed (4m26s); WiX and NSIS generated MSI and EXE, but archive command failed because GNU tar interpreted D: as a remote archive host. No application defect. Corrected the archive command to write a relative filename from repository root with -C bundle directory. The separate cicd-windows-qualification branch reruns only Windows, avoiding interruption of Linux and main qualification. PLATFORM-02w and ART-01c remain pending until the corrected job and actual artifact/compatibility checks pass. The fix branch is not yet merged; keep all release formats and all other platform checks. No percentage credit granted merely for this fix.


## Seneternal 008 — round 5 evidence
Main remains 5a6d16f708c31e6d5897804bcd86e19761d3c9f0; production run 47252608535 remains active, with shared qualification, both target builds, controls and relay passing; tabletop 144771872973 still running. Latest shared qualification logs: 931/931 tests, 4/4 infrastructure contracts, TypeScript checks and 0 npm audit vulnerabilities. No production publication confirmed. Linux job 144767393437 still running at system dependency installation. No active run cancelled.

Windows correction from preceding round 7e7efa7b5f4627bf50766f50b2302f8b7ffb6f2d passed run 47252754759/job 144772366669. Actual artifact 15801492366 downloaded: 49,764,591 bytes, ZIP CRC passed; outer SHA256 e1d20e41f921418a821657ed662b78b61e80cda584dfa22f292fde4a6a3b2495 matches GitHub digest; inner tar SHA256 475b758d9343b214e0e7d07383a6a4e8352921284abc1df34daae24310f537c2 matches embedded manifest. MSI 25,370,624 bytes (OLE magic d0cf11e0a1b11ae1); NSIS EXE 24,535,994 bytes (MZ magic). Windows Cargo lock SHA256 fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725 matches independently verified macOS candidate. Linux still required; no lock adoption, no release publication, no install/launch claim.

New implementation commit 0cc6ee783c2b45226cac815fcff095ae78596926 on cicd-performance-qualification changes benchmark workflow: two same-runner cold/warm build pairs, identical npm flags, fresh npm cache for cold install, all generated TypeScript compiler state cleared before each cold build, clean dist before both builds, exact per-file output SHA256 comparisons, lock diff gate, ref-specific concurrency and docs-only push exclusion. Run 47253858461/job 144776094473 currently executing paired build step; log endpoint not yet available. No new speed claim. This branch includes the verified Windows archive correction and is isolated from main. Main-to-candidate diff contains only two workflow files and this register. Checkpoints independently re-read: checkpoint-001 543b1881180bd8d5d71980db39e76ce623e4b5b1; checkpoint-001-live ed3ae6da21566417f49c37d07727914d7931548d. No source, assets, UI, database, secrets, release, update mechanism or checkpoint modified; no new paid services. Existing application behavior is not requalified until full gate passes.

## Weighted acceptance ledger — round 5 (Seneternal 008)
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 4 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | U | U | 7592a9e / 47249198425 | Selector fixed; actual self focus assertion timed out at line 331 after ten hand transfers. New non-invasive diagnostics; no application fix authorized. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | U | U | 7e7efa7 / 47252754759; 5a6d16f / 47252608535 | Windows GNU tar failure fixed and corrected job passed; self focus diagnosis still unresolved; do not weaken gate. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 2/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | U | U | 7592a9e / 47249198425 | Controls passed and all ten hand transfers passed, but focus failed; coverage retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | P | P | 0cc6ee7 / 47253858461 | Prior paired npm install 4030ms cold, 2462ms warm. Two paired builds with identical command, clean distributable output and SHA256 comparison running. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 0cc6ee7 / 47253858461 | Benchmark running; baseline and observed runner consumption retained. No new performance improvement credit before measurements. |

### Independent Platform Qualification (10%) — 1/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 7592a9e / 47249198425 | Shared gate correctly blocked both publications after table failure; independent publication still unverified. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | P | 7e7efa7 / 47252754759 | Windows x64 MSI and NSIS EXE built, archive verified independently. Installation, launch and compatibility remain pending. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | U | U | 9bf9a56 / 47251297194 | macOS arm64 DMG built and archive retrieved/verified; install/launch compatibility remains unverified. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | P | 961f807 | New non-publishing native qualification |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | U | U | 7592a9e / 47249198425 | Ten real hand transfer rounds passed; self focus failed. Diagnostic logging retains exact assertions. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | U | U | 7592a9e / 47249198425 | Artifact indexed and verified; Pages publication skipped due browser gate. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | 7592a9e | No verified retry policies yet |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | P | 5a6d16f / 47252608535 | Committed lockfile enforced; latest qualify job 144771873178 passed npm ci, 931 unit tests, 4 contracts, types and audit; full repeat qualification pending. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 961f807 | Actions pinned; Rust stable resolution and native validation pending |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 7e7efa7 / 47252754759; 9bf9a56 / 47251297194 | macOS and Windows Cargo lock SHA256 identical (fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725); Linux comparison and adoption pending. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 0cc6ee7 / 47253858461; 5a6d16f / 47252608535 | Separate performance branch and ref-specific concurrency. Main and existing Linux run untouched. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 7e7efa7 / 47252754759; 9bf9a56 / 47251297194 | Windows and macOS archive bytes verified independently. Linux, published release and installation qualification pending. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 0/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | U | U | 7592a9e / 47249198425 | Production publication skipped; prior known-good site unchanged by workflow. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | U | U | 7592a9e / 47249198425 | Production publication skipped; prior Pages build unchanged by workflow. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 7592a9e | No SW/application change; offline test required |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 7592a9e | Retention configured; behavior qualification pending |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 7592a9e | Trusted host key/host administration not available |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | P | 961f807 | Non-publishing package run pending; signing not yet qualified |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 5a6d16f..0cc6ee7 | GitHub compare: only .github/workflows/ci-preparation.yml, .github/workflows/native-qualification.yml and docs/CICD_COMPLETION.md changed. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both original checkpoint refs re-read and identical to baseline; no writes. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |

**Previous 38.25%; current 38.25%; +0.00 percentage points.** 25 verified, 25 unverified, 8 pending, 3 blocked. Windows archive is a verified sub-result, not a complete acceptance criterion; no credit for partially satisfied platform, toolchain or release criteria. Next: inspect completed benchmark and full tabletop diagnostics, compare Linux Cargo lock, integrate independently qualified workflow changes only after main run terminates.


## Round 6 evidence and implementation
Production run 47252608535 completed failure; both deployments skipped. Shared qualification, controls, relay and both builds passed. Table job 144771872973 completed all ten real round trips before the self focus failed. Its actual hit target was SPAN then TD, while the existing TableCanvas focusSeatAt rejects anything except the actual canvas. Updated ONLY the test harness: real exposed-point selection within the same mat or nameplate, no forced clicks or hidden overlays, no focus assertion changes, no retries after a failed gesture; retain JSON independently of screenshot failure. Main integration is based on the prior performance candidate after all preceding runs finished.

Benchmark run 47253858461 / job 144776094473 succeeded (931 unit, 4 infrastructure, type checks, audit zero vulnerabilities). Cold/warm npm 4051/3400ms (16.07% lower), paired build 24058/24154ms and 23490/23817ms; mean 23774/23985.5ms (0.89% slower warm). Both SHA256 output manifests identical; no claimed compilation acceleration. SPEED-04 fully measured and verified, not contingent on speed increase. Previous install comparison 4030/2462ms retained.

Production job API timings for 47252608535: job queue 2–3 seconds, unit 16s, infrastructure contracts 2s, types 11s, browser tests 988s total (921 table + 67 controls), relay 8s, distinct build steps 52s total (22 DreamHost + 30 Pages), packaging rounded to zero seconds, uploads 1/2 seconds, runner consumption 1226s across six executed jobs (42+961+13+43+42+125). Deployment skipped, so no optimized end-to-end publication comparison. Linux native job 144767393437 succeeded, generated DEB 24.29 MiB, RPM 24.29 MiB, AppImage 98.96 MiB plus fourth bundle; artifact 15803977288 indexed at 412022121 bytes with digest 6d8795b20d49d136e8b7d89738b897c7184d9faac30d5d79d2ab8c6459670937. New non-publishing native artifact audit downloads original Windows/macOS/Linux artifacts using read-only action permission, checks internal SHA256 manifests, exact platform installers and identical Cargo locks, retains small evidence. No install, signing, launch or public release claim. All three logged rustc 1.100.1; native toolchain pinning and SDK qualification remain open. Checkpoints 543b1881180bd8d5d71980db39e76ce623e4b5b1 / ed3ae6da21566417f49c37d07727914d7931548d reread unchanged. No application source, database, interface, security behavior, secrets, checkpoints or release modified. No new paid service.

## Weighted acceptance ledger — round 6
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 5 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | U | P | 5a6d16f / 47252608535 | Real focus clicks intercepted by SPAN and TD; actual handler accepts canvas only (TableCanvas.tsx 5318–5320). New harness chooses unobstructed point on same target before one real double-click; all focus assertions retained. New main run required. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | U | P | 7e7efa7 / 47252754759; 5a6d16f / 47252608535 | Windows failure fixed; focus target correction implemented, not yet verified; full gate must pass. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 3/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | U | P | 5a6d16f / 47252608535 | Controls and ten table transfers passed; focus failure diagnosed; new qualification pending. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | P | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 5a6d16f / 47252608535; 0cc6ee7 / 47253858461 | Separate queue, test, package and runner measurements recorded. No optimized successful deployment or commit-to-publication measurement. |

### Independent Platform Qualification (10%) — 1/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 7592a9e / 47249198425 | Shared gate correctly blocked both publications after table failure; independent publication still unverified. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | P | 7e7efa7 / 47252754759 | Windows x64 MSI and NSIS EXE built, archive verified independently. Installation, launch and compatibility remain pending. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | U | U | 9bf9a56 / 47251297194 | macOS arm64 DMG built and archive retrieved/verified; install/launch compatibility remains unverified. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | U | 9bf9a56 / 47251297194 | Linux job passed; DEB, RPM, AppImage plus fourth bundle generated. Artifact 15803977288 indexed. Installation/launch compatibility not verified. |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | U | P | 5a6d16f / 47252608535 | Ten real transfers passed; focus click hit HTML overlay. Corrected test precondition; next full run must pass unchanged focus assertions. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | U | U | 7592a9e / 47249198425 | Artifact indexed and verified; Pages publication skipped due browser gate. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | 7592a9e | No verified retry policies yet |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | P | 5a6d16f / 47252608535; 0cc6ee7 / 47253858461 | Main lock npm ci and independent repeated benchmark passed; full repeated main qualification pending. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 9bf9a56 / 47251297194; 7e7efa7 / 47252754759 | All three native builds used rustc/cargo 1.100.1; compiler is still floating stable in workflows; explicit pin and SDK qualification needed. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 47251297194; 47252754759 | All platform artifacts exist. New independent audit downloads same immutable run artifacts, compares Cargo locks and retains small evidence; adoption pending. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47252608535; 47253858461; 47251297194 | Independent prior runs finished before integration, no cancellation initiated; audit uses separate job group. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47251297194; 47252754759 | Linux artifact indexed, Windows/macOS prior archive evidence retained; new cross-run archive audit checks required formats and hashes; published release verification still needed. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 0/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | U | U | 7592a9e / 47249198425 | Production publication skipped; prior known-good site unchanged by workflow. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | U | U | 7592a9e / 47249198425 | Production publication skipped; prior Pages build unchanged by workflow. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 7592a9e | No SW/application change; offline test required |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 7592a9e | Retention configured; behavior qualification pending |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 7592a9e | Trusted host key/host administration not available |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 5a6d16f / 0cc6ee7; current integration | Only workflows, browser test harness and docs changed; no application source or assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Checkpoint branch heads independently re-read and unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |

**Previous 38.25%; current 40.75%; +2.50 percentage points.** 26 verified, 23 unverified, 9 pending, 3 blocked. Next: verify real focus gestures and actual deployments, compare native Cargo lock artifacts, then integrate a locked native compiler/dependency set and test installation/launch. No full qualification claimed.


## Round 7 evidence and implementation
Native artifact audit run 47256499622/job 144784990054 passed. All three downloaded original archive digests matched and all three embedded tar SHA256 checks passed; MSI, NSIS EXE, DMG, DEB, RPM, AppImage expected paths verified. Evidence artifact 15803829845 independently retrieved (78158 bytes; outer SHA256 9d537bd42584066f05a55be10513155567d223bb2c45773f32029a29a02b006e; ZIP CRC clean). The three Cargo.lock entries each contain 103192 bytes and SHA256 fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725. Native installation, public release and signing remain unverified.

Main 0752472465e8b177d1588ef211c4d63a76d83778 production run 47256499738: shared qualification, controls, relay and both builds passed. 931 unit tests, four infrastructure contracts, zero npm audit vulnerabilities; tabletop 144784990620 remains active. No production publication confirmed. Partial timings queue 2–3s, unit 14s, infra 2s, controls 68s, relay 26s, web build 22s each, upload 3s each. 310 runner-seconds across five completed jobs; not a total and no new speed claim.

Candidate branch cicd-native-lock-qualification contains native workflow compiler pin 1.100.1 (same version actually used on every prior platform), immutable audited Cargo.lock adoption via a branch-scoped write job, read-only native build jobs checking tracked lock and cargo metadata --locked, actual Tauri build with --locked, and post-build lock diff gate. Release workflow candidate uses the same pin and locked build arguments but no public release is triggered. APT bounded acquisition retry added; no recovery claim until fault verified. Adoption job checks all three evidence checksums, equality, clean checkout, exact branch and head, only lockfile staged and committed; no force push. Reusable native matrix checks out exact lock commit. This is isolated to avoid cancelling main run. No source, appearance, behavior, secrets, data, release or checkpoint writes. No new paid services. Acceptance scope and all 61 criteria unchanged.

## Weighted acceptance ledger — round 7
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 6 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | P | 0752472 / 47256499738 | Corrected focus test running; no production result yet. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 7e7efa7 / 47252754759; 5a6d16f / 47252608535 | Windows failure fixed; focus target correction implemented, not yet verified; full gate must pass. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 3/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | P | P | 5a6d16f / 47252608535 | Controls and ten table transfers passed; focus failure diagnosed; new qualification pending. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 0752472 / 47256499738 | Partial latest timing: queue 2–3s, unit 14s, infra 2s, controls 68s, relay 26s, web builds 22s each, archive upload 3s each, 310 runner-seconds across five completed jobs. Table and publication pending; do not compare partial consumption as total. |

### Independent Platform Qualification (10%) — 1/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 7592a9e / 47249198425 | Shared gate correctly blocked both publications after table failure; independent publication still unverified. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | P | 7e7efa7 / 47252754759 | Windows x64 MSI and NSIS EXE built, archive verified independently. Installation, launch and compatibility remain pending. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | U | U | 9bf9a56 / 47251297194 | macOS arm64 DMG built and archive retrieved/verified; install/launch compatibility remains unverified. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | U | U | 9bf9a56 / 47251297194 | Linux job passed; DEB, RPM, AppImage plus fourth bundle generated. Artifact 15803977288 indexed. Installation/launch compatibility not verified. |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | P | 0752472 / 47256499738 | Full tabletop qualification still running. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | U | U | 7592a9e / 47249198425 | Artifact indexed and verified; Pages publication skipped due browser gate. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | P | 0752472 / 47256499738 | Second shared main npm ci qualification passed 931 unit tests, 4 contracts, type check, audit zero. Full repeated main qualification still pending tabletop. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 0752472 / 47256499622; candidate native-lock branch | Exact Rust 1.100.1 pinned in candidate native qualification and release workflow; locked builds of each platform still required; SDK pinning/qualification open. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 0752472 / 47256499622 / 15803829845 | All three Cargo locks identical SHA256 fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725; independently downloaded evidence archive verified. Adoption workflow commits only these exact bytes to isolated branch; locked builds and final integration pending. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 0752472 / 47256499738 | Isolated native-lock branch and native-only qualification avoids interrupting current main production run. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 0752472 / 47256499622 / 15803829845 | Read-only audit passed actual Windows/macOS/Linux archive SHA256 and expected installer format checks; original outer artifact hashes matched. Public release verification still required. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 0/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | U | U | 7592a9e / 47249198425 | Production publication skipped; prior known-good site unchanged by workflow. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | U | U | 7592a9e / 47249198425 | Production publication skipped; prior Pages build unchanged by workflow. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 7592a9e | No SW/application change; offline test required |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 7592a9e | Retention configured; behavior qualification pending |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 7592a9e | Trusted host key/host administration not available |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 0752472; candidate native-lock branch | Only workflow configuration and register changes in this candidate; exact dependency lock adoption is separately hash gated; no application source change. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Checkpoint branch heads independently re-read and unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |


**Previous 40.75%; current 40.75%; +0.00 percentage points.** 26 verified, 23 unverified, 9 pending, 3 blocked. Next: verify native lock adoption and all locked builds; inspect full tabletop result and deployments, then integrate only qualified changes. No credit for implemented but unverified candidate changes.

## Round 7 supplemental verification
- Candidate workflow implementation: 2ac2c16429141f0a6bad00eb65cd704dd2b0f59a. Native lock adoption run [47258052984](https://github.com/marcusdhaynes/Seneternal/actions/runs/47258052984), recovery job 144790281023 completed successfully. All three downloaded lock SHA256 checks and comparisons passed; exact audited lock committed at 0b3204a266d46c9d7a45639919a963d3c0554afd, only apps/web/src-tauri/Cargo.lock changed. GitHub blob 9d827a5196b947bb30237b3b7102b92196aa8968, 103192 bytes. Native matrix qualifies that immutable revision, with Windows 144790367471, macOS 144790367515, Linux 144790367543. All locked builds and main integration remain unverified at this snapshot; no extra criterion credit. Remove the one-time adoption workflow before main integration. The prior production run 47256499738 still has its tabletop job active and no new publication confirmed. Original checkpoint refs reread unchanged. Candidate diff comprises three workflows, dependency lock and register only.


## Round 8 evidence and implementation
Production main 0752472465e8b177d1588ef211c4d63a76d83778 run 47256499738 concluded SUCCESS. Table job 144784990620: 10/10 actual hand transfers and all three real focus gestures passed. Self target moved within same cell from covered world y761 to y740.32; all three actual targets CANVAS, no application change. Both production targets published and verified: DreamHost job 144791312997 fetched exact artifact 15804175757 (outer digest 687fe5a9a4b401dc73e8354f38929d0724ea715de05bb210b1afaa0edd3ae4e7); Pages job 144791314475 fetched exact artifact 15805095658 (outer digest bbcde271c7f183e4e80cf8e815e6d10d9acb6c59ac688c58070e4dd39538f3cf) and indexed Pages artifact 15804333137. Both public verification scripts matched HTML entry references, actual JS/CSS and SW bytes to their qualified target artifact. DreamHost verification 03:20:03.938Z and Pages 03:20:48.705Z on Dec 4 UTC. Existing SSH host verification remains disabled, so SEC-01c blocked; no security credit. No cache/offline or old-tab behavior inferred from SW checksum. Latest full gate passes, but repeated full qualification still required.

Performance: job queues 2–4s; unit 14s, infra 2s, controls 68s, tabletop 794s, relay 26s, web builds 22s each, archive packaging below 1s reported resolution, archive uploads 3s each, rsync 2s, Pages deploy 32s. Runner seconds 31+874+47+50+49+133+9+52=1245. Commit timestamp 03:04:52Z; last public verification 03:20:48.705Z, approximately 956s; run created 03:05:15Z, finished 03:20:51Z (936s). Previous failed tabletop 921s vs passing 794s (13.79% less), but not equivalent successful baselines. Historical successful runner baseline 1909s vs 1245s (34.78% less), not a controlled like-for-like comparison; previous same-runner cold/warm benchmark retained. No new controlled acceleration claim.

Locked native run 47258052984: Windows 144790367471 and Linux 144790367543 completed successfully at exact adoption revision 0b3204a266d46c9d7a45639919a963d3c0554afd, Rust 1.100.1, locked metadata/build and lock diff passed; artifacts 15804863429 (77846d6b747c121c703636628fd5b7499d524959cc4c83214af8cc04971647d3) and 15804093662 (e230bdc5124b09b07b562686cf44a7eccc26940f50292324f8715eed17a7f26b). macOS job 144790367515 still active. New independent read-only installer smoke workflow reuses exact native package artifacts, validates archive SHA256 and audited Cargo lock, extracts only intended installer files, installs Windows MSI and NSIS, checks real process/window survival, installs Linux DEB and runs actual AppImage under Xvfb with extraction mode, queries RPM metadata (not RPM installation), mounts macOS DMG and copies bundle, checks visible CoreGraphics window and survival. No rebuild/publication, no secrets, no force events; actual runner qualification pending. Isolated branch remains off main; one-time adoption workflow must be removed before integration. Checkpoint refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d unchanged. No application source, behavior, appearance, data, application security, public release or checkpoint modified. No new paid services. Standard runner jobs consume existing Actions allocation.

## Weighted acceptance ledger — round 8
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 7 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | 0752472 / 47256499738; 7e7efa7 / 47252754759 | Previously identified deterministic Windows archive and tabletop harness failures resolved; full production gate and both publications passed. Reopen if new deterministic defect appears. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | P | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 0752472 / 47256499738 | Successful run complete: 2–4s queue, 14s unit, 2s infra, 794s table, 68s controls, 26s relay, 22s each web build, packaging rounded below 1s, uploads 3s each, DreamHost 2s transfer and Pages 32s deployment, 956s commit-to-last live verification, 1245 runner-seconds. Comparable full baseline and precise packaging still required. |

### Independent Platform Qualification (10%) — 1/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 0752472 / 47256499738; 47252608535 | Both independent publications succeeded and previous shared gate blocked both; isolated single-target failure drill still required. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | P | 0b3204a / 47258052984 / 144790367471 | Pinned Rust and locked Windows MSI/EXE build passed, artifact 15804863429; independent actual MSI and NSIS installation/window qualification implemented, pending. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | U | P | 0b3204a / 47258052984 / 144790367515 | Locked macOS build still running; independent DMG mounting, copy and visible native window qualification implemented, pending. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | U | P | 0b3204a / 47258052984 / 144790367543 | Pinned Rust and locked Linux build passed, artifact 15804093662; DEB installation and AppImage extract-and-run/window qualification plus RPM metadata inspection implemented. RPM install, wider compatibility pending. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | U | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | P | 0752472 / 47256499738; 47252608535 | Repeated shared npm ci/unit/type/audit checks passed; one complete production qualification passed. Retain pending until repeated full gate passes. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 0b3204a / 47258052984 | Pinned Rust 1.100.1 and locked Windows/Linux packages passed; macOS running; SDK and main integration still pending. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 0b3204a / 47258052984; 47256499622 | Three identical lockfiles audited and committed; Windows/Linux locked builds and lock diff gates passed, macOS still active; integrate after validation. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 0752472 / 47256499738; 0b3204a / 47258052984 | Production completed before current branch update; new install job uses independent group, existing native build not cancelled or rebuilt. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 0b3204a / 47258052984; 47256499622 | New Windows/Linux packages indexed; prior all-platform archive integrity verified. Actual public release and install qualification remain. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | U | V | 0752472 / 47256499738 / 144791312997 | DreamHost artifact 15804175757 matched outer digest, exact revision unpack, stale guard, real rsync and public entry references, JS/CSS/SW checksums passed at https://seneternal.com/. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | U | V | 0752472 / 47256499738 / 144791314475 | Pages artifact 15805095658 matched digest, exact revision unpack, indexed Pages artifact 15804333137, stale guards, deploy and public entry references, JS/CSS/SW checksums passed at https://marcusdhaynes.github.io/Seneternal/. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 0752472 / 47256499738 | Public SW bytes match qualified build; offline/cache behavior not yet qualified. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 0752472 / 47256499738 | Both public assets match build; old tabs/data retention not yet exercised. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 0752472..1c25051; current install candidate | Only workflows, CI-only test scripts, audited native lock and register; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |



**Previous 40.75%; current 57.25%; +16.50 percentage points.** 33 verified, 18 unverified, 7 pending, 3 blocked. Next: complete macOS locked build and actual installer smoke matrix, integrate verified native changes without the one-time adoption workflow; then repeat production qualification and exercise cache, concurrency and rollback. No acceptance criteria removed.

## Round 8 supplemental workflow references
Installer test implementation 8c1dd14dc250625cd17afd8c4034ca5d577d55ef; new [run 47259687950](https://github.com/marcusdhaynes/Seneternal/actions/runs/47259687950), jobs install (ubuntu-22.04) 144795780024 (in_progress); install (macos-latest) 144795780272 (in_progress); install (windows-latest) 144795780437 (in_progress). Locked macOS package job 144790367515 last status in_progress. No additional credit until actual installer and remaining locked build evidence are fully inspected. Docs-only update, no production publication or cancellation.


## Round 9 evidence and implementation
Locked native run 47258052984 completed SUCCESS all 3 platforms plus adoption. macOS job 144790367515 Rust 1.100.1, locked metadata/build, no git lock diff, DMG/App built and uploaded artifact 15804349661 outer a8e6a9603e8165011d998c15e69ce33d49db1db9e9e810c777ae8f525c81ffe8. Installer workflow 47259687950: macOS 144795780272 and Linux 144795780024 succeeded; Windows 144795780437 failed before installation due lock raw SHA mismatch. macOS actual DMG mounted, copied and native window 1024x674 persisted; evidence 15806140915. Linux DEB 0.1.0 installed, DEB and AppImage native windows remained alive; evidence 15804664767. Ubuntu virtual runner emitted desktop portal/PipeWire warnings; no claim for those features or RPM installation. AppImage extraction mode, not FUSE. macOS native platform criterion credited at verified runner architecture, not signing/public release. FAIL-02b reopened due new deterministic Windows audit failure, not hidden.

Downloaded Windows artifact 15804863429 to local analysis filesystem: 49770905 bytes, ZIP CRC clean, SHA256 77846d6b747c121c703636628fd5b7499d524959cc4c83214af8cc04971647d3; inner tar digest c923c85fc9337f30835c8b0e415fad391ae102bbf007aa073b44e3ef76dad19c matches its manifest. Windows archived Cargo.lock 107451 bytes and 4259 CRLF line endings, raw SHA256 8c472fd4e998013d870afa2ad1d838d71e292200669db97b23f2d761d9bbf3a0; independently normalized LF bytes 103192, SHA256 fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725, exact audited canonical content. No dependency version change. New narrow .gitattributes enforces LF on only Cargo.lock; native build checks unfiltered Git blob before and after actual build. Historical artifact exception only Windows+exact run+exact revision+exact raw SHA, then full canonical SHA required; arbitrary mismatches and stray CR rejected, four new contract tests. New Windows-only push retry reuses same archive, verifies canonical checkout, records raw/canonical evidence; full manual matrix still selectable. No rerun of passed Linux/macOS jobs or rebuild. Pending verification before main integration; remove one-time lock adoption workflow when integrating. Main remains 0752472465e8b177d1588ef211c4d63a76d83778, successful production run 47256499738 both public asset checks passed. No new production run or speed claim. Original checkpoints unchanged by writes; independently reread separately. No app source, data, appearance, security behavior, public release or paid service modified.

## Weighted acceptance ledger — round 9
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 8 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | V | P | 8c1dd14 / 47259687950 / 144795780437 | Reopened: Windows installer audit rejected CRLF checkout of exact Cargo lock. Actual downloaded bytes independently verified: 4259 CRLF, raw SHA 8c472fd4e998013d870afa2ad1d838d71e292200669db97b23f2d761d9bbf3a0, canonical SHA fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725. Narrow eol=lf, raw blob gates and historical raw+canonical verification implemented; Windows rerun required. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 0752472 / 47256499738 | Successful production baseline remains 956s commit-to-publication, 1245 runner-seconds; no new comparable web run this round. Native Windows package reuse avoids rebuild but no measured acceleration claim. |

### Independent Platform Qualification (10%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 0752472 / 47256499738; 47252608535 | Both independent publications succeeded and previous shared gate blocked both; isolated single-target failure drill still required. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | P | 0b3204a / 47258052984; 47259687950 / 144795780437 | Locked native package built; exact archive verified independently. Install job stopped before install on CRLF mismatch. Corrected checker targets only failed Windows job. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | P | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | P | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780024 | Actual Ubuntu 22.04 DEB installed, native window and survival passed; actual AppImage extraction-run passed window and survival; RPM metadata only, native RPM install and broader compatibility remain. Evidence 15804664767; desktop portal warnings under virtual display recorded, no microphone/file chooser claim. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | P | 0752472 / 47256499738; 47252608535 | Repeated shared npm ci/unit/type/audit checks passed; one complete production qualification passed. Retain pending until repeated full gate passes. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 0b3204a / 47258052984 | All three native packages built with pinned Rust 1.100.1, locked metadata and git diff gates. SDK pinning and main integration pending; future byte-level checkout/build guard added. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 0b3204a / 47258052984; 47259687950 | Three locked builds passed; Windows archived lock CRLF only, canonical exact independently verified. Enforced LF checkout and raw Git blob gate implemented. Main adoption and repeat raw verification pending. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47258052984; 47259687950 | Both original runs completed before candidate correction. Retry only Windows installer from existing package; no unnecessary rebuild or live publication. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47258052984; 47259687950 | All three new artifacts indexed; macOS and Linux install artifacts verified; independently downloaded Windows ZIP CRC and outer digest, inner tar digest and raw/canonical lock checked. Public release remains pending. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | 0752472 / 47256499738 / 144791312997 | DreamHost artifact 15804175757 matched outer digest, exact revision unpack, stale guard, real rsync and public entry references, JS/CSS/SW checksums passed at https://seneternal.com/. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact 15805095658 matched digest, exact revision unpack, indexed Pages artifact 15804333137, stale guards, deploy and public entry references, JS/CSS/SW checksums passed at https://marcusdhaynes.github.io/Seneternal/. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | U | 0752472 / 47256499738 | Public SW bytes match qualified build; offline/cache behavior not yet qualified. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | U | 0752472 / 47256499738 | Both public assets match build; old tabs/data retention not yet exercised. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 961f807 | Explicit scoping prepared; actual deploy and release roles pending |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 61c6f9c..candidate | Only .gitattributes scoped to Cargo.lock, CI workflows/test scripts and register; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |




**Previous 57.25%; current 55.50%; -1.75 percentage points.** 33 verified, 18 unverified, 7 pending, 3 blocked. Next: verify Windows correction and real installation; integrate native lock/compiler with no adoption bootstrap; qualify RPM on appropriate runner, repeated production, cache, rollback and concurrency. New deterministic failure reopened; no acceptance reductions.

## Round 9 supplemental verification references
Implementation commit 129a0eb3c30826a81770fc7a324a4dd124c8e755; [Windows-only installer retry 47260492984](https://github.com/marcusdhaynes/Seneternal/actions/runs/47260492984), install (windows-latest) 144798447974 (in_progress). Both checkpoint branch SHAs independently reread and unchanged. No new criterion credit for pending Windows retry. Docs-only update excludes workflow triggers.


## Round 10 evidence and implementation
Windows retry 47260492984/job 144798447974 completed SUCCESS. Four native lock contract tests passed. Historic archived raw SHA 8c472fd4e998013d870afa2ad1d838d71e292200669db97b23f2d761d9bbf3a0 and canonical SHA fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725 verified; current Windows checkout raw SHA equals canonical exactly, converted=false. MSI actual install, visible window and survival passed (PID 4916), uninstall succeeded; NSIS actual install and visible window/survival passed (PID 2448). Retained artifact 15805394489 SHA256 2d12aef417354976828dc90e7b6fa673789c3a7847bb5f40fdbb455ca786c635, 23671 bytes. FAIL-02b restored and PLATFORM-02w verified at tested x64 runner scope. No broader OS compatibility/signing/public release claims.

Integration candidate based on qualified branch: remove one-time write-enabled native lock adoption workflow, preserve exact Cargo.lock and narrow LF gitattributes, pin compiler and native release arguments, require raw Git blob match in native release and qualification, trigger read-only native matrix on main native changes only, add four native lock regression tests to shared production qualification. Previous production and installer workflows completed before integration. No release publication triggered. Repeat native build checks and complete main qualification required before toolchain credits; SDK/signing remain open.

Independent read-only web cache qualification: download and verify exact previously published artifacts from 47256499738 and earlier artifacts from 47249198425 for both target bases. Serve unchanged actual artifact files on isolated loopback and use real Chromium service worker with synthetic guest preference and obsolete/unrelated cache seed. Test cache cleanup, exact JS/CSS hashes, HTML error page not cached as JS, old open tab and prior entry retained during staged artifact switch, offline application reload and no missing module HTML fallback. No app source modification, no real user data or production host writes. Staging retains prior hashed assets; explicitly report identical entry/worker hashes if present, and do not claim production old-tab retention or real distinct update from identical assets. Results pending. Both original checkpoint refs independently reread unchanged. Existing production baseline remains 956s commit-to-last publication and 1245 runner-seconds, no new comparable performance result. No additional paid service; standard runner resources used.

## Weighted acceptance ledger — round 10
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 9 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | 129a0eb / 47260492984 / 144798447974 | Corrected Windows lock checker passed all 4 regression tests, raw historic and canonical SHA checks, current checkout raw exact, real MSI and NSIS installations and windows passed. Previously identified failures resolved; reopen if further deterministic defects. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | 0752472 / 47256499738 | Previous successful 956s commit-to-publication and 1245 runner-seconds retained; new full production comparison pending. No new speed claim. |

### Independent Platform Qualification (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 0752472 / 47256499738; 47252608535 | Both independent publications succeeded and previous shared gate blocked both; isolated single-target failure drill still required. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | P | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | P | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780024 | Actual Ubuntu 22.04 DEB installed, native window and survival passed; actual AppImage extraction-run passed window and survival; RPM metadata only, native RPM install and broader compatibility remain. Evidence 15804664767; desktop portal warnings under virtual display recorded, no microphone/file chooser claim. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | 7592a9e | Repeat tests and timing review required |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | P | 0752472 / 47256499738 | Repeated full main qualification to be triggered by integration; original full run and locked npm checks passed. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 0b3204a / 47258052984; 129a0eb / 47260492984 | All three pinned Rust 1.100.1 locked builds passed; canonical Windows checkout verified. Integrated native workflows prepared with main-triggered native qualification; SDK and repeat raw build qualification pending. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | P | 0b3204a / 47258052984; 129a0eb / 47260492984 | All three dependency sets matched; Windows canonical checkout now raw SHA exact, all integrity regressions passed. Integration prepared; repeat native raw blob pre/post build check pending. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47260492984; 47256499738 | Native installer retry and previous production run completed before integration. Cache and native matrix independent groups; one-time write bootstrap removed. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47258052984; 47260492984 / 15805394489 | Actual Windows, macOS and Linux installer artifacts integrity and available native execution checks passed; RPM install and public release remain outstanding. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | 0752472 / 47256499738 / 144791312997 | DreamHost artifact 15804175757 matched outer digest, exact revision unpack, stale guard, real rsync and public entry references, JS/CSS/SW checksums passed at https://seneternal.com/. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact 15805095658 matched digest, exact revision unpack, indexed Pages artifact 15804333137, stale guards, deploy and public entry references, JS/CSS/SW checksums passed at https://marcusdhaynes.github.io/Seneternal/. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | U | P | 0752472 / 47256499738; current integration | New independent Chromium cache test downloads two actual target artifacts, exercises service worker activation cleanup, exact JS/CSS cache, offline rendering, missing JS rejection. No application change. Result pending. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | U | P | 0752472 / 47256499738; 7592a9e / 47249198425; current integration | New staged artifact switch verifies existing open tab, retained exact prior entry and synthetic guest preference; if identical entry or worker bytes, explicitly records limitation. Production host retention and distinct old chunk/update evidence still required. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 129a0eb / 47260492984; current integration | One-time write-enabled adoption workflow removed before main integration; new independent cache workflow read-only. Release publication permissions and signing gate still need qualification. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 0752472..current integration | Diff restricted to .gitattributes, Cargo.lock, CI workflows/test scripts and docs. No application code/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |





**Previous 55.50%; current 61.25%; +5.75 percentage points.** 35 verified, 16 unverified, 7 pending, 3 blocked. Next: inspect repeat main production, native raw lock and cache qualification results; qualify RPM installation and actual distinct old asset retention, concurrency and rollback. No acceptance criteria reduced.


## Round 11 evidence and implementation
Main c842b585335bf3315c90a40781370f77d70a85c9: full repeat production workflow 47261464451 SUCCESS all eight jobs. Shared 144801675767 passed 931 units, 8 infrastructure contracts, types and npm audit zero. Table 144801675944 passed all 10 actual transfers and all 3 real focus gestures again. DreamHost 144807321990 verified intended unpack and live JS/CSS/SW at 03:59:32.872Z; Pages 144807327791 verified same at 03:59:43.818Z. Artifacts 15807790537 (88bde795fa1c9cf05bbf47f1f4ef8479c8df95ec6b2f6991ae7aa76165b18934), 15806601740 (9995a7d26111ba18e8409c99cc41d5682bdd8251ee428d02475042022d2a8c9a), indexed Pages 15807637192. Both live targets now verified at c842b58, no new publication triggered this round.

Integrated native matrix 47261464478 SUCCESS Windows 144801675339, macOS 144801674941, Linux 144801675314. All actual locked packages built under Rust 1.100.1; raw unfiltered Cargo.lock Git blob pre/post gates passed on every OS; artifacts 15806279978 Windows, 15807166255 macOS, 15807752204 Linux. TOOL-02b and TOOL-02c verified; SDK qualification still not complete.

Cache workflow 47261464420: Pages 144801674650 passed actual activation cleanup/unrelated cache preservation, cached JS/CSS exact SHA, invalid HTML module rejection, staged open tab/guest preference, and actual offline rendering. Evidence artifact 15807346767. Earlier/current entry and worker bytes identical, so distinct old chunk and SW update behavior not established. DreamHost 144801675029 passed activation and cache hashes then timed out waiting for module error (10s in busy rendering tab). Evidence 15806901687. Reopen FAIL-02b conservatively; underlying production service worker defect not demonstrated. Corrected candidate uses separate lightweight same-origin SW-controlled page, online/offline unique URLs, real response/fromServiceWorker and request-failure assertions, 30s bounded event timer; actual app render, cached checksums, open tab and synthetic preference assertions retained. Only failed target triggered on recovery branch; prior/current artifact reference updated to latest published revision. Pages previous pass remains evidence, full changed harness repeat still required. No app source modifications.

New isolated RPM qualification reuses integrated Linux artifact 15807752204; verifies tar and canonical Cargo.lock before extracting exact RPM. Fedora 43 container resolves normal DNF package dependencies, records actual pulled image digest, installs RPM and launches as unprivileged user under Xvfb and D-Bus, verifies visible native window and survival. No sandbox disabling, no rebuild or publishing; verification pending. Uses hosted runner and public container image, no new paid service. Candidate branch cicd-cache-recovery isolates changes; main stays at successfully published revision. Both checkpoint refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d independently reread unchanged. No application source, behavior, interface, data, application security, native release or checkpoints altered.

Performance same production scope repeated: 1169 runner-seconds (30+110+32+44+855+48+21+29) vs 1245, 6.10% lower. Commit 03:44:39Z to last live check 03:59:43.818Z ~905s vs 956s, 5.33% lower. Queue 2–5s; unit 15s; infra 2s; controls 65s; tabletop 794s unchanged; relay 27s; build 20/21s; package 0/1s rounded; upload 2s each; rsync 3s; Pages deploy 7s. Repeat observed difference, not causal optimization; previous cold/warm controlled install/build evidence retained. Native/cache runner consumption separate from production pipeline.

## Weighted acceptance ledger — round 11
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 10 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | V | P | c842b58 / 47261464420 / 144801675029 | Reopened: DreamHost cache qualification timed out waiting for missing-module error in active rendering tab. Actual Pages equivalent passed. Candidate isolates same-origin controlled probe, distinct phase URLs, captures SW response and offline failure, extends bounded timer. Root cause hypothesis renderer contention; retry required. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | U | c842b58 / 47261464451; 0752472 / 47256499738 | Repeat successful main baseline: queue 2–5s, unit 15s, infra 2s, controls 65s, tabletop 794s, relay 27s, builds 20/21s, package 0/1s at API resolution, uploads 2s each, deploy 3/7s; commit to last public check 905s, 1169 runner seconds. Compared to 956s and 1245s, observed 5.33% and 6.10% reductions. Precise packaging and controlled optimization comparison remain. |

### Independent Platform Qualification (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 0752472 / 47256499738; 47252608535 | Both independent publications succeeded and previous shared gate blocked both; isolated single-target failure drill still required. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | P | c842b58 / 47261464478; 47259687950 / 144795780024 | DEB and AppImage prior actual execution passed; integrated Linux rebuild passed. New independent Fedora 43 container uses actual latest RPM, normal DNF dependencies and unprivileged native launch/window survival. Actual result pending; FUSE and broader distro coverage not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | c842b58 / 47261464451 | Second full real browser qualification passed 10/10 transfers and all focus assertions. All fragile waits audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | P | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | P | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | c842b58 / 47261464420,47261464451,47261464478 | All preceding jobs completed before independent recovery branch. No main changes or production restart; only failed cache target and new RPM install qualification. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | c842b58 / 47261464478 | All integrated native archives uploaded and indexed, exact Cargo lock checked. New independent RPM installation pending; public release not verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451 / 144807321990 | Repeated DreamHost publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:32.872Z; artifact 15807790537. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451 / 144807327791 | Repeated Pages publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:43.818Z; artifact 15806601740, Pages artifact 15807637192. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | P | P | c842b58 / 47261464420 / 144801674650,144801675029 | Pages actual SW cleanup, JS/CSS hash, invalid script rejection and offline render passed. DreamHost cleanup/cache hashes passed, module error timeout; retry on isolated controlled page with response diagnostics. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | c842b58 / 47261464420 / 144801674650 | Pages staged old tab and synthetic preference preserved, but both artifact entry paths and SW hashes identical. Distinct old chunks, actual production retention and DreamHost pass remain unverified. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 129a0eb / 47260492984; current integration | One-time write-enabled adoption workflow removed before main integration; new independent cache workflow read-only. Release publication permissions and signing gate still need qualification. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | c842b58..current recovery candidate | Only CI test scripts, workflows and register changed; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | U | 7592a9e | Full atomicity/rollback drill pending |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |






**Previous 61.25%; current 59.50%; -1.75 percentage points.** 36 verified, 16 unverified, 6 pending, 3 blocked. Next: inspect isolated DreamHost retry and Fedora RPM results, integrate qualified recovery changes; use genuinely distinct update artifacts and stage concurrency/rollback, instrument precise packaging and optimize tabletop with preserved assertions. No acceptance criteria reduced.

## Round 11 supplemental workflow references
Recovery implementation 8db1c9b4b98d02d56c3763d2a021d456e801d98d. [Run 47268120854](https://github.com/marcusdhaynes/Seneternal/actions/runs/47268120854): cache (dreamhost) 144823732857 (in_progress). [Run 47268120954](https://github.com/marcusdhaynes/Seneternal/actions/runs/47268120954): rpm 144823733193 (in_progress). No new credit for pending qualification. Docs-only update on independent branch does not trigger production or repeat either qualification.


## Round 12 evidence and implementation
Fedora RPM workflow 47268120954/job 144823733193 SUCCESS. Actual integrated native Linux artifact 15807752204 archive and canonical lock verified; RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467; Fedora 43 image fedora@sha256:f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5; DNF installed actual package, unprivileged native process presented visible Seneternal window and survived five seconds. Evidence artifact 15809592920 SHA256 6b463cfc7537eecbfca87894f31d7947301c3e402328d5ea63a80cda0bfc0462. Container emitted FUSE/document portal, GTK portal and DRI3 warnings; no broader desktop feature or FUSE claim. With prior DEB and AppImage extraction-run passes, Linux installer criterion verified within tested package/distribution scope; signing, public releases, wider compatibility remain open. All six package formats now have actual execution evidence.

DreamHost retry 47268120854/job 144823732857 FAILED new offline transport assertion after four passed checks: activation/cleanup, exact cache SHA, actual online HTML module rejection, staged old open tab and synthetic preference. Independently downloaded evidence 15808944230 ZIP CRC clean, SHA256 4a177173ee8fd8780481e34bbd83cbc8d7d8a03931a2669395e9428893c3d797; results.json records both online and offline HTTP 200 text/html from actual service worker, no requestfailed. Thus previous module timer resolved, but browser offline emulation did not actually cut worker network. Candidate sets origin network unavailable, destroys all new request sockets and existing keep-alive connections before context.setOffline(true), retains original offline rendering and cache assertions, waits bounded for actual failed-request event and explicitly rejects an offline HTTP 200 response. Repeat both targets because shared harness changed. No app source change, no production defect claimed. Prior/current artifact JS/CSS/SW hashes identical for each target. Independently downloaded Pages evidence 15807346767 confirms entry index-DGYpkBbV.js and CSS index-BrA9dnPQ.css. Independently downloaded checkpoint artifact 15791917418 ZIP 22693733 bytes, CRC clean, SHA256 e7a8558666d827a6fae4fe9cd16af97bacc3b1715b91458368b595137614bc51, inner artifact.tar 32727040 bytes SHA256 0dcc8c0024277ff1367c123b4f477e91f98a0024f67a313680668b4dc64164a4; same entry filenames and SW SHA f1b944c3610f94e899ab16850128a3a85183a05e6c876835eb817765e1d2a2e2. Do not award distinct old update credit.

New staging rollback workflow uses exact checkpoint artifact and current Pages revision artifact; verifies source digests, performs real pack/unpack round trip with new monotonic millisecond timing, stages each actual artifact into isolated temp directory, verifies entire per-file content tree, rejects corrupt candidate and incomplete staging without promoting, uses atomic local symlink rename for verified promotion and rollback, rechecks both original artifact trees. No production host modifications, no claims about actual host atomicity or distinct revisions if identical tree. Candidate includes precise archive timing for future production pack/unpack integration. No additional paid service, standard hosted runners. No new controlled speed gain claimed. Last verified publication remains main c842b585335bf3315c90a40781370f77d70a85c9 on both targets, successful 47261464451. Both checkpoint refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d independently reread unchanged. No app source, behavior, interface, application security, data, credentials, public releases or checkpoints changed.

## Weighted acceptance ledger — round 12
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 11 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 8db1c9b / 47268120854 / 144823732857 | DreamHost original timeout resolved; new offline network assertion failed. Independently downloaded results.json shows both online and offline probe HTTP 200 text/html from service worker, no failed request. Browser offline emulation did not block worker-origin fetch. Candidate cuts actual origin transport and keep-alives plus bounded failed-request event observation; repeat both targets required. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | U | P | c842b58 / 47261464451; round 12 candidate | Previous successful comparable runs 1245 vs 1169 runner-s, 956 vs 905s publication. Added monotonic millisecond pack/unpack timing and real archive round-trip in isolated staging drill. No new performance claim until execution; controlled optimization comparison still required. |

### Independent Platform Qualification (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | U | 0752472 / 47256499738; 47252608535 | Both independent publications succeeded and previous shared gate blocked both; isolated single-target failure drill still required. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | P | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | c842b58 / 47261464451 | Second full real browser qualification passed 10/10 transfers and all focus assertions. All fragile waits audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | U | 7592a9e | Guard present, overlap drill pending |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47268120854; 47268120954 | Both preceding independent qualification runs completed. New cache repeat and isolated rollback drill only; no production restart or repeat native build. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954 / 15809592920 | All six native formats have real package execution evidence at tested platform scope; AppImage extraction mode only. Public release accessibility/format still unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451 / 144807321990 | Repeated DreamHost publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:32.872Z; artifact 15807790537. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451 / 144807327791 | Repeated Pages publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:43.818Z; artifact 15806601740, Pages artifact 15807637192. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | P | P | 8db1c9b / 47268120854 / 144823732857; 47261464420 / 144801674650 | DreamHost passed activation, exact cache hashes, actual online HTML rejection and staged open-tab test; offline render/cache checks reached, but worker origin returned HTTP 200 despite emulation. Candidate physically cuts local origin transport, asserts missing module failure and absence of successful response. Both targets pending. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 47268120854 / 15808944230; 47261464420 / 15807346767 | Both targets staged same-byte open tab and synthetic preference checks passed; actual old/current JS/CSS/SW hashes identical. Independently downloaded checkpoint Pages tar also has same entry filenames. Distinct update evidence and production-host old chunk retention still needed. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | 129a0eb / 47260492984; current integration | One-time write-enabled adoption workflow removed before main integration; new independent cache workflow read-only. Release publication permissions and signing gate still need qualification. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 45a1211..round 12 candidate | CI-only cache probe, artifact timing, staging rollback test, workflow and register changes; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | U | P | c842b58 / 47261464451; 543b188 / 47242501205; round 12 candidate | New isolated real artifact staging drill validates checkpoint archive SHA, hashes entire candidate tree, simulates interrupted staging and corruption, atomically promotes verified directory pointer and restores checkpoint bytes. No production mutation. Pending; actual DreamHost/Pages rollback/atomicity and host recovery still required. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |







**Previous 59.50%; current 61.50%; +2.00 percentage points.** 37 verified, 14 unverified, 7 pending, 3 blocked. Next: inspect transport-cut cache matrix and staged rollback timing, integrate successful infrastructure, demonstrate distinct update and actual concurrency/host recovery, reduce tabletop bottleneck. No acceptance criteria reduced.

## Round 12 supplemental workflow references
Implementation c48a03639efc402dad6103dddc869313d44d26be. [Run 47269970697](https://github.com/marcusdhaynes/Seneternal/actions/runs/47269970697): cache (dreamhost) 144829906201 (in_progress); cache (pages) 144829906453 (in_progress). [Run 47269970646](https://github.com/marcusdhaynes/Seneternal/actions/runs/47269970646): drill 144829906020 (in_progress). No new credit for pending results. Docs-only branch update does not trigger qualification or production.


## Round 13 evidence and implementation
Isolated staging rollback 47269970646/job 144829906020 SUCCESS. Actual checkpoint and current Pages archive verified, six assertions passed: checkpoint pointer installed, interrupted staging preserved prior complete tree, corrupt candidate rejected without altering live pointer, atomic local promotion, byte-identical rollback, original trees unchanged. Entire file-tree hashes identical; no distinct content update or production hosting atomicity claim. Evidence artifact 15810557089 SHA256 5edf432929f00c065ebb29258ff17546cb4fcf2de350ebd6e8571e6fcadd8912. Exact 32,727,040-byte archive instrumented pack 51.958ms, unpack 55.658 and 59.391ms. Actual cache artifact unpack DreamHost 85.865 and 86.818ms, Pages 55.246 and 55.138ms. These are real archive timings, not a controlled speed improvement. Prior successful production timings remain 1169 runner-s and 905s commit-to-publication; no new production run this round.

Cache matrix 47269970697: both DreamHost 144829906201 and Pages 144829906453 FAILED same locator.getAttribute 30s timeout at line 99 (current entry script). Both passed activation cleanup, unrelated cache preservation, exact cached JS/CSS and online HTML module rejection; never reached new physical offline transport cut. Diagnostic evidence 15810793766 DreamHost, 15810783693 Pages. Root cause of locator timeout not conclusively proven; renderer contention suspected. Candidate verifies exact navigation-response HTML SHA, directly reads actual document script and stylesheet references, rendered root and worker controller in a single snapshot; replaces rAF waits with bounded numeric polling, avoids redundant current reload, closes online probe and old tab only after their actual required assertions, opens lightweight offline probe, cuts actual origin sockets and verifies module failure before reloading actual app. Offline response must come from service worker, exact HTML and cached JS/CSS must match, root render and synthetic preference must survive. No application changes, original acceptance retained; both targets must pass. Prior equal artifact hashes still limit distinct update evidence.

New shared candidate revision guard for DreamHost and both Pages stale checks: strict bash failure, exact SHA syntax and equality, fails closed on API error or malformed response. Five regression tests cover exact, stale, API error despite matching stdout, empty/malformed current SHA and malformed expected SHA. New independent actual GitHub Actions dependency gate drill uses actual published artifact downloads, deliberately fails Pages revision verification and a shared qualification job, checks independent synthetic DreamHost publication succeeds and affected jobs are skipped; final verify asserts exact GitHub needs results. Overall negative-test run expected red due injected failures, not production failure; inspect actual failure reasons and verifier outcome. No production credentials, writes, deployments or public release. Real concurrent production overlap remains unverified. Candidate changes isolated on cicd-cache-recovery. Main remains c842b585335bf3315c90a40781370f77d70a85c9, both live targets last verified in successful 47261464451. Both checkpoint refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d reread unchanged. No application source/behavior/interface/security/data, credentials, releases or checkpoints modified. Standard hosted runner usage only; no new paid service.

## Weighted acceptance ledger — round 13
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 12 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | c48a036 / 47269970697 / 144829906201,144829906453 | Both corrected cache jobs passed activation, hashes and online invalid-module test; both failed same current-document script locator getAttribute timeout before offline cut. Candidate replaces timing-sensitive locator with direct rendered document snapshot and exact HTTP response HTML hash, reduces simultaneous active renderer tabs, retains actual offline origin cut. Retry required. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | U | 7592a9e | No safe change classifier or compiler cache verified |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | c48a036 / 47269970646 / 144829906020; 47269970697 | Real 32,727,040-byte Pages archive pack 51.958ms, unpack 55.658/59.391ms. Cache job unpack DreamHost 85.865/86.818ms, Pages 55.246/55.138ms. Previously measured 1245 vs 1169 runner-s and 956 vs 905s publication. Integration and comparable optimized production measurements still required. |

### Independent Platform Qualification (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | U | P | 0752472 / 47256499738; 47252608535; round 13 candidate | New isolated actual GitHub job dependency drill downloads real target artifacts; injects wrong Pages artifact revision and shared gate failure, validates DreamHost-only success and skipped affected publication jobs. No production deploy/secrets; intentional negative upstream jobs mean overall red expected. Verify job and actual failure reasons must pass before credit. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | c842b58 / 47261464451 | Second full real browser qualification passed 10/10 transfers and all focus assertions. All fragile waits audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | U | 7592a9e | Job groups defined; overlap verification pending |
| QUEUE-01b | Critical | Never interrupt active production publication | U | U | 7592a9e | Serialized configuration; overlap drill pending |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | U | P | round 13 candidate | Shared fail-closed revision guard used by candidate DreamHost and Pages checks; rejects stale, malformed refs and API failure. Five explicit fault contracts added, pending actual workflow results. Real overlap/stale ordering proof still required. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47269970697; 47269970646 | Both preceding cache jobs and rollback drill completed before independent correction. No main changes/production restart/native rebuild. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954 / 15809592920 | All six native formats have real package execution evidence at tested platform scope; AppImage extraction mode only. Public release accessibility/format still unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451 / 144807321990 | Repeated DreamHost publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:32.872Z; artifact 15807790537. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451 / 144807327791 | Repeated Pages publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:43.818Z; artifact 15806601740, Pages artifact 15807637192. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | P | P | c48a036 / 47269970697; round 13 candidate | Both targets passed activation/cleanup/cache SHA/online module rejection. Current document locator timed out before actual transport cut, so offline not yet verified. Direct document/response verification, bounded numeric polling and serial probe/tab lifecycle implemented; actual offline response must be SW-served exact HTML and rendered root. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 47268120854 / 15808944230; 47261464420 / 15807346767; 47269970646 | Earlier/current artifact file trees identical; prior same-byte open tab and synthetic preference proof retained. Candidate checks current and old tabs before closing old tab, but distinct assets and actual production retention still required. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 8573121..round 13 candidate | Only CI workflows, guard and browser test scripts, and register changed. No application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | c48a036 / 47269970646 / 144829906020 | All six isolated staging assertions passed: interrupted and corrupt staging leave old pointer unchanged, verified promotion, byte-identical rollback and preservation of both sources. Full tree hashes identical so not distinct content rollback; actual host atomicity/recovery still outstanding. Evidence 15810557089. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |








**Previous 61.50%; current 61.50%; +0.00 percentage points.** 37 verified, 12 unverified, 9 pending, 3 blocked. Next: inspect cache and gate drill; integrate qualified changes, demonstrate distinct content rollback/update and real overlap, measure integrated packaging and optimize tabletop. No acceptance criteria reduced.

## Round 13 supplemental workflow references
Implementation e50f154cca0f7b2cd24e05a57db0cf9808eff6f8. [Run 47270901401](https://github.com/marcusdhaynes/Seneternal/actions/runs/47270901401): pages-build 144832964244 (in_progress); shared-pass 144832964524 (success); dreamhost-build 144832964543 (in_progress); shared-fail 144832964549 (failure). [Run 47270901293](https://github.com/marcusdhaynes/Seneternal/actions/runs/47270901293): cache (pages) 144832965553 (in_progress); cache (dreamhost) 144832965873 (in_progress). Publication gate drill overall failure is expected only if the two deliberate negative jobs fail for the specified reasons and verifier passes; no new credit for pending results. Docs-only branch update does not trigger qualification or production.


## Round 14 evidence and implementation
Cache run 47270901293 SUCCESS both targets: Pages 144832965553 and DreamHost 144832965873 passed actual SW activation cleanup, unrelated cache preservation, exact cached JS/CSS, online HTML module rejection, staged old tab and synthetic guest preference, physical origin isolation and failed missing module, exact SW-served offline HTML and rendered root. Evidence 15811457731 SHA256 57c12c99844fc7874c6ca494b5ff193264e9e5cd75e36bd7b90cf756ff0fcda7; 15811695833 SHA256 b1ceeba4f9bdcb28c2ceb57501cd53d411f5cf4ac1f807d8390a7537397ad9e3. Restore FAIL-02b and verify WEB-02a; identical entry/SW bytes leave distinct update/production retention pending. Pages unpack 57.576/57.261ms; DreamHost 58.936/61.323ms. No new causal speed gain.

Publication gate run 47270901401 expected overall failure: Pages 144832964244 failed exact manifest revision mismatch (actual c842b58, expected 40 a characters), shared-fail 144832964549 deliberate failure; shared-pass 144832964524 passed five guard contracts. DreamHost build 144832964543 and synthetic publish 144833099563 succeeded; Pages publish 144833145460, shared-block-dreamhost 144833101850, shared-block-pages 144833102053 skipped. Verifier 144833143198 passed all eight actual needs results. PLATFORM-01b verified together with prior actual dual publication and shared failure blocking both. No host writes or secrets used in drill.

Integrate qualified recovery branch once, including cache, RPM, rollback/timing and shared fail-closed revision guard; add five guard tests to production shared gate. Tabletop default DPR2 retained, alternate DPR1 independent benchmark same revision/Ubuntu label/Node/Playwright/1280x900 CSS viewport and unchanged ten round trips and focus/pointer/camera assertions; monotonic per-round/total timing and successful diagnostics retained. No duplicate DPR2 benchmark on push, manual matrix available. New actual GitHub concurrency drill with unique per-run groups, observes first development and production simulations in progress then schedules replacements; verify cancellation and nonoverlap timestamps. No real hosting writes or production group interference. No new benchmark credit before results. Last verified production c842b585335bf3315c90a40781370f77d70a85c9, run 47261464451, 1169 runner-seconds, 905s publication, tabletop 794s. Both checkpoints 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d independently reread unchanged. No app source/assets, behavior, data, security, credentials, native public release or checkpoint modified. Standard hosted runners only; no new paid service.

## Weighted acceptance ledger — round 14
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 13 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | e50f154 / 47270901293 | Both actual offline cache jobs passed; all identified prior deterministic failures resolved; reopen if new failures discovered. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | P | round 14 integration | Alternate DPR1 full tabletop benchmark compares same revision/runner label/viewport/Playwright/assertions with existing DPR2 production test; per-round and total timing recorded. Default unchanged. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | c48a036 / 47269970646; round 14 integration | Archive timing verified; instrumented tabletop per-round/total and production repeat, same revision DPR1 comparison pending. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | P | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | c842b58 / 47261464451 | Second full real browser qualification passed 10/10 transfers and all focus assertions. All fragile waits audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | P | round 14 integration | Isolated actual GitHub concurrency drill waits until first development job executing, schedules replacement with cancel-in-progress true, verifies first cancelled and replacement succeeds. |
| QUEUE-01b | Critical | Never interrupt active production publication | U | P | round 14 integration | Isolated actual GitHub concurrency drill queues second synthetic publication with cancel-in-progress false, verifies both succeed without overlapping timestamps. Actual production groups unchanged. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | e50f154 / 47270901401 / 144832964524 | All five revision guard contracts passed; integrated production guard repeat pending. Actual stale ordering/late overwrite proof still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47270901293,47270901401 | Both previous runs complete before single integration. One alternate benchmark, existing production default serves as baseline; no active run cancellation. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954 / 15809592920 | All six native formats have real package execution evidence at tested platform scope; AppImage extraction mode only. Public release accessibility/format still unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451 / 144807321990 | Repeated DreamHost publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:32.872Z; artifact 15807790537. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451 / 144807327791 | Repeated Pages publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:43.818Z; artifact 15806601740, Pages artifact 15807637192. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | P | V | e50f154 / 47270901293 / 144832965553,144832965873 | Both actual artifact tests passed activation/cleanup, exact cached hashes, online HTML module rejection, physical origin isolation, missing-module network failure, exact SW-served offline HTML, rendered root and preference. Artifacts 15811457731,15811695833. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | e50f154 / 47270901293 | Both staged old tabs and synthetic preference passed, but entry/SW bytes identical. Distinct update and actual production old-chunk retention unverified. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | c842b58..round 14 integration | Infrastructure-only workflows, tool/test harness and register; no app source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoints reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | c48a036 / 47269970646 / 144829906020 | All six isolated staging assertions passed: interrupted and corrupt staging leave old pointer unchanged, verified promotion, byte-identical rollback and preservation of both sources. Full tree hashes identical so not distinct content rollback; actual host atomicity/recovery still outstanding. Evidence 15810557089. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |









**Previous 61.50%; current 68.50%; +7.00 percentage points.** 40 verified, 9 unverified, 9 pending, 3 blocked. Next: inspect integrated production, real concurrency drill and DPR1 vs DPR2 timing, adopt only verified optimization; distinct update/rollback and host/release security remain. No acceptance criteria reduced.


## Round 14 integration and concurrency configuration correction
Main advanced non-forced to c216714d5f63f6cf38a09f60656f34662f91a0e0. Complete 17-file diff checked; infrastructure only. New production run 47272625231, cache repeat 47272625282, alternate DPR1 benchmark 47272625305. Concurrency run 47272623684 failed before any jobs were created; source inspection found two plain YAML run scalars containing colon-space, invalid as mapping values. Changed both to block scalars and added isolated correction branch trigger, leaving main and running production unchanged. Check-run annotation endpoint inaccessible; parser defect identified by source inspection, retry required. Conservatively reopen FAIL-02b, with no reduction to criteria. Both prior cache tests and publication dependency verifier remain verified. No cancellation, app edits, production data changes, public release or checkpoint changes.

## Weighted acceptance ledger — round 14 — correction
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 13 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | 0752472 / 47256499738 / 144784990620 | Actual CANVAS targets verified for own mat, opponent seat 6 and opponent name seat 3; all unchanged focus assertions passed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | c216714 / 47272623684 | Both prior cache failures resolved, but new concurrency workflow rejected before jobs started. Two plain YAML run scalars contained colon-space. Corrected to block scalars on isolated branch; actual rerun pending. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | U | P | round 14 integration | Alternate DPR1 full tabletop benchmark compares same revision/runner label/viewport/Playwright/assertions with existing DPR2 production test; per-round and total timing recorded. Default unchanged. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | c48a036 / 47269970646; round 14 integration | Archive timing verified; instrumented tabletop per-round/total and production repeat, same revision DPR1 comparison pending. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | P | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | 0752472 / 47256499738 / 144784990620 | Full real tabletop suite passed all ten round trips and three focus gestures. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | U | c842b58 / 47261464451 | Second full real browser qualification passed 10/10 transfers and all focus assertions. All fragile waits audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | U | P | round 14 integration | Isolated actual GitHub concurrency drill waits until first development job executing, schedules replacement with cancel-in-progress true, verifies first cancelled and replacement succeeds. |
| QUEUE-01b | Critical | Never interrupt active production publication | U | P | round 14 integration | Isolated actual GitHub concurrency drill queues second synthetic publication with cancel-in-progress false, verifies both succeed without overlapping timestamps. Actual production groups unchanged. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | e50f154 / 47270901401 / 144832964524 | All five revision guard contracts passed; integrated production guard repeat pending. Actual stale ordering/late overwrite proof still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47270901293,47270901401 | Both previous runs complete before single integration. One alternate benchmark, existing production default serves as baseline; no active run cancellation. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954 / 15809592920 | All six native formats have real package execution evidence at tested platform scope; AppImage extraction mode only. Public release accessibility/format still unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451 / 144807321990 | Repeated DreamHost publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:32.872Z; artifact 15807790537. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451 / 144807327791 | Repeated Pages publication passed exact revision unpack and live JS/CSS/SW integrity check 03:59:43.818Z; artifact 15806601740, Pages artifact 15807637192. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | P | V | e50f154 / 47270901293 / 144832965553,144832965873 | Both actual artifact tests passed activation/cleanup, exact cached hashes, online HTML module rejection, physical origin isolation, missing-module network failure, exact SW-served offline HTML, rendered root and preference. Artifacts 15811457731,15811695833. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | e50f154 / 47270901293 | Both staged old tabs and synthetic preference passed, but entry/SW bytes identical. Distinct update and actual production old-chunk retention unverified. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | c842b58..round 14 integration | Infrastructure-only workflows, tool/test harness and register; no app source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoints reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | c48a036 / 47269970646 / 144829906020 | All six isolated staging assertions passed: interrupted and corrupt staging leave old pointer unchanged, verified promotion, byte-identical rollback and preservation of both sources. Full tree hashes identical so not distinct content rollback; actual host atomicity/recovery still outstanding. Evidence 15810557089. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |










**Previous 61.50%; current 64.75%; +3.25 percentage points.** 39 verified, 9 unverified, 10 pending, 3 blocked. Provisional 68.50% before newly discovered configuration defect is superseded. Next: verify isolated concurrency retry, production and DPR comparison, and integrate corrected workflow without interrupting active publication.

## Round 14 supplemental workflow references
Corrected workflow commit 97c396399560eb77225598a4c0a6a1b8881757b3; isolated retry [47272753818](https://github.com/marcusdhaynes/Seneternal/actions/runs/47272753818): wait-active 144839070416 (in_progress); development-first 144839070771 (queued); production-first 144839071010 (queued). Main integrated shared qualification job 144838649284 succeeded; actual log summary: 2026-12-04T05:16:53.7199017Z # tests 931; 2026-12-04T05:16:53.7199151Z # pass 931; 2026-12-04T05:16:53.7199221Z # fail 0; 2026-12-04T05:16:55.7278242Z # tests 13; 2026-12-04T05:16:55.7278615Z # pass 13; 2026-12-04T05:16:55.7278782Z # fail 0; 2026-12-04T05:17:04.4155705Z found 0 vulnerabilities. Production publication, cache repeat, DPR comparison and concurrency verification pending. Docs-only branch update does not trigger another workflow. Latest register remains on correction branch until safe integration.


## Round 15 evidence and implementation
Corrected actual GitHub concurrency run 47272753818 verifier 144839841270 SUCCESS. Wait-active 144839070416 observed first jobs executing; original dev 144839070771 cancelled 05:17:39–05:18:08 UTC, replacement 144839293848 succeeded 05:18:15–05:18:18. First synthetic publication 144839071010 succeeded 05:17:47–05:19:07, second 144839294156 succeeded 05:19:10–05:19:13; timestamp nonoverlap and expected conclusions verified. Artifact 15811467990 SHA256 9558aad0941d444046b1ff67aed2fe3db499848bfcf2693b50562b99546031c1. QUEUE-01a/b verified based on actual GitHub scheduler with isolated groups and matching production concurrency policy. No real publication cancellation. YAML defect fixed.

Integrated cache repeat 47272625282 SUCCESS both actual targets DreamHost 144838647341 and Pages 144838647566. Evidence 15811906593 SHA256 20ac6c663fd811507fc541806fd4b61d16e5bbe2085332a75b8935e77826994f; 15812501106 SHA256 03de10ef3fc79c3a889f0f8549b675efbdd323d16381caff05db3a69cc7e716f. Physical offline cut, exact cached render and preferences passed again; identical prior/current entries and worker bytes limit update proof.

Integrated production 47272625231: 931 unit and 13 infra tests, types/audit zero, both builds, controls and relay succeeded. Table 144838648818 failed subsequent opponent focus after all ten transfers and actual own focus. Both publications skipped 144844997056 and 144844997646. Alternate DPR1 47272625305/job 144838647225 also passed all ten transfers then failed identical opponent focus. Actual logs show own focus pointer events on canvas and view=self before queued camera update; later overview label paired with self transform (-2099.069674585746,-4304.232381712917,1.3695348372928728,1.3695348372928728). Candidate waits actual previously observed self geometry before issuing reset, exact core fit geometry with host dimensions and non-panning overview before next real click, and stable expected transform for 500ms; no synthetic app state or retry click, all assertions unchanged. Source confirms selectView changes mode synchronously and focusMyMat is queued on RAF; test sequencing race plausible, repeat required. Reopen FAIL-01a and TEST-01d; FAIL-02b remains pending. Diagnostic artifacts 15813070448 and 15812591747. Persist partial transfer timings before focus even on failure. Production DPR2 unchanged, DPR1 remains independent. Ten transfer durations from exact job log timestamps 607.220s DPR2 and 301.354s DPR1, 50.37% lower for transfer stage only. Both entire suites failed; no full suite or production speed gain. Actual production archive pack 54.253ms DreamHost and 53.270ms Pages (32,727,040 bytes), tests 14s unit/2s infra, controls 74s, table failed 870s, relay 83s, build 22/21s. No publication timing because blocked. Prior successful baseline unchanged 1169 runner-s, 905s commit-to-publication, cold/warm install 4.051/3.400s, build 23.774/23.986s. Last verified live both targets c842b585335bf3315c90a40781370f77d70a85c9, run 47261464451. Current main before correction c216714d5f63f6cf38a09f60656f34662f91a0e0. Integrate corrected concurrency workflow (manual on main, no redundant automatic drill) and test sequencing fix once after prior runs completed. No app source, assets, behavior, security, user data, credentials, release or rollback checkpoint changes. Checkpoints 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d independently reread unchanged. No additional paid services; standard runner usage. All 61 criteria retained.

## Weighted acceptance ledger — round 15
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 14 correction current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | P | c216714 / 47272625231 / 144838648818; 47272625305 / 144838647225 | Both actual tabletop suites passed own focus but failed opponent focus pre-click target check after camera switched back to delayed self transform; reopen full focus criterion. New harness waits expected self framing and exact overview fit geometry before next real gesture. No focus or pointer assertion removed. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 97c3963 / 47272753818; c216714 / 47272625231 | Concurrency YAML defect resolved by actual successful verifier; new tabletop focus sequencing defect remains. Corrected harness pending full qualification. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | c216714 / 47272625231 / 144838648818; 47272625305 / 144838647225 | Same revision ten transfer stage DPR2 607.220s vs DPR1 301.354s (50.37% lower), both passed all ten transfers but both failed subsequent focus; no complete suite improvement claimed, production default DPR2 retained. Persist transfer-stage timings even if focus fails. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | c216714 / 47272625231; 47272625305; 47269970646 | Actual production pack DreamHost 54.253ms, Pages 53.270ms; browser table failed 870s, controls passed 74s, relay 83s, builds 22/21s, units 14s, infra 2s. No deployment or commit-to-publication result. Ten transfer stage 607.220 vs 301.354s. Full successful comparable optimization pending. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | P | c216714 / 47272625231; 47272625305 | Both current DPR2 and DPR1 passed ten transfers and own focus, but opponent focus failed because camera transform changed during pre-click target inspection. Prior success retained as historical; full current focus suite must pass. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | U | P | c216714 / 47272625231; round 15 integration | Audited focus sequencing: mode labels precede queued RAF camera update; new wait requires expected self framing, exact overview fit geometry and stable transform, not transient plateau. Repeat full suite and remaining fragile-wait audit pending. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | U | 7592a9e | Requires staging/host qualification |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | P | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | P | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | e50f154 / 47270901401; 47272625231 | Five guard contracts passed integrated shared gate. Production publish skipped due browser gate, not stale guard; actual stale ordering/late-overwrite proof still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47272625231,47272625282,47272625305,47272753818 | All previous runs completed before integration; no active run superseded, production gate blocks both publications on test failure. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954 / 15809592920 | All six native formats have real package execution evidence at tested platform scope; AppImage extraction mode only. Public release accessibility/format still unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451; c216714 / 47272625231 | Prior real live DreamHost verified; new deployment skipped after tabletop failure. Last verified published revision unchanged. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451; c216714 / 47272625231 | Prior real live Pages verified; new deployment skipped after tabletop failure. Last verified published revision unchanged. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 47272625282 | Both repeated same-byte staged open tab and guest preference checks passed. Distinct entry/SW version and production old-chunk retention unverified. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738 | DreamHost published successfully but existing SSH command still has StrictHostKeyChecking=no; independent trusted host key required. Do not claim secure host identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | c216714..round 15 candidate | Only test harness, concurrency workflow correction and register changed; application source/assets unchanged. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | c48a036 / 47269970646 / 144829906020 | All six isolated staging assertions passed: interrupted and corrupt staging leave old pointer unchanged, verified promotion, byte-identical rollback and preservation of both sources. Full tree hashes identical so not distinct content rollback; actual host atomicity/recovery still outstanding. Evidence 15810557089. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |











**Previous 64.75%; current 61.50%; -3.25 percentage points.** 39 verified, 8 unverified, 11 pending, 3 blocked. Next: verify full corrected tabletop at both DPRs, integrated publication and guard, then stale-order/real distinct update/host recovery and release security. No acceptance criteria reduced.


## Round 16 evidence and implementation
Current main aec61be1bd312d184c4cede7efa3ed48be11e870. Corrected production 47284365799: build-pages 144877377247, controls 144877377492, build-dreamhost 144877377629, qualify 144877377655 and relay 144877377700 completed success; tabletop 144877377536 still in progress. Alternate DPR1 benchmark 47284365723/job 144877376316 still in progress. No publication result yet; main remains unchanged to avoid cancellation. Prior successful live revision c842b585335bf3315c90a40781370f77d70a85c9, run 47261464451, 1169 runner-seconds, 905s commit-to-publication. Prior transfer-stage DPR2 607.220s vs DPR1 301.354s (50.37% lower), both full suites failed focus; no new successful full speed gain. Prior verified pack DreamHost 54.253ms, Pages 53.270ms. No credit for in-progress tests.

Independent SSH recovery branch cicd-ssh-recovery created at main. New workflow uses exact earlier published DreamHost artifact from 47261464451 and later built candidate from 47272625231, verifies revision/target/archive before extraction. Actual current main API guard pass and known superseded SHA rejection required. Real loopback OpenSSH daemon with fresh ephemeral local host/client keys, strict host checking, independently sourced local public key, negative wrong host key and bounded connection/DNS failures; actual throttled rsync interrupted into isolated staging, verify original live tree hash/pointer intact, retry with production receiver-protect rule retaining explicitly synthetic old hashed asset, verify every candidate source file SHA, atomic promotion and rollback on local SSH host, verify prior full tree exactly restored. No production credential, network host or database writes; no weakening of actual production security. This is not evidence of production DreamHost trusted key, host atomicity or genuine distinct version update; actual host remains outstanding. No new paid services. Both rollback checkpoint refs independently reread unchanged 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d. All 61 criteria retained, only CI test and register modifications. Workflow result pending.

## Weighted acceptance ledger — round 16
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 15 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 1/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | P | aec61be / 47284365799 / 144877377536; 47284365723 / 144877376316 | Corrected expected self/overview geometry harness still executing at both DPRs; no new full focus result. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | aec61be / 47284365799; 47284365723 | Latest correction awaiting complete tabletop qualification. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | aec61be / 47284365723; 47272625231; 47272625305 | DPR1 vs DPR2 prior 301.354 vs 607.220s transfer-stage only; repeat full corrected suite pending, production default DPR2 unchanged. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | c216714 / 47272625231; 47272625305; 47269970646 | Actual production pack DreamHost 54.253ms, Pages 53.270ms; browser table failed 870s, controls passed 74s, relay 83s, builds 22/21s, units 14s, infra 2s. No deployment or commit-to-publication result. Ten transfer stage 607.220 vs 301.354s. Full successful comparable optimization pending. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | P | aec61be / 47284365799; 47284365723 | Both corrected tabletop tests in progress; no restored credit until full real focus assertions pass. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | c216714 / 47272625231; round 15 integration | Audited focus sequencing: mode labels precede queued RAF camera update; new wait requires expected self framing, exact overview fit geometry and stable transform, not transient plateau. Repeat full suite and remaining fragile-wait audit pending. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | U | P | round 16 SSH recovery candidate | Real isolated SSH daemon with independently generated trusted key, strict verification, bounded connection/DNS failures, real interrupted throttled rsync staging, full candidate hashes and atomic local promotion/rollback. No production host access. Execution pending; actual DreamHost applicability remains unverified. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | e50f154 / 47270901401; round 16 candidate | New independent drill calls actual GitHub main ref API using current SHA and known superseded SHA; expects old revision rejected. Actual stale production ordering/late overwrite still unverified. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | aec61be / 47284365799; 47284365723 | No main changes while active production and benchmark run; new read-only SSH recovery branch independent, no cancellation. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954 / 15809592920 | All six native formats have real package execution evidence at tested platform scope; AppImage extraction mode only. Public release accessibility/format still unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | U | 7592a9e | No native release created or overwritten |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451; c216714 / 47272625231 | Prior real live DreamHost verified; new deployment skipped after tabletop failure. Last verified published revision unchanged. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451; c216714 / 47272625231 | Prior real live Pages verified; new deployment skipped after tabletop failure. Last verified published revision unchanged. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 47272625282; round 16 SSH candidate | New rsync receiver protect rule tested in staging using explicitly synthetic old hashed asset and actual archives; real distinct application update and production asset retention remain outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 0752472 / 47256499738; round 16 SSH recovery candidate | Production DreamHost still StrictHostKeyChecking=no; independently trusted production host key required. Candidate proves strict verification with locally generated ephemeral key and wrong-key negative test only, not DreamHost identity. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | 47251297194; 47252754759 | Non-publishing desktop package builds passed across platforms; signing and release protection not qualified. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | aec61be..round 16 candidate | Only isolated CI workflow, SSH test script and completion register changed, no app source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoints independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | c48a036 / 47269970646; round 16 candidate | New real SSH transport staging drill exercises interruption, checksum validation, atomic symlink promotion and exact rollback. Prior/current actual build bytes may be identical; synthetic old asset used to distinguish retention. Actual production host atomicity remains unverified. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |












**Previous 61.50%; current 61.50%; +0.00 percentage points.** 39 verified, 7 unverified, 12 pending, 3 blocked. Next: inspect full corrected tabletop, actual production and SSH recovery evidence; integrate only verified infrastructure and qualify distinct update/real host/release security. No acceptance criteria reduced.

## Round 16 supplemental workflow reference
SSH recovery implementation 745be4196fc448f3e47ffd2734c2b8a97d301b2b, [run 47285267283](https://github.com/marcusdhaynes/Seneternal/actions/runs/47285267283): recovery 144880310147 (in_progress). No new credit until execution passes. Docs-only branch update does not trigger another workflow. Production and benchmark runs still active at last inspection; main unchanged.


## Round 17 evidence and implementation
Corrected DPR1 full tabletop run 47284365723/job 144877376316 SUCCESS; genuine held-card placement, ten hand/play round trips, exact self and overview geometry (self -2099.069674585746,-4304.232381712917,1.3695348372928728,1.3695348372928728; overview 140,-50,0.25,0.25), actual own mat CANVAS (640,765), opponent mat seat6 (640,104), opponent name seat3 (219,450) and gold focus synchronization all passed. Artifact 15816899335 SHA256 0c74af5cb045779b6a7a7bb54a264f92c85ae7e54f1922d3761fefda9fb6d41c. Ten round timings ms [24592.256,20310.49,20981.296,20810.727,21082.142,20769.765,22773.549,27521.398,19280.287,20837.368]. Table transfer-stage from setup start 262293.884ms, full instrumented tabletop 289206.012ms; API suite step 297s, runner 375s. Restore FAIL-01a and TEST-01d based on full unchanged actual focus/pointer suite; production DPR2 still running, FAIL-02b pending. No same-revision full density speed comparison yet. Historical failed DPR2 870s not equivalent; prior successful full DPR2 suite 794s, observed cross-run comparison only. Production shared 931+13 tests and audit zero, both web builds, controls and relay passed; tabletop 144877377536 remains active in 47284365799. New production pack DreamHost 52.644ms and Pages 58.220ms. Last verified publication c842b585335bf3315c90a40781370f77d70a85c9; current main aec61be1bd312d184c4cede7efa3ed48be11e870 unchanged.

SSH recovery 47285267283/job 144880310147 SUCCESS: actual main ref accepted aec61be, stale c842b58 rejected; both exact archived DreamHost bundles unpacked (89.882/90.416ms); strict local trusted SSH host connection, mismatched key rejected, bounded port and DNS failure, actual interrupted throttled rsync preserved previous live tree, retry verified exact candidate checksums and retained synthetic old asset, atomic isolated SSH directory promotion and byte-identical rollback all passed. Evidence 15816839511 SHA256 2f9426606dab6a2d5cbe350a73aa35a774af3e41073d238c99ec9c2cca249fc7. Keep production SSH/host recovery, stale ordering, distinct update and actual old chunk retention pending/blocked as applicable. No production credentials or writes in this drill.

Read-only GitHub releases endpoint returned [] during inspection. Current native version 0.1.0; existing updateCheck.ts compares semver, chooses first asset regardless of platform, opens download then reloads. Do not modify application behavior under CI-only directive. New independent release evidence workflow uses actual same-revision native artifacts from 47261464478; verifies archives and exact canonical Cargo.lock, extracts expected six installers and writes individual sizes and SHA256 manifest; records actual release inventory read-only; invokes actual existing update checker against isolated fixtures for no release, current/newer version, first asset, reload, version dismissal and empty assets fallback. No public release, no signing or actual upgrade claim; first-asset limitation explicitly recorded. No native rebuild, no secrets, no new paid service. Both checkpoint refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d independently reread unchanged. Only CI workflow/tool/register changes on cicd-ssh-recovery; no main push or active run cancellation. All original 61 criteria retained.

## Weighted acceptance ledger — round 17
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 16 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | V | aec61be / 47284365723 / 144877376316 | Corrected actual DPR1 full tabletop suite succeeded. All three genuine CANVAS focus gestures (own mat, seat 6 opponent mat, seat 3 opponent name), expected self/overview camera transforms and gold controls verified; ten transfers passed. DPR2 production repeat still active. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | aec61be / 47284365723; 47284365799 | Corrected DPR1 full suite passed. Production default DPR2 qualification still in progress; retain pending until completed. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | aec61be / 47284365723 / 144877376316 | Full DPR1 actual qualification success: 289206.012ms measured tabletop, 297s suite step, 375s runner; ten rounds individually timed. Same-revision DPR2 baseline still executing; production density not changed. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | aec61be / 47284365723; 47284365799 | Full DPR1 measured 289.206s tabletop; 297s suite step; 375s runner. Actual new production pack Pages 58.220ms and DreamHost 52.644ms, 931 units/13 infra and audit zero. Full successful comparable end-to-end production timing pending. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | V | aec61be / 47284365723 / 144877376316 | Full unchanged real tabletop pointer and focus suite passed at DPR1, including ten round trips, held-card drag, camera stability and three genuine focus gestures. Evidence 15816899335. Production DPR2 repeat pending. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | aec61be / 47284365723 | Expected camera geometry sequencing passed full DPR1 test; repeated qualification and remaining fragile-wait audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | 745be41 / 47285267283 / 144880310147 | Actual GitHub main API accepted aec61be and rejected stale c842b58. Five prior contracts plus actual isolated concurrency serialization verified; late-overwrite prevention under production ordering still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47284365799; 47284365723; 47285267283 | Production DPR2 still active; no main change. Independent release evidence workflow reuses existing native archives, no rebuild or publication; no active cancellation. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954; round 17 candidate | Read-only release manifest qualification implemented to extract exact six real installers, check all archive and lock digests, record individual sizes and SHA256. Public release accessibility/format/signing remain open. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | P | round 17 candidate | Release API inventory returned [] at inspection. Existing update checker selects first asset without platform discrimination; isolated real application update-checker fixture tests implemented without app edits. No public release or actual update installation; qualification pending. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | c842b58 / 47261464451; c216714 / 47272625231 | Prior real live DreamHost verified; new deployment skipped after tabletop failure. Last verified published revision unchanged. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | c842b58 / 47261464451; c216714 / 47272625231 | Prior real live Pages verified; new deployment skipped after tabletop failure. Last verified published revision unchanged. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 745be41 / 47285267283 | Actual receiver-protect rule preserved explicitly synthetic old asset under real rsync. Existing staged open tab and preference evidence retained. Distinct real update and production host old chunk retention still outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | round 17 candidate | Read-only release manifest and fixture check do not establish native signing or release gate; existing public release workflow has contents write; no release created. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | e06d98b..round 17 candidate | Only read-only release qualification workflow, CI evidence tool and register changed; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | 745be41 / 47285267283 / 144880310147 | Actual isolated SSH staging, atomic promotion and byte-identical rollback passed. Actual hosting atomicity and distinct application revision rollback remain outstanding. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |













**Previous 61.50%; current 67.25%; +5.75 percentage points.** 41 verified, 6 unverified, 11 pending, 3 blocked. Next: inspect full production DPR2 and compare same-revision timings; adopt qualified DPR1 for CI with high-density coverage retained, verify release manifest and integrate independently qualified tools after production finishes. No acceptance criteria reduced.


## Round 17 completed production and benchmark comparison
Production 47284365799 SUCCESS all eight jobs; table 144877377536 passed all ten transfers and three actual CANVAS focus gestures, corrected camera waits, gold controls; 793279.884ms instrumented tabletop vs DPR1 289206.012ms, 63.543% lower (504073.872ms difference); suite step 806 vs 297s, 63.151% lower; runner 898 vs 375s, 58.241% lower. Transfer-stage setup-inclusive 708950.035 vs 262293.884ms, 63.002% lower. Same revision and CSS viewport, pinned toolchain/harness, separate runner instances, observed comparison not guaranteed repeat. Both successful. Restore FAIL-02b; full optimized production measurement pending. Native/checkpoint/application unchanged. Integrated routine CI now sets DPR1, retains DPR2 independent on actual apps/packages/lock/harness changes and both densities on manual benchmark. Infrastructure-only adoption does not trigger redundant benchmark. Production shared gates unchanged. Actual live DreamHost 144884440698 passed exact artifact/revision guard and public assets at 07:06:50.908Z; Pages 144884442174 passed both guards/public assets at 07:06:50.774Z. Last verified publication aec61be1bd312d184c4cede7efa3ed48be11e870. Artifacts DreamHost 15816883152, Pages 15817441056, indexed Pages 15818146977, table 15816853425. Main successful production queue prepublication 51–156s (runner contention), publication 3–5s; unit14, infra2, controls72, tabletop806, relay8, builds21 each, packaging52.644/58.220ms, rsync3, Pages deploy6s. Commit 06:49:33Z to last verification 07:06:50.908Z = 1037.908s, total runner1215s (45+107+898+40+50+21+28+26). Prior 1169s/905s not faster; no full optimized production claim until next run passes. Release evidence run 47286608525/job 144884680233 active, independent read-only, no publish; can integrate isolated workflow/tool without disrupting this immutable run. Both checkpoints verified unchanged. No app, behavior, data, security, credential or release changes. No new paid service.

## Weighted acceptance ledger — round 17 — final
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 16 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | P | V | aec61be / 47284365799 / 144877377536; 47284365723 / 144877376316 | Both full corrected DPR2 and DPR1 passed all ten transfers, three genuine CANVAS focus targets and synchronized gold controls. Expected camera sequencing verified at both densities. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | aec61be / 47284365799; 47284365723; 745be41 / 47285267283 | Both corrected tabletop suites and full production publication succeeded; SSH recovery completed. All newly discovered deterministic infrastructure failures from preceding rounds resolved. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 4/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | aec61be / 47284365799; 47284365723; round 17 integration | Same revision instrumented tabletop DPR2 793279.884ms vs DPR1 289206.012ms (63.54% lower), suite step 806/297s, job runner 898/375s. Adopt DPR1 routine CI; retain DPR2 for application/packages/lock/harness changes and manual benchmark. Integrated repeat and dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | P | aec61be / 47284365799; 47284365723 | Same-revision full tabletop comparison measured. Full successful production queue 51–156s prepublication, deploy job queue 3–5s, unit14s infra2s controls72s table806s relay8s builds21s each pack52.644/58.220ms, rsync3s Pages6s, commit-to-last-public verification 1037.908s, runner1215s. Optimized full production repeat pending. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | P | V | aec61be / 47284365799 / 144877377536; 47284365723 / 144877376316 | Both full unchanged real tabletop pointer/focus suites passed. Evidence 15816853425 and 15816899335. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | aec61be / 47284365723 | Expected camera geometry sequencing passed full DPR1 test; repeated qualification and remaining fragile-wait audit still required. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | U | candidate native-lock branch | APT Acquire::Retries=3 for bounded native prerequisite acquisition; actual transient recovery not exercised. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | aec61be / 47284365799; 745be41 / 47285267283 | Actual stale API negative and current API positive passed; both real current publication guards passed. Actual production overlap/late ordering still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47284365799; 47284365723; 47285267283; 47286608525 | Production and benchmark complete before next main integration; independent release evidence still executing at immutable branch revision and will not be cancelled by main push. No redundant benchmark on infrastructure-only adoption. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | 47261464478; 47268120954; round 17 candidate | Read-only release manifest qualification implemented to extract exact six real installers, check all archive and lock digests, record individual sizes and SHA256. Public release accessibility/format/signing remain open. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | U | P | de59ebc / 47286608525 / 144884680233 | Actual release inventory empty at inspection; real archive manifest and existing updater fixture qualification executing, no public release or update installation. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | aec61be / 47284365799 / 144884440698 | Actual latest publication passed revision/asset integrity at 07:06:50.908Z, DreamHost artifact 15816883152. Current confirmed published revision aec61be. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | aec61be / 47284365799 / 144884442174 | Actual latest publication passed both revision checks and public asset verification at 07:06:50.774Z; Pages artifact 15817441056, indexed 15818146977. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 745be41 / 47285267283 | Actual receiver-protect rule preserved explicitly synthetic old asset under real rsync. Existing staged open tab and preference evidence retained. Distinct real update and production host old chunk retention still outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | round 17 candidate | Read-only release manifest and fixture check do not establish native signing or release gate; existing public release workflow has contents write; no release created. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | aec61be..round 17 integration | Only CI scripts/workflows and docs changed; application sources/assets untouched. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | 745be41 / 47285267283 / 144880310147 | Actual isolated SSH staging, atomic promotion and byte-identical rollback passed. Actual hosting atomicity and distinct application revision rollback remain outstanding. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |














**Previous 61.50%; current 71.00%; +9.50 percentage points.** 42 verified, 6 unverified, 10 pending, 3 blocked. Next: verify optimized production CI and read-only release evidence, then remaining distinct update, host recovery, release security and dependency-aware optimization. No acceptance criteria reduced.

## Round 17 supplemental verification and workflow references
Main advanced non-forced to cc02c87db9f738951ff61072ea05e5807bb33219; seven-file infrastructure-only diff verified. Routine DPR1 production [47286886964](https://github.com/marcusdhaynes/Seneternal/actions/runs/47286886964) table 144885607348 active; independent DPR2 [47286886958](https://github.com/marcusdhaynes/Seneternal/actions/runs/47286886958) job 144885607043 active. Actual main high-density workflow retained old inline path filter because replacement matched multiline format, resulting in extra DPR2 run on workflow change. Correct filter in isolated evidence branch to include apps/**, packages/**, package-lock.json and harness; main integration pending after active qualification. Do not cancel either active run. Release evidence [47286608525](https://github.com/marcusdhaynes/Seneternal/actions/runs/47286608525) job 144884680233 SUCCESS; exact Windows/macOS/Linux archives and canonical lock, six actual installer checksums and isolated real update-checker fixture behavior passed. Artifact 15817957866 SHA256 d2c7115833dfdfcdf1413dfee32fe65c3dfec661b9aee2f8705f46a2ec5bc149. Existing first-asset selection is platform-agnostic, no public release or signing verified; ART-01c/e remain pending, SEC-02 unverified. No additional completion credit. Final 71.00%, 42 V, 6 U, 10 P, 3 B. No application or checkpoint changes.


## Round 18 evidence and implementation
Optimized main cc02c87db9f738951ff61072ea05e5807bb33219 production 47286886964 SUCCESS all eight jobs: table 144885607348 passed ten actual transfers and three genuine focus gestures; full instrumented 601966.948ms, transfer setup-inclusive 541733.888ms, regression step609s, runner650s. Previous successful DPR2 793279.884ms, 806s step, 898s runner; previous same-revision successful DPR1 289206.012ms. Actual optimized production total runner899s vs1215s (26.01% reduction), job queue2–3s vs51–156s, publication queue3–4s, unit15s infra2s controls57s relay8s builds24s each; pack DreamHost66.609ms, Pages66.297ms; deploy DreamHost2s Pages6s. Commit timestamp07:08:53Z to last public check07:20:18.139Z =685.139s vs1037.908s (33.99% reduction). Runner contention and queue variability mean no sole causal attribution; actual successful optimized execution and prior same-revision DPR comparison establish measured benefit. Latest live DreamHost job144890379115 verified exact public HTML/JS/SW 07:20:08.383Z; Pages144890380509 verified 07:20:18.139Z. Both revision guards passed. Artifacts 15818222527 SHA256 315a8616a5f835d848f0718653b4c23aa85a7bb9e3833f4c111a16d9dc10d5ca; 15816579538 SHA256 02edee101208a09c09268e8546dd9f7f985c33376552bbb464cc21e6ee0ab51e; indexed Pages15818675990; table15817889917. REPORT-01a verified based on actual measurements, SPEED-05 remains pending other optimization requirements.

Independent high-density repeat 47286886958/job144885607043 FAILED after all ten transfers and expected geometry. Actual first pointerdown capture at833443.5ms, pointerup840110ms, >6.6s gap vs app 500ms completed-click threshold (actual eventTime833442 both). DOM dblclick emitted but application remained overview. Screenshot timed out awaiting fonts. No assertion relaxation or claim of successful high density repeat. Source read-only inspection verifies production performance.now threshold; renderer stall hypothesis grounded in observed timing, not guaranteed root cause. New preflight waits for five consecutive real animation frames with gap<=100ms, bounded 60s; rechecks exposed canvas target and exact transform before issuing exactly one genuine double-click. No app source change, threshold override, synthetic events or retries. Reopen FAIL-02b; mandatory DPR1 full focus criterion stays verified, independent density reliability under TEST-02. Evidence15818541925 SHA256 5286125b1a93c2e3c2c460b8870c5eb020e7084d3034447a27bc9a538210a29e. Corrected high-density paths from prior branch include apps/packages/lock/harness, isolated branch trigger added to exercise DPR2 without production restart.

New registry recovery drill uses actual npm ci against loopback HTTP fixture with one synthetic locked tarball, bounded fetch retries/timeouts, transient503 then success, deterministic404 without retry, corruption rejection and exact offline warm content-cache install; all fixture lock bytes compared pre/post. Read-only workflow, no app dependencies modified and no production registry fault injection. Native prerequisites and runner recovery remain outstanding. Both prior checkpoint refs independently reread unchanged 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d. No main change, no production data/credentials/release changes, no new paid services. Both previous workflows finished before new independent branch push. Latest release evidence previously passed, but no public release/signing/actual upgrade. All 61 original criteria preserved.

## Weighted acceptance ledger — round 18
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 17 final current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | V | P | cc02c87 / 47286886958 / 144885607043 | Routine DPR1 production passed but independent DPR2 repeat failed first focus: pointerdown to captured pointerup 6666.5ms versus app 500ms threshold, actual browser event timestamps identical. New real-renderer responsiveness preflight and target recheck before exactly one dblclick; no threshold change or retries. Repeat pending. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | aec61be / 47284365799; cc02c87 / 47286886964; 47286886958 | Integrated DPR1 full tabletop 601966.948ms vs prior DPR2 793279.884ms, suite step609/806s and runner650/898s. Prior same-revision comparison 63.54% lower. Latest integrated production runner899 vs1215s; high-density repeat failed and corrected branch path filter/renderer preflight pending. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | P | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | cc02c87 / 47286886958; round 18 candidate | Independent DPR2 first pointer down/up dispatch stall exceeded app 500ms limit despite exact overview and canvas target; audit confirms threshold measured performance.now. Candidate awaits five responsive animation frames <=100ms and rechecks exact target before single real double-click; still fails if gesture fails. Full remaining fragile-wait audit and repeat pending. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | U | P | round 18 candidate | New real npm ci isolated loopback registry test with synthetic locked package, transient HTTP503, deterministic404, corrupted tarball, offline content-addressed warm cache, bounded timeouts and unchanged lock; actual execution pending. Native prerequisite/runner recovery still outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | aec61be / 47284365799; 745be41 / 47285267283 | Actual stale API negative and current API positive passed; both real current publication guards passed. Actual production overlap/late ordering still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47286886964; 47286886958 | Previous runs completed; independent correction branch triggers only high-density qualification and registry drill, no main restart or publication. Main stays on successful revision. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525 / 144884680233 | Actual six installer digests, sizes, exact archived Cargo.lock and three archive checks passed; evidence 15817957866. Public release availability/signing remains unverified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | P | de59ebc / 47286608525 / 144884680233 | Actual existing update checker fixture tests passed; platform-agnostic first asset limitation, empty release inventory, public release and actual upgrade/retention not established. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | cc02c87 / 47286886964 / 144890379115 | Actual public HTML/JS/SW matched exact latest artifact 15818222527 at 07:20:08.383Z; current main revision guard passed. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | cc02c87 / 47286886964 / 144890380509 | Actual public asset integrity matched revision at 07:20:18.139Z; both guards passed, artifacts 15816579538 and indexed 15818675990. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 745be41 / 47285267283 | Actual receiver-protect rule preserved explicitly synthetic old asset under real rsync. Existing staged open tab and preference evidence retained. Distinct real update and production host old chunk retention still outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | U | round 13 candidate | New gate workflow read-only and no secret access, guard closes on API failures; existing release signing/write-role qualification outstanding. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | U | round 17 candidate | Read-only release manifest and fixture check do not establish native signing or release gate; existing public release workflow has contents write; no release created. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | cc02c87..round 18 candidate | Only CI workflow/test tooling and register changed. Application source/assets unchanged. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | 745be41 / 47285267283 / 144880310147 | Actual isolated SSH staging, atomic promotion and byte-identical rollback passed. Actual hosting atomicity and distinct application revision rollback remain outstanding. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |















**Previous 71.00%; current 69.75%; -1.25 percentage points.** 42 verified, 5 unverified, 11 pending, 3 blocked. Next: inspect real registry drill and high-density retry; integrate safe branch corrections after verification; qualify actual host recovery and release/security. No acceptance criteria reduced.

## Round 18 supplemental verification
Implementation 35efabf81fe9ebcb89340550c569544db47afbe0. Registry recovery [47292599205](https://github.com/marcusdhaynes/Seneternal/actions/runs/47292599205), job 144904338024 SUCCESS: actual npm ci recovered from injected HTTP 503 with locked integrity, deterministic HTTP404 rejected without retry, corrupted dependency rejected, exact warm-cache offline install passed; all fixture lock bytes unchanged by script. Evidence artifact 15821075150 SHA256 e39570e223f8cf7a9e5cb0de7f2398900d76d5c014a2a8995bb025138fa0818f. RES-03a stays P because actual native prerequisite and runner recovery not established. High-density retry [47292599146](https://github.com/marcusdhaynes/Seneternal/actions/runs/47292599146) job 144904337852 in progress (browser harness installation). Main unchanged cc02c87db9f738951ff61072ea05e5807bb33219, last successful real publication. No active run cancelled; documentation-only update does not trigger qualification. Final 69.75%, 42 V, 5 U, 11 P, 3 B.


## Round 19 implementation and evidence
Main remains cc02c87db9f738951ff61072ea05e5807bb33219, last verified full production 47286886964 with both public targets exact artifact verification. Prior optimized total runner899s vs1215s, commit-to-last-public685.139s vs1037.908s, DPR1 full601.967s vs prior DPR2 793.280s; prior same-revision benchmark289.206s vs793.280s. No new production timing. High-density retry 47292599146/job144904337852 in progress in actual tabletop assertions at inspection; no cancellation, no new credit. Registry recovery 47292599205/job144904338024 success, four actual npm cases, evidence15821075150 SHA256 e39570e223f8cf7a9e5cb0de7f2398900d76d5c014a2a8995bb025138fa0818f; native and runner recovery still required.

Native release workflow candidate on isolated branch replaces published-release triggered write-enabled platform builds with manual dispatch, read-only reusable native qualification (all three platforms on main), optional main-only explicit existing draft tag, serialized stage job depending on entire qualification matrix with contents:write/actions:read only there, checkout credentials not persisted. Guard validates semver-shaped tag equals native version, exact qualified SHA, exact lightweight/annotated tag commit (bounded peeling), existing draft and empty asset list; validates each exact-revision archive manifest and Cargo.lock SHA, expected six installer names and nonempty bytes, writes per-file SHA256SUMS and qualification.json explicitly stating signing not verified; rechecks draft and uploads only to draft, without clobber and without release creation/publication. Draft staging is not yet executed or authorized, requires an existing matching tag/draft; external manual publication could race with staging and is not prevented by this workflow, so no production release protection or signing credit. Before integration, decide whether draft-only manual release policy is acceptable and qualify actual signing/administrative protections; current main workflow unchanged. Five contract tests cover empty draft acceptance, public release rejection, existing asset rejection, invalid tag/version/revision, annotated tag resolution and invalid/cyclic refs. Separate read-only guard qualification parses candidate YAML and verifies permission/dependency and concurrency scopes, reads real release inventory. No native rebuild or write from guard qualification. No app changes, no release, no production data/secrets or new paid services. Both checkpoints independently confirmed 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d. All 61 acceptance criteria unchanged.

## Weighted acceptance ledger — round 19
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 18 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | 7592a9e | Connector denied admin endpoints |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 7592a9e | Admin/release and host access incomplete |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 35efabf / 47292599146 / 144904337852 | Corrected renderer responsiveness qualification still executing. No repeat result; prior DPR2 failure remains open. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | U | 7592a9e / 47156190961 | Artifact polling/retry does not prove Pages recovery |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | aec61be / 47284365799; cc02c87 / 47286886964; 47286886958 | Integrated DPR1 full tabletop 601966.948ms vs prior DPR2 793279.884ms, suite step609/806s and runner650/898s. Prior same-revision comparison 63.54% lower. Latest integrated production runner899 vs1215s; high-density repeat failed and corrected branch path filter/renderer preflight pending. Dependency classifier/compiler caching outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | 35efabf / 47292599146 | High-density real renderer preflight retry active; no new complete result. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 35efabf / 47292599205 / 144904338024 | Actual npm ci transient503 retry, deterministic404 no retry, corruption rejection and exact offline warm-cache installation passed; lock bytes unchanged. Evidence 15821075150. Actual native prerequisite and runner recovery outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c842b58 / 47261464478 | Integrated all three actual native builds passed pinned Rust 1.100.1 and immutable actions; SDK pinning/qualification remains. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | aec61be / 47284365799; 745be41 / 47285267283 | Actual stale API negative and current API positive passed; both real current publication guards passed. Actual production overlap/late ordering still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47292599146; round 19 candidate | Active high-density retry preserved; independent branch path-triggered read-only release guard qualification only. Main unchanged, no native rebuild, no production publication. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | P | de59ebc / 47286608525; round 19 candidate | Existing update fixture tests passed, platform-agnostic asset selection remains. Candidate stages draft only, no public release or actual upgrade. No application changes. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | cc02c87 / 47286886964 / 144890379115 | Actual public HTML/JS/SW matched exact latest artifact 15818222527 at 07:20:08.383Z; current main revision guard passed. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | cc02c87 / 47286886964 / 144890380509 | Actual public asset integrity matched revision at 07:20:18.139Z; both guards passed, artifacts 15816579538 and indexed 15818675990. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 745be41 / 47285267283 | Actual receiver-protect rule preserved explicitly synthetic old asset under real rsync. Existing staged open tab and preference evidence retained. Distinct real update and production host old chunk retention still outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | U | P | round 19 draft-release candidate | Separate read-only reusable native qualification from explicitly gated draft-only upload job; no build write token, no implicit published-release trigger, main-only explicit draft tag, named GH_TOKEN scoped to stage steps, persistent checkout credentials disabled. Guard tests and structural workflow qualification pending; broader repository permission audit blocked. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | U | P | round 19 draft-release candidate | Candidate requires all three read-only native builds, exact existing empty draft tag/version/revision, complete six installer archives and hashes before draft-only upload, no publish action. Signing, public publication authorization, actual draft upload and external manual publication protections not verified. No release created. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | cc02c87..round 19 candidate | Infrastructure-only workflow, guard, test and register changes. No application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | U | 961f807 | GitHub checks partial; local repo unavailable; final integration still pending |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | 745be41 / 47285267283 / 144880310147 | Actual isolated SSH staging, atomic promotion and byte-identical rollback passed. Actual hosting atomicity and distinct application revision rollback remain outstanding. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |
















**Previous 69.75%; current 69.75%; +0.00 percentage points.** 42 verified, 3 unverified, 13 pending, 3 blocked. Next: inspect renderer and release guard qualification; integrate verified changes safely, then qualify native prerequisites, actual production host recovery, distinct update, signing and release controls. No acceptance criteria reduced.

## Round 19 supplemental qualification
Implementation 2223f40acb6857b00d3d8aab2edaa57d6904a315. [Draft release guard qualification 47294171265](https://github.com/marcusdhaynes/Seneternal/actions/runs/47294171265), job 144909532749 SUCCESS, five tests passed (empty exact draft, published release rejected, existing assets rejected, invalid tag/version/revision rejected, lightweight/annotated tag resolution and invalid/cyclic objects rejected); actual candidate YAML parsed and permission/dependency boundaries verified. Actual read-only release inventory count 0. No live draft or release assets uploaded; no actual native build or signature verification in this round; SEC-01b and SEC-02 remain P. Candidate release policy is not integrated into main; manual-only draft staging replaces published event in candidate and must be verified before adoption. High-density retry [47292599146](https://github.com/marcusdhaynes/Seneternal/actions/runs/47292599146): 144904337852 in_progress. Main cc02c87db9f738951ff61072ea05e5807bb33219 unchanged, no active run cancellation. Final 69.75%, 42 V, 3 U, 13 P, 3 B. No acceptance reductions.


## Round 20 — Completion Sprint A, reconciliation and batched qualification
Original master and continuous directives reread in full from user Library, plus new Final Acceleration directive. All 61 original acceptance rows and weights retained. Main cc02c87db9f738951ff61072ea05e5807bb33219, previous optimized 47286886964 all eight jobs passed, both live exact asset verification 07:20:08.383/07:20:18.139Z; 899 runner-s vs1215 (26.01%), commit-to-publication685.139 vs1037.908s (33.99%), no new successful production timing. Prior native package qualification and all six installer execution/checksums retained. No active previous jobs when new branch batch starts. Both rollback refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d verified unchanged.

High-density retry 47292599146/job144904337852 failed after ten actual transfers (697537.747ms stage), exact self/overview geometry, no focus input events; preflight timeout with frame gaps 19947.8,18999.2,7333ms etc, screenshot timed out. Evidence 15821256874 SHA256 96e9a2a5fc627f8fea4cecfb9c6c6ca7aee00428fd1da99e451b554b1279556a. Repeated full software-renderer session overload; no proven application defect or safe retry. Candidate starts separate fresh actual browser at same DPR2 after transfers with exact real post-transfer storageState, verifies unchanged game and DPR, uses original focus targets and single genuine gestures, retains original assertions and responsiveness preflight. Not evidence of uninterrupted long-session behavior; prior full continuous passes documented. Production DPR1 unchanged. Branch only.

Recovered real distinct older Pages artifact 15752210399 from failed historical publication 47156190961, revision 4f4826d771e4babb0099f821b98f3e3df3eccdb9. Actual ZIP 22689881 bytes SHA256 7d73efd22544fb95ecaf1d63754736d5b984297eef093654bdf99336ec019e97 verified against API, CRC clean; inner tar 32706560 bytes SHA256 1019cc88c5201be6838995b51b5299cc8c422d3465666311a57f8e5c4c896a53. Actual current indexed Pages 15818675990 from 47286886964 ZIP 22698492 bytes SHA256 cbc3e71d84feb4208b4bff74946f019ef7ee72e936d48ad3ba39f8cd10f2fb7c verified against API, CRC clean; inner tar 32727040 bytes SHA256 c8e77dd51c8d1b1763533004fd5ff070949efec952367a36ea6a8c3264368c07. Both 51 files, prior index-DhoJICMU.js SHA256 68d22668df5741781d120517f8a5ecd7de6785cdab8386e033e4c5a20bbe3d7c vs current index-DGYpkBbV.js 1481ed293a97b96e0ac01b460a8686a4d7adcd924a801344374780dccd35f294; same service worker SHA256 f1b944c3610f94e899ab16850128a3a85183a05e6c876835eb817765e1d2a2e2. Historical app source diff confirms actual source changes; no rollback checkpoint edited. New coordinated read-only batch downloads exact artifacts, verifies independent digests, runs existing rollback and cache harness on genuinely different revisions, preserves historical archive for 30 days before expiry, probes actual current and old public asset availability (prior failed release not evidence of prior live). No actual host write. Parallel SDK inventory captures actual Windows/macOS/Linux compiler/SDK identities without redundant native rebuild. Prior native image/Rust and Linux WebKit version from logs retained. Native trigger expands shared workspace inputs conservatively, no release policy adoption or speculative SDK pin.

Pages historical log 144430747586 confirms upload finalized/indexed then deployment created, terminal 'Deployment failed, try again later.' Reviewed immutable pinned deploy-pages source: deployment_failed is final, deployment_attempt_error is temporary and internally polled, service errors bounded by action. Cannot conclude actual transient root cause or safely blindly repeat POST. New Pages job preserves original first-attempt artifact name, uses unique run_attempt name for authorized failed-job rerun, validates exact numeric output artifact ID and name, passes same name to deploy action and retains current-main recheck. No production test yet. Admin alternatives: actual repo metadata returned admin=true, default main, public, Pages enabled; main protected=false, status enforcement off and no required checks; rulesets=[]; detailed protection 403, Pages/Actions permission/environment endpoint not permitted, external DreamHost identity/settings unavailable. Do not alter protections unilaterally. Release inventory empty; signing and platform-agnostic first asset selection remain limitations. Draft gate tests 47294171265 all five and structural audit passed; do not integrate unqualified draft policy or change distribution. No credentials, releases, user data, application sources/assets, paid capacity, or checkpoints altered.

### Remaining critical path (weighted gain, exact missing proof)
FAIL-02b 3.75pp and TEST-02 2pp: actual same-density renderer phase qualification and representative repeat, remaining wait audit. FAIL-02c 3.75pp: exact service-recovery proof, not terminal status alone; qualify attempt-specific artifact and safe current-revision rerun on authorized actual service failure. SPEED-05 2.5pp: conservative shared/native paths, measured safe compiler cache and dependency-aware execution; no gate skipping. RES-03a 2pp: actual native prerequisite/runner bounded recovery after npm proof. RES-03b 2pp and ROLLBACK-01c 1pp: actual distinct rollback staging and authorized production-host atomicity/transfer capability. TOOL-01b 1pp: explicit SDK selection and repeat native builds. QUEUE-01c 1.25pp: actual late-stale ordering proof using verified guard and serialized groups. ART-01c/e 2pp: approved actual releases/download/upgrade, first-asset application defect left untouched. WEB-02b 1.25pp: actual distinct artifact open-tab/cache retention plus production old chunks. SEC-01b/02 2pp: complete least privilege, actual signing/authorized draft stage and publication protection, no changes to release distribution without qualification. PRE-01d 1.25pp and REPORT-01b 1pp: complete configuration/build and final cross-gate audit after remaining work. AUD-02a/b 2.5pp and SEC-01c 1pp: external admin/hosting access and independently trusted SSH host public key. Exact 3.5pp currently B, additional release/application limitations remain pending. No N/A reclassification.

## Weighted acceptance ledger — round 20 — Sprint A
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 35efabf / 47292599146 / 144904337852; Sprint A candidate | Full DPR2 retry failed before focus input: ten transfers and expected camera settled; frame gaps up to 19947.8ms and no five consecutive responsive frames. Fresh separate DPR2 browser after transfer with exact persisted session game equality, same viewport/density, all original real clicks once; no timing override, no synthetic application state. Retry pending. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | P | 47156190961 / 144430747586; Sprint A candidate | Actual historical failure after artifact upload/index and creation: terminal deployment_failed (pinned deploy-pages source classifies final), not a demonstrated retryable status. No blind repeat POST. Candidate preserves first-attempt artifact name, gives manual failed-job rerun unique attempt-specific name and exact upload ID check, explicit same artifact_name for deploy, stale guard retained. Real service recovery and production rerun pending. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | cc02c87 / 47286886964; Sprint A candidate | Prior measured DPR1 optimization retained; native trigger now conservatively includes apps/packages, root package/config and native workflow so shared web changes cannot skip embedded native builds. High-density path correction retained. Compiler caching/dependency classifier and relevant build verification still pending. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | 35efabf / 47292599146; Sprint A candidate | Actual renderer sustained multi-second frame stalls after transfer, preflight alone failed. Separate fresh DPR2 process carries exact persisted post-transfer state; asserts state equality, original viewport and DPR and all three focus gestures. Does not prove continuous-session focus performance; prior successful continuous sessions retained; repeat pending. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 47292599205; Sprint A candidate | Four actual npm registry/cache cases verified, bounded Linux apt acquisition already used in successful build; SDK inventory captures native runner/compiler/SDK/prerequisite identities. Native prerequisite failure injection and runner recovery not yet established. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 47261464478 / 144801674941,144801675339,144801675314; Sprint A candidate | Actual prior runner images macos-26-arm64 20261130.0538.1, windows-2025-vs2026 20261129.326.1, ubuntu-22.04 20261129.378.1; Rust1.100.1 all, Linux WebKit2GTK 2.50.4-0ubuntu0.22.04.1. Three-platform SDK inventory active next; select compatible explicit SDK/runner labels and qualify locked builds, not claim pin based on inventory. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | aec61be / 47284365799; 745be41 / 47285267283 | Actual stale API negative and current API positive passed; both real current publication guards passed. Actual production overlap/late ordering still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47292599146; 47294171265; Sprint A candidate | Previous retry and release guard completed before single coherent branch push. Batch uses historical archives, no native rebuild or production publication. No active cancellation. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | P | de59ebc / 47286608525; round 19 candidate | Existing update fixture tests passed, platform-agnostic asset selection remains. Candidate stages draft only, no public release or actual upgrade. No application changes. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | cc02c87 / 47286886964 / 144890379115 | Actual public HTML/JS/SW matched exact latest artifact 15818222527 at 07:20:08.383Z; current main revision guard passed. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | cc02c87 / 47286886964 / 144890380509 | Actual public asset integrity matched revision at 07:20:18.139Z; both guards passed, artifacts 15816579538 and indexed 15818675990. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 47156190961 / 15752210399; 47286886964 / 15818675990; Sprint A candidate | Both actual Pages ZIPs independently downloaded, exact outer and inner checksums, distinct JS entry index-DhoJICMU vs index-DGYpkBbV, worker bytes identical. Prior built artifact was failed deployment, not known live. Existing staging browser harness and actual public old-asset probe using distinct archives, pending; real old published assets and DreamHost retention still outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | P | 2223f40 / 47294171265 / 144909532749 | Five tests and structural guard passed, actual release count zero; no draft upload, signing or public release. Candidate changes release trigger to explicit manual and not yet integrated; preserve distribution and coordinate actual gate before adoption. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | cc02c87..Sprint A candidate | Complete diff restricted to CI workflows, test harness and register; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both original rollback references independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | P | Sprint A candidate | Exact archive hashes validated locally; full candidate workflow/JS/config and relevant build qualification still required before integration. No production change. |

### Rollback and Regression Prevention (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | P | 47156190961 / 15752210399; 47286886964 / 15818675990; Sprint A candidate | Actual older and current distinct Pages artifacts confirmed; previous isolated SSH and filesystem drills passed but identical application bytes. Existing rollback drill now run on genuinely different artifact trees; actual production host atomicity still outstanding. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |

















**Previous 69.75%; current 69.75%; +0.00 percentage points.** 42 verified, 1 unverified, 15 pending, 3 blocked, 0 non-applicable. 15pp target not met at this checkpoint; actual distinct cache/rollback, renderer and SDK jobs require execution, external protections remain. No criteria reduced. Next harvest batch, correct failures, then safe integration and release/host qualification.


## Sprint A supplemental completed evidence
Candidate 82c9b1711bd895dcaa1c77bb2b228c50ca4de7e7. Five-file exact diff checked and non-forced branch update. [Batch 47296363172](https://github.com/marcusdhaynes/Seneternal/actions/runs/47296363172): sdk-inventory (windows-latest) 144916785951 success; sdk-inventory (ubuntu-22.04) 144916786220 success; distinct-pages 144916786367 in_progress; sdk-inventory (macos-latest) 144916786465 success. [High-density retry 47296363183](https://github.com/marcusdhaynes/Seneternal/actions/runs/47296363183): benchmark (2) 144916786382 in_progress. Actual remote distinct rollback evidence artifact 15822195769 downloaded and verified outer SHA256 c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, CRC clean, all six recovery assertions passed, distinctTree true. Prior tree 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4, current fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Independently reproduced locally with exact two downloaded archive hashes; seven assertions and identical tree digests, evidence SHA256 4e8f8975546778f12f3796bdd959047d499f6b968fa8ea896a1be3d48785522e. Remote actual stage+hash prior122.524ms/current104.142ms, atomic prior0.302ms/candidate0.161ms/rollback0.350ms. Historical archive preserved before expiry: 15822845474 SHA256 55d8b99131ce64b19eae5bfa6cedc9d505e1fd99f65ccaf8d43610e7481853ea, 32706698 bytes, 30-day retention. ROLLBACK-01c verified based on explicitly required non-destructive isolated drill and previous actual isolated SSH recovery, not production atomicity; RES-03b stays pending. Actual old archive was built on failed publication, not claimed known-live; original checkpoints unchanged. SDK inventory artifacts Windows15821218806, Linux15822067452, macOS15820619684; all three jobs success. Windows SDK10.0.26100.0 VS18.12.12412.261, macOS Xcode26.6 build17F113 SDK26.5 clang21.0.0, Linux GCC11.4.0 binutils2.38 WebKit2GTK candidate2.50.4-0ubuntu0.22.04.1. Same image versions as previous native successful builds; actual SDK pin/build pending. No new production deployment or paid service. No active run cancelled. Main remains cc02c87, last verified live revision.

## Weighted acceptance ledger — round 20 — Sprint A final
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 35efabf / 47292599146; 82c9b17 / 47296363183 | Prior high-density preflight failed after ten actual transfers; fresh renderer same DPR with exact persisted real game state qualification running. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | U | P | 47156190961 / 144430747586; Sprint A candidate | Actual historical failure after artifact upload/index and creation: terminal deployment_failed (pinned deploy-pages source classifies final), not a demonstrated retryable status. No blind repeat POST. Candidate preserves first-attempt artifact name, gives manual failed-job rerun unique attempt-specific name and exact upload ID check, explicit same artifact_name for deploy, stale guard retained. Real service recovery and production rerun pending. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | cc02c87 / 47286886964; Sprint A candidate | Prior measured DPR1 optimization retained; native trigger now conservatively includes apps/packages, root package/config and native workflow so shared web changes cannot skip embedded native builds. High-density path correction retained. Compiler caching/dependency classifier and relevant build verification still pending. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | 82c9b17 / 47296363183 | Corrected high-density separate focus phase pending. Original full suite assertions retained, fresh browser not continuous-session verification. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 47292599205; Sprint A candidate | Four actual npm registry/cache cases verified, bounded Linux apt acquisition already used in successful build; SDK inventory captures native runner/compiler/SDK/prerequisite identities. Native prerequisite failure injection and runner recovery not yet established. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 47261464478; 82c9b17 / 47296363172 / 144916785951,144916786220,144916786465 | All three actual SDK inventory jobs passed: Windows SDK 10.0.26100.0 VS18.12.12412.261; macOS Xcode26.6 build17F113, SDK26.5, Apple clang21.0.0; Linux GCC11.4.0, binutils2.38 and WebKit2GTK candidate2.50.4-0ubuntu0.22.04.1. Same runner image versions as prior successful builds. Inventory is not pin; explicit selection and repeat builds required. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | aec61be / 47284365799; 745be41 / 47285267283 | Actual stale API negative and current API positive passed; both real current publication guards passed. Actual production overlap/late ordering still outstanding. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47292599146; 47294171265; Sprint A candidate | Previous retry and release guard completed before single coherent branch push. Batch uses historical archives, no native rebuild or production publication. No active cancellation. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | P | de59ebc / 47286608525; round 19 candidate | Existing update fixture tests passed, platform-agnostic asset selection remains. Candidate stages draft only, no public release or actual upgrade. No application changes. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | cc02c87 / 47286886964 / 144890379115 | Actual public HTML/JS/SW matched exact latest artifact 15818222527 at 07:20:08.383Z; current main revision guard passed. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | cc02c87 / 47286886964 / 144890380509 | Actual public asset integrity matched revision at 07:20:18.139Z; both guards passed, artifacts 15816579538 and indexed 15818675990. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 82c9b17 / 47296363172 / 144916786367 | Distinct actual earlier and current Pages archives verified; rollback and historical archive preservation passed (15822845474). Actual distinct browser cache test and public asset evidence pending. Historical earlier build failed publication; no old actual live chunk proof. DreamHost production retention outstanding. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | P | 2223f40 / 47294171265 / 144909532749 | Five tests and structural guard passed, actual release count zero; no draft upload, signing or public release. Candidate changes release trigger to explicit manual and not yet integrated; preserve distribution and coordinate actual gate before adoption. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | cc02c87..Sprint A candidate | Complete diff restricted to CI workflows, test harness and register; no application source/assets. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both original rollback references independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | U | P | 82c9b17 / 47296363172 | Actual workflow parsed and all SDK inventory jobs passed; distinct archive/rollback steps passed. Full proposed Pages rerun, native SDK pin, and renderer qualification remain outstanding. No integration yet. |

### Rollback and Regression Prevention (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | P | V | 82c9b17 / 47296363172 / 144916786367; 47285267283 / 144880310147 | Actual distinct Pages artifact promotion and rollback drill passed all six checks, independent local reproduction passed seven checks with identical tree digests 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4 and fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Remote evidence 15822195769 verified ZIP digest c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, distinctTree true. Prior actual SSH isolated recovery passed. Explicit criterion is safe drill without affecting production data, now fulfilled. Actual production-host atomicity/transfer capability remains outstanding under RES-03b, not inferred. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |


















**Previous 69.75%; current 70.75%; +1.00 percentage points.** 43 verified, 1 unverified, 14 pending, 3 blocked, 0 non-applicable. 15pp target not met: actual browser, Pages retry, SDK pin/build, production-host, release and administrative evidence remain. Next harvest active batch and integrate only fully qualified changes; prioritize stale-order, real native prerequisites, platform/release and host protections. No acceptance criteria reduced.


## Round 22 — Break the verification/integration bottleneck
Round 21 did not persist its findings or make implementation progress. Reconcile now: Sprint A batch 47296363172 all four jobs SUCCESS, distinct Pages job 144916786367 passed all five actual cache checks, prior and current entry hashes differ, service worker bytes identical. Public current entry 200 exact SHA256 1481ed293a97b96e0ac01b460a8686a4d7adcd924a801344374780dccd35f294, prior entry 404 (never established as formerly live); no production old-chunk claim. Evidence 15821514611 SHA256 eda6027b86f9c0a6ec22ac4c32fc6fbf9c7e9d7c824a3ec30289a3351eab9d2e. High density 47296363183/144916786382 FAILED after ten transfers (705197.907ms transfer stage) and exact post-transfer restored game. Fresh renderer frame gap 14566ms and recurrent ~2633ms gaps, no focus inputs. Earlier same-process DPR2 and DPR1 succeeded, latest routine DPR1 full production 47286886964 all eight jobs success, live cc02c87, 899 runner-s, 685.139s publication vs1215/1037.908s baseline. Evidence high-density 15822794922 SHA256 30e787737c2e599a824c38894615c773615f0c28afca6b2443c02fdcd1b01f75. Stop successive speculative timing patches. Candidate controlled headed Chromium/Xvfb DPR2 test with original continuous-session real assertions, compare diagnostics; no proof until pass. Native explicit SDK selection and actual three-platform build, combined late-stale actual API and scheduler drill prepared independently. Separate already verified registry recovery tool/workflow and conservative high-density trigger correction plus authoritative register into main, leave unverified draft release, Pages attempt-specific change and renderer experiment off main until qualified. This prevents all-or-nothing integration. All 61 criteria unchanged. No source/assets, data, credentials, release policy, paid capacity or checkpoints changed. Original checkpoint refs 543b1881180bd8d5d71980db39e76ce623e4b5b1 and ed3ae6da21566417f49c37d07727914d7931548d independently verified unchanged.

## Weighted acceptance ledger — round 22 — convergence
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 82c9b17 / 47296363183 / 144916786382 | Ten transfers and exact real post-transfer game restoration in fresh DPR2 browser passed; even fresh renderer stalled 14.566s and repeatedly ~2.6s, preflight failed before focus input. Fresh process hypothesis insufficient. Next diagnostic uses same DPR2 original continuous-session assertions in headed Chromium via Xvfb to isolate headless rendering mode; no assertion weakening. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | P | P | 47156190961 / 144430747586; Sprint A candidate | Actual historical failure after artifact upload/index and creation: terminal deployment_failed (pinned deploy-pages source classifies final), not a demonstrated retryable status. No blind repeat POST. Candidate preserves first-attempt artifact name, gives manual failed-job rerun unique attempt-specific name and exact upload ID check, explicit same artifact_name for deploy, stale guard retained. Real service recovery and production rerun pending. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | cc02c87 / 47286886964; Sprint A candidate | Prior measured DPR1 optimization retained; native trigger now conservatively includes apps/packages, root package/config and native workflow so shared web changes cannot skip embedded native builds. High-density path correction retained. Compiler caching/dependency classifier and relevant build verification still pending. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | 82c9b17 / 47296363183 / 144916786382 | Fresh renderer stalled before input, no full repeat. Restore previously successful continuous-session harness for controlled headed renderer comparison; no new app behavior or retry. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 35efabf / 47292599205 / 144904338024 | Four real npm registry/cache cases passed, exact script and workflow promoted independently to main; native prerequisite/runner recovery still outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 82c9b17 / 47296363172; convergence candidate | Actual SDK inventory all three passed; explicit Xcode26.6 SDK26.5, Windows SDK10.0.26100.0, Linux GCC11.4/WebKit2GTK version checks prepared for actual native build qualification; pending. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | P | 745be41 / 47285267283; convergence candidate | Actual stale API rejection and serialization independently passed. Combined isolated late older job queues behind current marker publication, uses actual main API guard and verifies exact marker unchanged plus scheduler timestamps; actual execution pending. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47296363172; 47296363183; convergence | Both prior workflows complete. Separate verified registry/path filter integration from unqualified renderer/native/release changes. No ongoing run cancelled. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | P | de59ebc / 47286608525; round 19 candidate | Existing update fixture tests passed, platform-agnostic asset selection remains. Candidate stages draft only, no public release or actual upgrade. No application changes. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | cc02c87 / 47286886964 / 144890379115 | Actual public HTML/JS/SW matched exact latest artifact 15818222527 at 07:20:08.383Z; current main revision guard passed. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | cc02c87 / 47286886964 / 144890380509 | Actual public asset integrity matched revision at 07:20:18.139Z; both guards passed, artifacts 15816579538 and indexed 15818675990. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 82c9b17 / 47296363172 / 144916786367 | Actual distinct old/current Pages archives: all five cache checks passed including old open tab/entry and preference survival and offline render. Artifact 15821514611 SHA256 eda6027b86f9c0a6ec22ac4c32fc6fbf9c7e9d7c824a3ec30289a3351eab9d2e. Public current JS 200 exact checksum; historical JS 404, prior failed publication not known live. Actual old live production chunk retention still required. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | P | 2223f40 / 47294171265 / 144909532749 | Five tests and structural guard passed, actual release count zero; no draft upload, signing or public release. Candidate changes release trigger to explicit manual and not yet integrated; preserve distribution and coordinate actual gate before adoption. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | cc02c87..convergence | Only infrastructure and register changes; application code/assets unchanged. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | P | P | 82c9b17 / 47296363172; convergence | Distinct browser/rollback and SDK inventory passed; renderer failed; safe subset integration separated from unqualified changes. Final comprehensive gate pending. |

### Rollback and Regression Prevention (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | V | V | 82c9b17 / 47296363172 / 144916786367; 47285267283 / 144880310147 | Actual distinct Pages artifact promotion and rollback drill passed all six checks, independent local reproduction passed seven checks with identical tree digests 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4 and fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Remote evidence 15822195769 verified ZIP digest c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, distinctTree true. Prior actual SSH isolated recovery passed. Explicit criterion is safe drill without affecting production data, now fulfilled. Actual production-host atomicity/transfer capability remains outstanding under RES-03b, not inferred. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |



















**Previous 70.75%; current 70.75%; +0.00 percentage points.** 43 verified, 1 unverified, 14 pending, 3 blocked, 0 non-applicable. New tests pending; no premature credit. Next harvest native, combined stale ordering and renderer qualification independently; integrate only verified subsets; external admin/SSH/signing and real release/update gaps remain.


## Round 22 supplemental verified closure and active run handoff
Verified safe subset integrated into main via non-forced update 40744b32487d3353fc0ebefffd5c01cbbd25529d (four-file exact infrastructure diff: registry recovery script/workflow, high-density path correction, register). Main production [47302201347](https://github.com/marcusdhaynes/Seneternal/actions/runs/47302201347), shared qualification, relay and both builds passed at inspection; browser gates active, publication not yet verified. Last verified live cc02c87db9f738951ff61072ea05e5807bb33219. Separate candidate c8ef5ae533bd8a5244b4c6e185f269c43b24e218 has exactly five changed infrastructure files: native-qualification workflow, ci-native-sdk.ps1, tabletop benchmark workflow, browser smoke harness (only optional headful env), stale-order workflow. [47302289408](https://github.com/marcusdhaynes/Seneternal/actions/runs/47302289408) three native SDK builds active; [47302289966](https://github.com/marcusdhaynes/Seneternal/actions/runs/47302289966) DPR2 headed Xvfb test active, original continuous-session assertions retained. These do not trigger production. [47302289500](https://github.com/marcusdhaynes/Seneternal/actions/runs/47302289500) SUCCESS all three jobs. Actual scheduler newer 144936567099 started 08:59:06 completed 08:59:36; wait-active144936566567 success; older 144936651174 created08:59:14 while newer active, started08:59:40, completed08:59:58. Real API stale guard rejected c842b585335bf3315c90a40781370f77d70a85c9 against actual main40744b32487d3353fc0ebefffd5c01cbbd25529d at08:59:51.668Z; exact newer marker SHA unchanged; scheduler verifier passed. Evidence15823524549 SHA256 8e39b310ab956de8e2b71d063baaa29dab8a0c0de06250004c1da5a6e36d6b66; isolated current marker15825310665 SHA256 b4032e2d0411313fa7ab77d05742ab6706e134797ac6437a1981e2259276f9fe. Combined actual scheduler/guard evidence plus actual prior production guard passes closes QUEUE-01c; no intentional production fault. No application/credential/data/distribution/checkpoint change. No new paid capacity. No active cancellation. Latest supplemental authoritative register on convergence branch to avoid restarting production. Main integration of remaining candidates only after actual relevant runs pass.

## Weighted acceptance ledger — round 22 — convergence verified
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | P | 82c9b17 / 47296363183 / 144916786382 | Ten transfers and exact real post-transfer game restoration in fresh DPR2 browser passed; even fresh renderer stalled 14.566s and repeatedly ~2.6s, preflight failed before focus input. Fresh process hypothesis insufficient. Next diagnostic uses same DPR2 original continuous-session assertions in headed Chromium via Xvfb to isolate headless rendering mode; no assertion weakening. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | P | P | 47156190961 / 144430747586; Sprint A candidate | Actual historical failure after artifact upload/index and creation: terminal deployment_failed (pinned deploy-pages source classifies final), not a demonstrated retryable status. No blind repeat POST. Candidate preserves first-attempt artifact name, gives manual failed-job rerun unique attempt-specific name and exact upload ID check, explicit same artifact_name for deploy, stale guard retained. Real service recovery and production rerun pending. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | cc02c87 / 47286886964; Sprint A candidate | Prior measured DPR1 optimization retained; native trigger now conservatively includes apps/packages, root package/config and native workflow so shared web changes cannot skip embedded native builds. High-density path correction retained. Compiler caching/dependency classifier and relevant build verification still pending. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | 82c9b17 / 47296363183 / 144916786382 | Fresh renderer stalled before input, no full repeat. Restore previously successful continuous-session harness for controlled headed renderer comparison; no new app behavior or retry. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 35efabf / 47292599205 / 144904338024 | Four real npm registry/cache cases passed, exact script and workflow promoted independently to main; native prerequisite/runner recovery still outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | 82c9b17 / 47296363172; convergence candidate | Actual SDK inventory all three passed; explicit Xcode26.6 SDK26.5, Windows SDK10.0.26100.0, Linux GCC11.4/WebKit2GTK version checks prepared for actual native build qualification; pending. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 4/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | P | V | c8ef5ae / 47302289500 / 144936567099,144936651174; 47285267283; 47286886964 | Actual combined scheduler and revision guard drill passed: newer job 08:59:06–08:59:36Z; older queued 08:59:14Z, started 08:59:40Z, rejected c842b585 against real main 40744b3, isolated publication marker checksum unchanged. All three jobs passed; evidence 15823524549 SHA256 8e39b310ab956de8e2b71d063baaa29dab8a0c0de06250004c1da5a6e36d6b66. Production uses same guard and non-cancelling per-target concurrency, actual previous live guards and publication passed. No intentional real production fault or overlap. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47296363172; 47296363183; convergence | Both prior workflows complete. Separate verified registry/path filter integration from unqualified renderer/native/release changes. No ongoing run cancelled. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | P | de59ebc / 47286608525; round 19 candidate | Existing update fixture tests passed, platform-agnostic asset selection remains. Candidate stages draft only, no public release or actual upgrade. No application changes. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | cc02c87 / 47286886964 / 144890379115 | Actual public HTML/JS/SW matched exact latest artifact 15818222527 at 07:20:08.383Z; current main revision guard passed. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | cc02c87 / 47286886964 / 144890380509 | Actual public asset integrity matched revision at 07:20:18.139Z; both guards passed, artifacts 15816579538 and indexed 15818675990. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 82c9b17 / 47296363172 / 144916786367 | Actual distinct old/current Pages archives: all five cache checks passed including old open tab/entry and preference survival and offline render. Artifact 15821514611 SHA256 eda6027b86f9c0a6ec22ac4c32fc6fbf9c7e9d7c824a3ec30289a3351eab9d2e. Public current JS 200 exact checksum; historical JS 404, prior failed publication not known live. Actual old live production chunk retention still required. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | P | 2223f40 / 47294171265 / 144909532749 | Five tests and structural guard passed, actual release count zero; no draft upload, signing or public release. Candidate changes release trigger to explicit manual and not yet integrated; preserve distribution and coordinate actual gate before adoption. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | cc02c87..convergence | Only infrastructure and register changes; application code/assets unchanged. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both checkpoint refs reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | P | P | 82c9b17 / 47296363172; convergence | Distinct browser/rollback and SDK inventory passed; renderer failed; safe subset integration separated from unqualified changes. Final comprehensive gate pending. |

### Rollback and Regression Prevention (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | V | V | 82c9b17 / 47296363172 / 144916786367; 47285267283 / 144880310147 | Actual distinct Pages artifact promotion and rollback drill passed all six checks, independent local reproduction passed seven checks with identical tree digests 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4 and fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Remote evidence 15822195769 verified ZIP digest c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, distinctTree true. Prior actual SSH isolated recovery passed. Explicit criterion is safe drill without affecting production data, now fulfilled. Actual production-host atomicity/transfer capability remains outstanding under RES-03b, not inferred. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |




















**Previous 70.75%; current 72.00%; +1.25 percentage points.** 44 verified, 1 unverified, 13 pending, 3 blocked, 0 non-applicable. 15pp target not yet met; active native, renderer and production qualification, real host/release/admin gaps. Next harvest those runs, avoid all-or-nothing integration. No acceptance criteria reduced.


## Round 23 — harvest and promote under final execution directive
Previous candidate 36c5330ea3668ab5f7bb1ec7bf00f3ddeab850a1. Main 40744b32487d3353fc0ebefffd5c01cbbd25529d production 47302201347 all 8 SUCCESS; 931 unit, 13 infrastructure, audit zero. Exact public DreamHost09:04:01.768Z/Pages09:04:05.633Z, artifacts 15824611172/15824542619/indexed15823724672. Queue2–3s prepublication,2–5s publication, unit14s infra2s controls65s table272s relay9s builds21/22s, pack53.490/53.742ms, DreamHost transfer2s. Commit08:58:13Z to last public09:04:05.633Z=352.633s; total625 runner-s vs1215 baseline (48.56% observed reduction), 66.03% publication reduction; prior same-revision DPR comparison 63.54%, variable runners not causal attribution. DPR1 full265888.130ms, ten transfers242222.736ms, all three real focus gestures; evidence15824513571 SHA256 5147e75625a31a695cbc9e18fa92c03dee2e9779f9d58bb438b754a7580d8b3f.

DPR2 headed Xvfb c8ef5ae / 47302289966 /144936569395 SUCCESS all ten transfers, continuous-session original real own/opponent mat and opponent name focus, expected camera transforms and gold synchronization. Full1191799.514ms, transfer1038487.136ms, step1198s, runner1236s. Evidence15826985556 SHA256 eb926cb82c5bbfb517483976a5360565f8f0ea818a49a902d9be0385d2b8daa6. Headed mode is slower but succeeded where repeated headless modes stalled; adopt DPR2 headed on main, preserve routine DPR1 headless. No app change. Repeated headless timing/reset remedies prohibited without new evidence. Browser waits audit: all readiness via condition/timeout; deliberate 1300ms slow press is intentional scenario, not readiness; relay has explicit timeouts, cache/verify bounded conditions/backoff. Integrated repeat pending TEST-02. FAIL-02b V based on actual corrected full run. Native 47302289408 all three SUCCESS selected SDKs and raw lock: macOS144936566608 artifact15824543657 SHA256 5aabe4aa1d26f1e530c788b3ee725a850f5bff709a75daf6fda54a9a629686d8; Windows144936567015 artifact15825309014 SHA256 377f26e275b9a80e9d5abf47226aec82cf2c3ae614fff27f2ae5432149729f34; Linux144936567078 artifact15825645742 SHA256 34bdfa997292a231cb5b7af000a5a5faefc8458c32e134a20f97880e0fa5ca30. Build steps321/243/184s; exact Xcode26.6 SDK26.5, Windows SDK10.0.26100.0 actual cl14.52.37025, Linux GCC11.4/WebKit2GTK2.50.4. Promote exact qualified native qualification code, existing release path unchanged. TOOL-01b remains pending release-path/compiler pin. Actual former-live Pages checkpoint ed3ae6da run47238315935 success, job144723016832, artifact15790206783 downloaded independently, CRC clean ZIP SHA256 6b11e02e3a8c594819c8577b2b1e82f88adf0e9750f610493cf43d1012c8c00e, inner tar e7e92d976d2a5f860107258866c25776aefc8d3949568485f941a3b7822eebce, old JS index-C-dGDyYE.js (distinct), artifact expires Dec5 00:45:56Z. Need read-only actual old entry probe and preserve archive; no known historical production deletion assumed. Both original checkpoints independently reread unchanged. No app, data, security semantics, public release, distribution or paid-service changes. All previous runs completed before promotion.

### Finite closure queue (original task weights unchanged)
- FAIL-02c 3.75pp: prior terminal failure not transient; faithful pinned deployment action transient/terminal status test plus real artifact attempt-name upload/readback; actual integrated Pages path once qualified, no forced production outage.
- SPEED-05 2.5pp: conservative native shared paths implemented/qualified; safe compiler cache exact key and measured repeated build; checkout scope optimization; do not skip shared checks.
- TEST-02 2pp: integrated full headed DPR2 and representative DPR1 repeat; waits audit complete, only intentional hold retained.
- RES-03a 2pp: actual npm cases verified; native prerequisite acquisition recovery and runner recovery bounded/fail-closed drill; no actual outage demand.
- RES-03b 2pp: isolated actual SSH recovery passed; production direct rsync does not implement entire staging/symlink mechanism, authorized host capability/identity necessary for atomicity; no destructive test.
- TOOL-01b 1pp: native SDK build proof complete; exact MSVC compiler selection and release workflow SDK selection need qualification without changing release channel.
- WEB-02b 1.25pp: distinct browser update and user data checks complete; real previous published archive recovered; actual old asset retention probe and production-equivalent policy.
- SEC-01b 1pp: verified candidate native permission tests; preserve release channel, scope write to publish only; real integrated permission gate.
- ART-01c 1pp: six installer digests/execution verified; public release/download needs authorized release, not publish just for test.
- ART-01e 1pp B APPLICATION CHANGE REQUIRED: platform-agnostic first-asset updater; separate authorization minimal platform selection fix and actual public upgrade/retention.
- SEC-02 1pp B: signing identities and authorized release protection/staging needed; no secret in chat.
- AUD-02a/b 2.5pp B: previously denied detailed GitHub admin/Pages/Actions/host/release settings; no repeated denied queries, owner review required.
- SEC-01c 1pp B: independently verified DreamHost SSH host key, owner must configure trusted known_hosts via GitHub secret/provider evidence; do not trust network scan.
- PRE-01d 1.25pp and REPORT-01b 1pp: final integrated relevant configuration/build and comprehensive repeat audit depend on preceding tasks.

## Weighted acceptance ledger — round 23 — harvest and promote
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | c8ef5ae / 47302289966 / 144936569395; 40744b3 / 47302201347 | Headed Chromium Xvfb DPR2 continuous-session original full suite passed ten transfers and all three genuine CANVAS focus gestures, no reset, timing override or retries. Prior headless stalls classified as renderer environment; routine DPR1 actual integrated production passed again. Promote qualified headed mode for DPR2; no application change. Integrated repeat pending under TEST-02. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | P | P | 47156190961 / 144430747586; Sprint A candidate | Actual historical failure after artifact upload/index and creation: terminal deployment_failed (pinned deploy-pages source classifies final), not a demonstrated retryable status. No blind repeat POST. Candidate preserves first-attempt artifact name, gives manual failed-job rerun unique attempt-specific name and exact upload ID check, explicit same artifact_name for deploy, stale guard retained. Real service recovery and production rerun pending. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | 40744b3 / 47302201347; c8ef5ae / 47302289408 | Latest optimized production runner625s vs1215s, commit-to-publication352.633s vs1037.908s; same app source, variable hosted runners. Conservative native shared-app paths qualified. Compiler cache not yet measured; checkout optimization pending. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | c8ef5ae / 47302289966; 40744b3 / 47302201347 | Full headed DPR2 continuous suite and routine DPR1 passed. Reviewed browser, relay, public verifier and cache wait sites: bounded readiness predicates/transport deadlines; sole 1300ms sleep deliberately exercises long press behavior, not arbitrary readiness. Integrated headed repeat pending; no endless retries. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 35efabf / 47292599205 / 144904338024 | Four real npm registry/cache cases passed, exact script and workflow promoted independently to main; native prerequisite/runner recovery still outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c8ef5ae / 47302289408 / 144936566608,144936567015,144936567078 | All three actual locked native builds passed selected Xcode26.6 SDK26.5, Windows SDK10.0.26100.0 (actual MSVC14.52.37025), Linux GCC11.4/WebKit2GTK exact version; all archived native bundles and raw lock checks passed. Candidate qualified for native qualification path; existing published-release workflow still floating SDK/compiler; exact compiler selection and release path scope outstanding. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 4/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | V | V | c8ef5ae / 47302289500 / 144936567099,144936651174; 47285267283; 47286886964 | Actual combined scheduler and revision guard drill passed: newer job 08:59:06–08:59:36Z; older queued 08:59:14Z, started 08:59:40Z, rejected c842b585 against real main 40744b3, isolated publication marker checksum unchanged. All three jobs passed; evidence 15823524549 SHA256 8e39b310ab956de8e2b71d063baaa29dab8a0c0de06250004c1da5a6e36d6b66. Production uses same guard and non-cancelling per-target concurrency, actual previous live guards and publication passed. No intentional real production fault or overlap. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47302201347; 47302289408; 47302289966; 47302289500 | All prior active jobs completed before promotion; no cancellation. No repeated rebuild merely for artifacts. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | B | de59ebc / 47286608525 / 144884680233; 47294171265 | APPLICATION CHANGE REQUIRED: existing update checker selects first release asset irrespective of OS, fixture demonstrates actual behavior. No public native releases. Correct platform asset selection and actual upgrade require separate authorization and authorized release. Do not modify app under directive. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | 40744b3 / 47302201347 / 144938914847 | Actual exact DreamHost public HTML/JS/SW verification at09:04:01.768Z, current guard passed, artifact15824611172. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | 40744b3 / 47302201347 / 144938917446 | Actual exact Pages public HTML/JS/SW verification at09:04:05.633Z, both guards passed, artifact15824542619/indexed15823724672. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | 82c9b17 / 47296363172; ed3ae6da / 47238315935 / 15790206783 | Existing actual distinct browser update passed five checks; independently retrieved confirmed formerly published checkpoint archive, outer ZIP SHA256 6b11e02e3a8c594819c8577b2b1e82f88adf0e9750f610493cf43d1012c8c00e, CRC clean, inner tar e7e92d976d2a5f860107258866c25776aefc8d3949568485f941a3b7822eebce, old actual entry index-C-dGDyYE.js differs from current index-DGYpkBbV.js. Actual old-live retention probe and policy needed, not inferred. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | B | 2223f40 / 47294171265 | Actual empty release inventory, draft guard candidate passed five tests but unqualified policy not adopted. Signing identities/configuration and authorization for real release staging/publication missing. Owner must establish signing settings and authorize real release; never request credentials in chat. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 40744b3..c8ef5ae; integration | Candidate diff restricted to CI workflow/test tooling and register; application source/assets unchanged. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both original checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | P | P | c8ef5ae / 47302289408; 47302289966; 40744b3 / 47302201347 | Qualified independent native and headed renderer changes ready for promotion; integrated qualification required. Full final diff and remaining gaps pending. |

### Rollback and Regression Prevention (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | V | V | 82c9b17 / 47296363172 / 144916786367; 47285267283 / 144880310147 | Actual distinct Pages artifact promotion and rollback drill passed all six checks, independent local reproduction passed seven checks with identical tree digests 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4 and fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Remote evidence 15822195769 verified ZIP digest c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, distinctTree true. Prior actual SSH isolated recovery passed. Explicit criterion is safe drill without affecting production data, now fulfilled. Actual production-host atomicity/transfer capability remains outstanding under RES-03b, not inferred. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |





















**Previous 72.00%; current 75.75%; +3.75 percentage points.** 45 verified, 1 unverified, 10 pending, 5 blocked, 0 non-applicable. Blocked weight 5.50pp, conditional ceiling 94.50% (not achieved). No arbitrary quota; continue finite queue. No acceptance criteria reduced.


## Round 23 supplemental: completed Pages recovery and confirmed real former-live asset defect
Main ab047d59d94cfe4294f5d9296533af0ff63234da promoted via non-forced update after exact six-file infrastructure-only diff. [47309605951](https://github.com/marcusdhaynes/Seneternal/actions/runs/47309605951) 5/6 prepublication jobs passed, table144961266787 active; [47309606056](https://github.com/marcusdhaynes/Seneternal/actions/runs/47309606056) Windows144961266587 passed, Linux144961266114 and macOS144961266386 active; [47309606061](https://github.com/marcusdhaynes/Seneternal/actions/runs/47309606061) headed DPR2 repeat144961265853 active. No active cancellation. [Pages recovery 47310010159](https://github.com/marcusdhaynes/Seneternal/actions/runs/47310010159) job144962650194 SUCCESS at candidate f0cfc7780ca44db0619620311c68ca01dd8862a0. Actual immutable deploy-pages code exercised via controlled transport adapter: temporary status +503 -> success, one creation request; terminal failure and permission error fail closed without duplicate POST; three503 -> abort and cancel pending operation. Actual upload-pages-artifact generated first id15828726122 and attempt-2 id15827854245, real API exact identity checks passed; wrong ID negative rejected. Evidence15827794146 SHA256 d02bc008f1dc45aafa9d877a861ab34b2b9a6b06b037ea40205bc77659a45a8c. Close FAIL-02c based on faithful isolated reproduction and existing actual production Pages successful verification; do not force outage. Candidate Pages rerun fix qualified but not promoted while main publication active. Actual known previously published Pages JS index-C-dGDyYE.js expected SHA256 bc96b1ed7055d44c125d6cbbcda0813e4a22e193f4c42fbd778a80173772f2f2 returned HTTP404; older artifact genuinely published in successful run47238315935. Preserve prior archive15828498152 SHA256 12a1fe17e8f4bc63d5a00fe3a0e9e8c5ba35174f4e07d2291443a56c57d9d3d8. WEB-02b production retention now a confirmed gap, not merely missing evidence. Next implement safe retention of verified content-hashed historical published assets with no overwrite of current build, then qualify production exact old asset readback. No application changes or production fault injection. Last confirmed live40744b32487d3353fc0ebefffd5c01cbbd25529d.

## Weighted acceptance ledger — round 23 — harvest and promote verified
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 4/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | c8ef5ae / 47302289966 / 144936569395; 40744b3 / 47302201347 | Headed Chromium Xvfb DPR2 continuous-session original full suite passed ten transfers and all three genuine CANVAS focus gestures, no reset, timing override or retries. Prior headless stalls classified as renderer environment; routine DPR1 actual integrated production passed again. Promote qualified headed mode for DPR2; no application change. Integrated repeat pending under TEST-02. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | P | V | f0cfc77 / 47310010159 / 144962650194; 47156190961 / 144430747586 | Exact immutable production deploy-pages source executed with controlled transport responses: temporary deployment_attempt_error + HTTP503 recovered with one POST, terminal failure and permission failure rejected without repeat POST, repeated 503 bounded and cancelled. Actual GitHub Pages artifact action uploaded first and attempt-2 names, exact IDs 15828726122 and 15827854245 verified by production guard, wrong ID rejected. Evidence15827794146 SHA256 d02bc008f1dc45aafa9d877a861ab34b2b9a6b06b037ea40205bc77659a45a8c. Faithful isolated recovery proof satisfies criterion, actual production outage not forced. Candidate attempt-name improvement awaits safe promotion after active main publication. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | 40744b3 / 47302201347; c8ef5ae / 47302289408 | Latest optimized production runner625s vs1215s, commit-to-publication352.633s vs1037.908s; same app source, variable hosted runners. Conservative native shared-app paths qualified. Compiler cache not yet measured; checkout optimization pending. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | c8ef5ae / 47302289966; 40744b3 / 47302201347 | Full headed DPR2 continuous suite and routine DPR1 passed. Reviewed browser, relay, public verifier and cache wait sites: bounded readiness predicates/transport deadlines; sole 1300ms sleep deliberately exercises long press behavior, not arbitrary readiness. Integrated headed repeat pending; no endless retries. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 35efabf / 47292599205 / 144904338024 | Four real npm registry/cache cases passed, exact script and workflow promoted independently to main; native prerequisite/runner recovery still outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c8ef5ae / 47302289408 / 144936566608,144936567015,144936567078 | All three actual locked native builds passed selected Xcode26.6 SDK26.5, Windows SDK10.0.26100.0 (actual MSVC14.52.37025), Linux GCC11.4/WebKit2GTK exact version; all archived native bundles and raw lock checks passed. Candidate qualified for native qualification path; existing published-release workflow still floating SDK/compiler; exact compiler selection and release path scope outstanding. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 4/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | V | V | c8ef5ae / 47302289500 / 144936567099,144936651174; 47285267283; 47286886964 | Actual combined scheduler and revision guard drill passed: newer job 08:59:06–08:59:36Z; older queued 08:59:14Z, started 08:59:40Z, rejected c842b585 against real main 40744b3, isolated publication marker checksum unchanged. All three jobs passed; evidence 15823524549 SHA256 8e39b310ab956de8e2b71d063baaa29dab8a0c0de06250004c1da5a6e36d6b66. Production uses same guard and non-cancelling per-target concurrency, actual previous live guards and publication passed. No intentional real production fault or overlap. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47309605951; 47309606056; 47309606061; 47310010159 | Safe subset integrated only after preceding runs complete. Independent Pages candidate drill completed while current main production/native/high-density jobs active; no cancellation or supersession. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | B | de59ebc / 47286608525 / 144884680233; 47294171265 | APPLICATION CHANGE REQUIRED: existing update checker selects first release asset irrespective of OS, fixture demonstrates actual behavior. No public native releases. Correct platform asset selection and actual upgrade require separate authorization and authorized release. Do not modify app under directive. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | 40744b3 / 47302201347 / 144938914847 | Actual exact DreamHost public HTML/JS/SW verification at09:04:01.768Z, current guard passed, artifact15824611172. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | 40744b3 / 47302201347 / 144938917446 | Actual exact Pages public HTML/JS/SW verification at09:04:05.633Z, both guards passed, artifact15824542619/indexed15823724672. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | ed3ae6da / 47238315935 / 15790206783; f0cfc77 / 47310010159 / 144962650194 | Actual former-live distinct entry index-C-dGDyYE.js SHA256 bc96b1ed7055d44c125d6cbbcda0813e4a22e193f4c42fbd778a80173772f2f2 returned public HTTP404; confirmed Pages old chunk retention gap. Archived known live build preserved in artifact15828498152 SHA256 12a1fe17e8f4bc63d5a00fe3a0e9e8c5ba35174f4e07d2291443a56c57d9d3d8, 30-day retention. Prior actual staged distinct-browser proof retained. Production retention policy and verified old asset fetch needed. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | B | 2223f40 / 47294171265 | Actual empty release inventory, draft guard candidate passed five tests but unqualified policy not adopted. Signing identities/configuration and authorization for real release staging/publication missing. Owner must establish signing settings and authorize real release; never request credentials in chat. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | 40744b3..c8ef5ae; integration | Candidate diff restricted to CI workflow/test tooling and register; application source/assets unchanged. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both original checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | P | P | c8ef5ae / 47302289408; 47302289966; 40744b3 / 47302201347 | Qualified independent native and headed renderer changes ready for promotion; integrated qualification required. Full final diff and remaining gaps pending. |

### Rollback and Regression Prevention (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | V | V | 82c9b17 / 47296363172 / 144916786367; 47285267283 / 144880310147 | Actual distinct Pages artifact promotion and rollback drill passed all six checks, independent local reproduction passed seven checks with identical tree digests 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4 and fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Remote evidence 15822195769 verified ZIP digest c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, distinctTree true. Prior actual SSH isolated recovery passed. Explicit criterion is safe drill without affecting production data, now fulfilled. Actual production-host atomicity/transfer capability remains outstanding under RES-03b, not inferred. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |






















**Previous 72.00%; current 79.50%; +7.50 percentage points.** 46 verified, 1 unverified, 9 pending, 5 blocked, 0 non-applicable. External/application blocked weight 5.50pp; conditional ceiling 94.50% not achieved. No acceptance criteria reduced.


## Round 23 supplemental integration gate
Main ab047d59d94cfe4294f5d9296533af0ff63234da [production 47309605951](https://github.com/marcusdhaynes/Seneternal/actions/runs/47309605951) SUCCESS all eight jobs, exact DreamHost09:57:26.269Z and Pages09:57:44.203614Z; artifacts DreamHost15828023511, Pages15828960242/indexed15828652463. Head09:45:57Z to last live707.204s; runner1105s, queue3–4s prepublication and3–5s publication, unit15s infra1s controls68s table613s relay94s builds21/29s, DreamHost rsync3s. Prior optimized production625s/352.633s vs older1215/1037.908s; hosted contention varies, no causal new acceleration. [Native 47309606056](https://github.com/marcusdhaynes/Seneternal/actions/runs/47309606056) all three SUCCESS; actual SDK repeat main: macOS144961266386 artifact15829020724 SHA256 ee3518e90e6d903917c9aafa0191caad9a4ba64b2756b687ad6a54a6929bd246, Windows144961266587 artifact15828498549 SHA256 63e1e37ed4a6595c56eb9b56c8dd3c2cf4adad0c9c46ceb4a7272b7954606949, Linux144961266114 artifact15827149461 SHA256 e9729734a920ef0e6a3d73d0aa4d7aa0e5aedaccadb61d2d37f61b0eebe0f678. Existing public release path scope remains open. Headed DPR2 repeat47309606061/144961265853 active, independent; no cancellation.

Candidate dfa00fe3ddc9c8caadac810830e0ca93dd8a8faa [47311202339](https://github.com/marcusdhaynes/Seneternal/actions/runs/47311202339) SUCCESS both jobs. Retention144966704715 actually downloaded verified current and former-live tar archives, preserved exact current shell, retained24 prior hashed assets, 67 manifest entries; two consecutive isolated publications verified exact manifest and all24 retained digests; second carried old entry from prior manifest; corrupt prior bytes, conflicting hash names and unsafe manifest rejected. Evidence15828612162 SHA256 67b8da2e20a0b6aae02a60667784d3e8974586ec63cf63fd2d6b60c9369cf171. Recovery144966705082 repeated pinned-action and real indexing guards, evidence15828882062. Candidate retains previous hashed assets only, never overwrites current, same-origin SHA256 manifest, cap512MiB/5000 entries fails closed rather than silently dropping files; bootstrap uses exact verified current shell and preserved known-live archive. New CI-only manifest path, existing URLs, app sources/security/data unchanged. Production first actual retention publication/readback pending. Promote qualified Pages subset via non-forced main update only after complete prior production. Keep high-density separate. No new paid capacity.

## Weighted acceptance ledger — round 23 — integrated evidence
Each subtask has equal weight inside its category; only V earns credit. V=verified, U=unverified, P=pending qualification, B=blocked. Same 61 acceptance criteria and denominators as round 3. Previous status is round 19 current status; no scope reductions.

### Comprehensive Infrastructure Audit (5%) — 2/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| AUD-01a | High | Inventory four original workflows and manifests | V | V | 7592a9e / 47242501134 | All workflows and package/Tauri manifests inspected |
| AUD-01b | High | Classify recent failed, cancelled and successful jobs from actual logs | V | V | 7592a9e / 47242501295 | Historical selector, Vite reload, Pages service and cancellation evidence |
| AUD-02a | High | Verify repository permissions, branch protections and Pages settings | B | B | Sprint A actual repo and branch API | Repository public, default main, has_pages=true, effective returned admin/maintain/push/pull permissions true; main protected=false, enforcement off and no required contexts; rulesets=[]; detailed branch protection 403, Pages/settings/actions permissions/environment endpoints disallowed. Admin-level review and required protection decision remain external. |
| AUD-02b | High | Verify native release history, signing, external host configuration | B | B | 47294171265 / 144909532749; Sprint A API | Actual releases list empty; external host configuration, signing identities and administrative release protections inaccessible. Native SDK inventory batch pending. |

### Root-Cause Failure Resolution (15%) — 4/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| FAIL-01a | Critical | Fix strict canvas locator and pass all actual focus assertions | V | V | aec61be / 47284365799; 47284365723; cc02c87 / 47286886964 | Strict canvas locator and all genuine focus assertions passed again in mandatory optimized production; prior both-density full pass. Independent DPR2 timing failure tracked under FAIL-02b and TEST-02. |
| FAIL-02a | High | Classify prior failures and retain regression coverage | V | V | 7592a9e / 47242501134 | Logs and actual unit/controls/relay checks retained |
| FAIL-02b | High | Resolve all new deterministic infrastructure failures | P | V | c8ef5ae / 47302289966 / 144936569395; 40744b3 / 47302201347 | Headed Chromium Xvfb DPR2 continuous-session original full suite passed ten transfers and all three genuine CANVAS focus gestures, no reset, timing override or retries. Prior headless stalls classified as renderer environment; routine DPR1 actual integrated production passed again. Promote qualified headed mode for DPR2; no application change. Integrated repeat pending under TEST-02. |
| FAIL-02c | High | Handle transient Pages service failure safely, demonstrate recovery | P | V | dfa00fe / 47311202339 / 144966705082; f0cfc77 / 47310010159 | Pinned action transient/terminal/permission/retry-limit and actual distinct artifact indexing guard repeated success. Qualified Pages recovery candidate ready for promotion, no production outage induced. |

### Build Speed Optimization (15%) — 5/6 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SPEED-01 | High | Execute shared unit/type/security and relay checks once per revision | V | V | 7592a9e / 47249198425 | Qualify and relay jobs succeeded once |
| SPEED-02 | High | Run independent browser shards without losing any assertions | V | V | 0752472 / 47256499738 | Both independent browser jobs passed, including all ten tabletop transfers and three real focus gestures, with original assertions retained. |
| SPEED-03 | High | Compile each distinct target once, retain revision artifacts | V | V | 7592a9e / 47249198425 | Both build jobs passed; publication reuse tracked separately |
| SPEED-04 | High | Verify content-keyed caching and cold/warm install/build benchmark | V | V | 0cc6ee7 / 47253858461 | Completed controlled benchmark; same flags/cache, cold install 4051ms, warm 3400ms; builds 24058/24154ms and 23490/23817ms; both output manifests identical; content-keyed npm cache configured and run successful. Warm build not faster. |
| SPEED-05 | Medium | Dependency-aware execution; safe incremental/compiler cache and checkout optimization | P | P | ab047d5 / 47309605951; 40744b3 / 47302201347; 47309606056 | Latest integrated production 1105 runner-s, 707.204s commit-to-public verification, prior 625/352.633; original comparable DPR2 baseline1215/1037.908. Variable runner and relay contention; no new causal speed gain. Explicit native builds repeated; conservative shared paths qualified. Compiler cache and checkout scope outstanding. |
| REPORT-01a | High | Measure queue, test, package, deploy, total publication and runner consumption comparably | V | V | aec61be / 47284365799; cc02c87 / 47286886964; 47284365723; 47253858461 | Comparable successful full production runs with same application source, full assertions and distinct CI density: queue 51–156 vs2–3s; publication queue3–5 vs3–4s; cold/warm install4.051/3.400s and build23.774/23.986s benchmark; unit14/15s infra2/2s controls72/57s table806/609s relay8/8s build21/24s each pack52.644/58.220 vs66.609/66.297ms, DreamHost3/2s Pages6/6s; commit-to-last-live1037.908 vs685.139s; total runner1215 vs899s. Observed changes not solely attributable to DPR; separate same-revision full comparison passed previously. |

### Independent Platform Qualification (10%) — 5/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PLATFORM-01a | High | Separate web build targets and relevant shared qualification prerequisites | V | V | 7592a9e / 47249198425 | Independent build jobs both succeeded; publication isolation tracked separately |
| PLATFORM-01b | High | Demonstrate independent publication and shared gate enforcement | V | V | e50f154 / 47270901401 / 144833143198; 47261464451; 47252608535 | Actual GitHub needs graph verifier passed all eight outcomes: wrong Pages SHA rejected, valid DreamHost artifact and synthetic publish succeeded, Pages skipped; shared failure skipped both. Prior real dual publication and shared gate failure evidence retained. No actual hosting fault injection. |
| PLATFORM-02w | High | Qualify actual Windows installer and compatibility | V | V | 0b3204a / 47258052984; 129a0eb / 47260492984 / 144798447974 | Actual x64 MSI installed, launched visible Seneternal window, uninstalled; NSIS installed and launched visible window. Five-second survival passed; evidence 15805394489. Runner scope Windows Server 2025; broader OS/signing/public release not inferred. |
| PLATFORM-02m | High | Qualify actual macOS installer and compatibility | V | V | 0b3204a / 47258052984; 8c1dd14 / 47259687950 / 144795780272 | Actual ARM64 DMG verified, mounted read-only, app copied, executable launched, visible 1024x674 CoreGraphics window and five-second survival passed on macos-latest. Evidence 15806140915. No broader architecture, signing or OS coverage inferred. |
| PLATFORM-02l | High | Qualify actual Linux installer and compatibility | V | V | c842b58 / 47261464478; 47259687950 / 144795780024; 8db1c9b / 47268120954 / 144823733193 | Actual DEB and AppImage extraction-run passed previously; latest RPM SHA256 247de764277685774461124f3ef65359a032c93a42190305d82ef2230ac16467 installed through DNF on Fedora 43 image digest f01112b9a1f1d0504ad962d9adfa401425033f8ab067e0a821904ebdde5b8ca5, unprivileged native window and five-second survival passed. Evidence 15809592920. Scope tested distributions/package formats; FUSE, portals and broader distribution compatibility not inferred. |

### Test Reliability and Coverage (10%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TEST-01a | High | All existing unit/type tests pass without assertion reduction | V | V | 7592a9e / 47249198425 | 931 tests + TypeScript |
| TEST-01b | High | Controls, deck resize and actual Lua browser tests pass | V | V | 7592a9e / 47249198425 | Controls job 144760238759 |
| TEST-01c | High | Live relay, ten hand transfers and Play 00 semantics pass | V | V | 7592a9e / 47249198425 | Relay 144760238917 |
| TEST-01d | High | Full tabletop pointer and focus tests pass | V | V | cc02c87 / 47286886964 / 144885607348 | Mandatory full optimized tabletop passed all ten transfers and three genuine focus gestures, previous full DPR2/DPR1 both passed. Independent high-density repeat timing failure tracked separately. |
| TEST-02 | Medium | Audit all remaining fragile waits, repeat representative qualification | P | P | c8ef5ae / 47302289966; 40744b3 / 47302201347 | Full headed DPR2 continuous suite and routine DPR1 passed. Reviewed browser, relay, public verifier and cache wait sites: bounded readiness predicates/transport deadlines; sole 1300ms sleep deliberately exercises long press behavior, not arbitrary readiness. Integrated headed repeat pending; no endless retries. |

### Infrastructure Resilience and Recovery (10%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| RES-01a | High | Test bounded network retry and reject deterministic HTTP failures | V | V | 9bf9a56 / 47251297263 | Job 144767393221 verified transient 503 retry, deterministic 404 rejection and stale asset rejection. |
| RES-02a | High | Verify archive round trip, target/revision mismatch and corruption rejection | V | V | 9bf9a56 / 47251297263 | Job 144767393221 passed both archive round-trip, mismatch, corruption, missing asset and wrong target tests. |
| RES-02b | High | Prove indexed Pages artifact and bounded publication verification | V | V | 0752472 / 47256499738 / 144791314475 | Pages artifact indexed, stale checks passed, deployment and bounded actual public asset verification succeeded. |
| RES-03a | Medium | Registry/cache/runner/native prerequisites bounded recovery | P | P | 35efabf / 47292599205 / 144904338024 | Four real npm registry/cache cases passed, exact script and workflow promoted independently to main; native prerequisite/runner recovery still outstanding. |
| RES-03b | High | Recover SSH/DNS/transfer failures without partial publication | P | P | 745be41 / 47285267283 / 144880310147 | Real isolated OpenSSH and rsync passed strict trusted key, wrong-key rejection, bounded connection/DNS failures, interrupted transfer preserving prior tree, retry full SHA verification, protected synthetic old asset, atomic promotion and exact rollback. Evidence 15816839511. Production deploy still uses direct rsync; actual host applicability not proven. |

### Dependency and Toolchain Stability (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| TOOL-01a | High | Pin Node and web actions to tested immutable versions | V | V | 7592a9e / 47249198425 | Pinned workflow ran successfully |
| TOOL-02a | High | Recover exact npm lock and prove npm ci, audit, tests and checksum | V | V | 961f807 / 47249992851 | Jobs 144762974361 and 144763331958 success; SHA verified |
| TOOL-02b | High | Enforce committed npm lock on main and repeated qualification | V | V | c842b58 / 47261464451 / 144801675767; 0752472 / 47256499738 | Second full main qualification and both publications passed; committed npm lock enforced, 931 unit, 8 infra, typecheck, audit zero. Repeated full gate criterion met. |
| TOOL-01b | High | Pin native action and compiler/SDK, verify native builds | P | P | c8ef5ae / 47302289408; ab047d5 / 47309606056 | All three explicit SDK native qualification builds repeated successfully on integrated main: macOS144961266386 artifact15829020724, Windows144961266587 artifact15828498549, Linux144961266114 artifact15827149461. Existing native public release workflow still independently uses floating compiler/SDK; exact MSVC selection and release-path pin remain. |
| TOOL-02c | High | Verify Cargo lock consistency across platforms and commit safe lock | V | V | c842b58 / 47261464478 / 144801675339,144801675314,144801674941 | Main contains exact audited lock; all three pinned builds passed raw unfiltered Git blob equality before and after locked compilation. Historical Windows CRLF corrected and regression tests passed. |

### Queue and Concurrency Management (5%) — 4/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| QUEUE-01a | High | Prove superseded development cancellation is safe | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub job concurrency: original dev 05:17:39–05:18:08 cancelled after 29s; replacement 05:18:15–05:18:18 success; verifier passed. Same cancel-in-progress semantics as production qualifying jobs; no actual production cancelled. Evidence 15811467990. |
| QUEUE-01b | Critical | Never interrupt active production publication | V | V | 97c3963 / 47272753818 / 144839841270 | Actual isolated GitHub groups with cancel-in-progress false: first simulated publication 05:17:47–05:19:07 success, second 05:19:10–05:19:13 success; no overlap, verifier passed. Real publication jobs use same serialization, no deliberate production interruption. |
| QUEUE-01c | Critical | Reject stale revision before publication and prevent late overwrite | V | V | c8ef5ae / 47302289500 / 144936567099,144936651174; 47285267283; 47286886964 | Actual combined scheduler and revision guard drill passed: newer job 08:59:06–08:59:36Z; older queued 08:59:14Z, started 08:59:40Z, rejected c842b585 against real main 40744b3, isolated publication marker checksum unchanged. All three jobs passed; evidence 15823524549 SHA256 8e39b310ab956de8e2b71d063baaa29dab8a0c0de06250004c1da5a6e36d6b66. Production uses same guard and non-cancelling per-target concurrency, actual previous live guards and publication passed. No intentional real production fault or overlap. |
| QUEUE-01d | High | Avoid restarting running production qualification for independent work | V | V | 47309605951; 47309606056; 47309606061; 47311202339 | Production and native repeat completed before Pages subset promotion; separate headed benchmark active and unaffected. No cancellation or redundant native build caused by Pages-only change. |

### Artifact and Release Management (5%) — 3/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ART-01a | High | Revision-bound target artifacts uploaded and indexed | V | V | 7592a9e / 47249198425 | Artifacts 15798290471 and 15798560799 |
| ART-01b | Critical | Integrity-verified retrieval, target mismatch/corruption rejection | V | V | 7592a9e / 47249198425; 9bf9a56 / 47251297263 | Downloaded both actual artifact ZIPs, verified GitHub SHA256, inner tar manifest checksum and expected files; fault-injection mismatch/corruption tests passed. |
| ART-01c | High | Native installer package naming, checksum, accessibility and release format | P | P | de59ebc / 47286608525; round 19 candidate | Six existing actual installer checksums verified; candidate builds exact revision and stages all six plus SHA256SUMS and qualification.json on existing empty draft after qualification. No real release staging/public download or signing verified. |
| ART-01d | High | Durable known checkpoint artifact and checksum | V | V | 543b188 / 47242501205 | Archived Pages build SHA and checkpoint refs preserved |
| ART-01e | High | Verify update mechanisms, retention and published release assets | P | B | de59ebc / 47286608525 / 144884680233; 47294171265 | APPLICATION CHANGE REQUIRED: existing update checker selects first release asset irrespective of OS, fixture demonstrates actual behavior. No public native releases. Correct platform asset selection and actual upgrade require separate authorization and authorized release. Do not modify app under directive. |

### Live Deployment and Cache Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| LIVE-01a | Critical | Verify intended custom-domain revision and actual assets | V | V | ab047d5 / 47309605951 / 144967132465 | Exact public DreamHost HTML/JS/SW and revision guard passed 09:57:26.269Z, artifact15828023511 SHA256 dc65400c6925453abed368032fb3bf5a5d9dccf443b6f668540858d4600db30b. |
| LIVE-01b | Critical | Verify intended Pages revision and actual assets | V | V | ab047d5 / 47309605951 / 144967134597 | Exact public Pages HTML/JS/SW and both guards passed 09:57:44.203614Z, artifact15828960242 and indexed15828652463. |
| WEB-02a | High | Verify service worker/cache invalidation and offline behavior | V | V | c216714 / 47272625282 / 144838647341,144838647566; e50f154 / 47270901293 | Both integrated cache jobs repeated successful actual offline tests, artifact 15811906593 and 15812501106; still same earlier/current bytes, distinct update tracked separately. |
| WEB-02b | High | Verify old open tabs, old chunks and user data preservation after update | P | P | dfa00fe / 47311202339 / 144966704715 | Actual previously published and current archives tested with production retention candidate: 24 old hashed assets retained, 67 manifest entries; two isolated consecutive publications exact manifest and 24 old digests verified; corruption, collision and traversal rejected. Evidence15828612162 SHA256 67b8da2e20a0b6aae02a60667784d3e8974586ec63cf63fd2d6b60c9369cf171. Actual prior public old entry 404 confirmed; promote candidate, require live retained asset verification. DreamHost receiver protect verified in prior isolated SSH drill, no live old distinct DreamHost archive readback. |

### Security and Permission Integrity (5%) — 2/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| SEC-01a | High | Run dependency audit without suppressing findings | V | V | 7592a9e / 47249198425 | 0 vulnerabilities; repeated in lock validation |
| SEC-01b | High | Least privilege workflow and named secret scoping | P | P | 2223f40 / 47294171265 / 144909532749 | Five release guard tests and YAML permission audit passed; candidate read-only build, explicit gated draft staging only. Main still old workflow; actual admin and staging policy not yet qualified. |
| SEC-01c | Critical | Validate SSH host identity using independently trusted key | B | B | 745be41 / 47285267283 | Strict SSH with independently generated local key passed and wrong key rejected. Production DreamHost identity independently trusted key remains unavailable; production SSH unchanged. |
| SEC-02 | High | Verify native signing and release protections; no publication without qualification | P | B | 2223f40 / 47294171265 | Actual empty release inventory, draft guard candidate passed five tests but unqualified policy not adopted. Signing identities/configuration and authorization for real release staging/publication missing. Owner must establish signing settings and authorize real release; never request credentials in chat. |
| SEC-01d | High | No credentials/data exposed or new paid services added by diff | V | V | 7592a9e | Infrastructure-only changes, public standard runners |

### Application Preservation Verification (5%) — 3/4 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| PRE-01a | Critical | Compare baseline and infrastructure diff; zero source/assets/behavior modifications | V | V | ab047d5..dfa00fe | Qualified Pages recovery/retention diff restricted to workflows, CI scripts and completion register; protected source/assets unchanged; publication retains only verified formerly published hashed files and adds CI metadata manifest. |
| PRE-01b | Critical | No database/account/preference/security changes by infrastructure work | V | V | 7592a9e | No backend or production-data writes; only CI checks in test rooms |
| PRE-01c | Critical | Checkpoint branches match exact original SHAs | V | V | 543b188 / ed3ae6da | Both original checkpoint refs independently reread unchanged. |
| PRE-01d | High | Validate full proposed syntax/config/dependencies and relevant builds before final integration | P | P | 47309605951; 47309606056; 47311202339 | Full production and three native repeats passed. Pages isolated recovery and two-generation retention passed. Actual integrated Pages retention readback and high density repeat still required; final gate pending. |

### Rollback and Regression Prevention (5%) — 4/5 verified
| ID | Priority | Acceptance criterion | Previous | Current | Commit / run | Evidence / blocker |
|---|---|---|---|---|---|---|
| ROLLBACK-01a | Critical | Preserve immutable checkpoint identities and existing production deployment | V | V | 543b188 / ed3ae6da | Both refs preserved; no production rollback |
| ROLLBACK-01b | High | Recover checkpoint build artifact and match backend code | V | V | 543b188 / 47242501205 | Prior archive and version 10 engine verified |
| ROLLBACK-01c | Critical | Demonstrate safe publication and rollback drill without affecting production data | V | V | 82c9b17 / 47296363172 / 144916786367; 47285267283 / 144880310147 | Actual distinct Pages artifact promotion and rollback drill passed all six checks, independent local reproduction passed seven checks with identical tree digests 53abe926fffabf4f0cabd644ea0c3f2a8988996cc13956cd15be495c7ed88bd4 and fa7120d0b27b8c2ed7d4636fb1f52f7ab20dda83b0608fef4103cbc6f5edd266. Remote evidence 15822195769 verified ZIP digest c2d12d0aca8aa06dbe901a2c3316210bada104584ff3c6c673c462053909796e, distinctTree true. Prior actual SSH isolated recovery passed. Explicit criterion is safe drill without affecting production data, now fulfilled. Actual production-host atomicity/transfer capability remains outstanding under RES-03b, not inferred. |
| PREVENT-01 | High | Maintain durable per-failure regression evidence and completion register | V | V | 7592a9e | Register maintained and failure-specific test preserved |
| REPORT-01b | Critical | Final complete audit, repeat qualification, all applicable gates verified | U | U | 7592a9e | Outstanding items cannot be marked complete |























**Previous 72.00%; current 79.50%; +7.50 percentage points.** 46 verified, 1 unverified, 9 pending, 5 blocked, 0 non-applicable. Blocked weight 5.50pp; conditional ceiling 94.50% not achieved. No acceptance criteria reduced.
