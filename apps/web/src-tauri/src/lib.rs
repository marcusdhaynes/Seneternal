#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "windows")]
    let builder = builder.on_page_load(|webview, payload| {
        use std::sync::atomic::{AtomicBool, Ordering};
        use tauri::webview::PageLoadEvent;
        // Native startup only: consume one inspection opportunity per process.
        // Never arm on an external, different, child or non-initial app URL.
        static STARTUP_CHECKED: AtomicBool = AtomicBool::new(false);
        if webview.label() != "main"
            || payload.url().as_str() != "http://tauri.localhost/"
            || !matches!(payload.event(), PageLoadEvent::Finished)
            || STARTUP_CHECKED.swap(true, Ordering::AcqRel)
        {
            return;
        }
        // Fixed app-owned script, with origin and document checks repeated
        // inside the actual top-level document. No data or storage access.
        let _ = webview.eval(include_str!("windows_startup_recovery.js"));
    });
    builder
        .run(tauri::generate_context!())
        .expect("Unable to start Seneternal");
}
