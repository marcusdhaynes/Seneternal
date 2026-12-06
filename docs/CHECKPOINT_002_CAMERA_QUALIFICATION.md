# Checkpoint 002 and perspective camera qualification

## Immutable rollback anchor

- Display name: Checkpoint 002
- Branch: checkpoint/002 (do not move this branch)
- Exact source commit: 55171d27fa1aa8228a00d9310b4521579ddebbf1
- Verification at creation: main and checkpoint/002 had zero file changes,
  zero ahead commits and zero behind commits.
- Scope: Git-tracked source, assets, configuration and dependency locks.
  External database data, secrets, independently stored release artifacts
  and uncommitted files are outside this source checkpoint.
- Restore procedure: restore the exact source tree from this commit as a
  new rollback commit on main, run the repository's normal qualification
  and deployment, and verify the deployed source and build. Do not move
  the checkpoint branch or overwrite unrelated user data.

## Camera work

The feature branch contains an experimental independent Three.js renderer,
a fixed angled view, free orbit and the unchanged overhead renderer. One
gold dock button cycles modes; Escape returns to overhead. The 3D chunk is
lazy-loaded and rendering is invalidation-driven. It uses shared geometry
and simple materials, DOM artwork to preserve image-provider compatibility,
conservative hand/deck filtering, and existing authoritative MOVE commands
for eligible public cards. Overhead input and regular ticker are suspended
while the adapter is active; the original game and seat remain mounted.

## Release gates — not yet qualified

- TypeScript, build and existing core tests must be green on this exact
  feature commit. Browser smoke test must cover loading, switching,
  context loss, resizing, touch and keyboard.
- Verify card artwork, private hand/deck redaction, stack depth,
  multi-selection, snapping, all special pockets, card tabs and hover,
  held-hand transfers, drawers, dice/coin physics and remote live motion.
- Match the existing custom materials, mat artwork, all opponent layouts,
  gold control styles and screen-space UI.
- Measure idle render rate, CPU/GPU usage, memory, input latency and
  frame times on desktop, integrated graphics and mobile with large decks.
- Production publication remains gated by the repository CI. Source integration does not imply release qualification. No
  measured FPS, memory or full interaction-parity claim is made.

## Integration follow-up

The existing overhead renderer remains the default. Its canvas is preserved in place during camera switching; keyboard handling is disabled in that renderer while suspended. A separate real-browser camera suite is now included in the normal CI matrix, without removing any prior gate. It checks the original canvas identity, current view, unchanged game state, idle rendering, and orbit input. The earlier branch revision passed core/type checks and both web builds, but its hand-flight browser suite timed out waiting for an existing hand lock. New revision results must be verified independently. Full gameplay parity and measured performance are not yet established.
