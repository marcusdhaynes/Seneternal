// Windows native shell only, injected once by the Rust startup page-load hook.
(() => {
  'use strict';
  try {
    const started = performance.now();
    const localBlank = () => {
      try {
        return window === window.top &&
          location.href === 'http://tauri.localhost/' &&
          location.origin === 'http://tauri.localhost' &&
          document.readyState === 'complete' &&
          !!document.body &&
          document.body.childElementCount === 0 &&
          typeof document.body.textContent === 'string' &&
          document.body.textContent.trim() === '' &&
          !document.getElementById('root') &&
          document.scripts.length === 0;
      } catch { return false; }
    };
    if (!Number.isFinite(started) || !localBlank()) return;
    let consumed = false;
    setTimeout(() => {
      if (consumed) return;
      consumed = true;
      try {
        const elapsed = performance.now() - started;
        if (!Number.isFinite(elapsed) || elapsed < 450 || elapsed > 3000 || !localBlank()) return;
        // Fixed same-document ordinary reload; no cache, SW or storage changes.
        console.info('Seneternal Windows blank-shell recovery: one reload');
        location.reload();
      } catch { /* Fail closed. */ }
    }, 500);
  } catch { /* Fail closed. */ }
})();
