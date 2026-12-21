# Seneternal SUR uniform container (additive sur/**, web untouched)
Live-read 2026-12-21: marcusdhaynes/Seneternal HEAD 8c71924, no sur/ on main.
Android applicationId `app.seneternal.tabletop` (existing identity), desktop `app.seneternal.tabletop`.
Derived from CI-green Pheme shell + file chooser/media permissions. Bundle =
prepare.sh web build minus sw.js, schema-2, pin somniel-sur-2026-1, unsigned in CI.
Manifest PROPOSED https://marcusdhaynes.github.io/Seneternal/sur/stable.json (not live).
Icon is a PLACEHOLDER solid PNG - replace with app icon before release.
iOS/TV/console: not staged here (Pheme iOS health/canonical TODO; TV leanback on).
Desktop health/rollback TODO inherited from Pheme. Unsigned artifacts only;
existing keystore signing is a separate approved step. versionCode=commit count
(verify > installed, esp. Tauri-generated).
## Native loss / honesty
Tauri Rust is EMPTY shell (lib.rs verified) - no native feature loss on desktop/Android in principle. Risks: PixiJS/Three/Wasmoon WASM+WebGL in Android WebView/WebKitGTK untested, gamepad unbuilt, sourcemaps dropped, Supabase sync unchanged (SUR adds no polling), content packs not implemented.
## Ship gate
PREREQ sync fix live+2-player test (Supabase grace Jan 17 2027); Tauri-generated versionCode check; WebGL device test

Live check: Supabase relay/project absolute URLs + publishable key in source (public by design); VITE_SENETERNAL_WS_URL optional. SW registration in prod code -> container serves no-op sw.js.
