import { defineConfig } from 'vite';
export default defineConfig({
  // GitHub Pages project paths use the repository's canonical casing.
  // This repository is `Seneternal`, NOT `seneternal`; the wrong case makes
  // JavaScript/CSS chunks return 404 and leaves the page completely blank.
  base: process.env.GITHUB_PAGES === 'true' ? '/Seneternal/' : '/',
  // Lua runs in a worker which is first loaded on demand. Prebundle its
  // dependency at startup, otherwise Vite discovers it on first import and
  // reloads the entire deck builder while the validation is in flight.
  optimizeDeps: { include: ['wasmoon'] },
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  build: { target: 'es2022', sourcemap: process.env.TAURI_ENV_PLATFORM !== 'android', chunkSizeWarningLimit: 1100 }
});
