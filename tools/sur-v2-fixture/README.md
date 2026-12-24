# Isolated Seneternal v2 and room polling candidate
Base: main 3e81c11359596f5ea40bd3fbce37e960ee6eb436; comparison branch
sur-containers 6c32bc4f108fc29923da53d8541675bfd58c4729.
No production key, native APK, app or service deployment, credential access,
or database/Edge Function change is part of this candidate.

The existing Android package is app.seneternal.tabletop. Legacy SUR uses
http://tauri.localhost and its established shared key and namespace; no changes
to that package identity, signing cert, web origin, slot directory, or legacy
pin are made here. The legacy Android loader grants same-origin microphone
access only after an explicit native permission dialog, and offers a user
file chooser. Updating same-origin JS would inherit those capabilities.
Therefore the fixture models a *separate* per-app pin/feed, with only the
existing exact-name raster PWA icons; it is neither the shared production
manifest format nor an implemented native runtime. It cannot deliver executable
app features. Require a full native trust/bridge review, actual decoder tests,
strict manifest schema shared with central signer, isolated slot persistence
and byte-verified delta fixtures, origin/redirect restrictions, actual
foreground cancellation, signature verification, rollback, and preserved
permissions/storage on an exact publisher-signed APK before broader content
can qualify. No legacy pin or public key copy into a successor.

A test imports actual RoomConnection, substitutes local toy HTTPS, Realtime
socket and a virtual clock, and uses actual core applyCommand. Baseline only
uses 125 ms when two or more players are online and Realtime is unavailable;
with Realtime it uses 250 ms; solo currently uses 750 ms. Candidate increases
solo with confirmed Realtime subscription to 2000 ms (theoretical zero-latency
steady polling 80→30 requests/min, 62.5% less). Wake immediately restores
the authoritative update; a socket loss forces an immediate HTTPS sync, then
busy room fallback is unchanged. Closing aborts active poll and clears timers;
one existing deliberate leave request remains. App backgrounding during live
game or voice must not be conflated with close, and is not changed.
No production measurements or data are used. The mock server is not the
actual hosted Supabase service. The server also returns ephemeral motion,
voice signals, presence, and social updates; dropped broadcasts with a socket
that still appears open, spectator and voice behavior, real two-player
interaction, and heartbeat/presence must be qualified on a separate synthetic
hosted test before considering a promotion. No changes to the backend JWT
setting, deployment workflow or shared Supabase project are warranted.

Run node --test tools/sur-v2-fixture/*.test.mjs. This is a test-only branch;
no production merge or publishing is authorized by the fixture.
