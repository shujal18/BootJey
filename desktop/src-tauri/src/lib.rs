mod commands;
mod elevation;
mod logging;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    request_elevation();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(AppState::default())
        .setup(|app| {
            logging::append(
                app.handle(),
                "INFO",
                &format!(
                    "Application started: version={} platform={} elevated={}",
                    app.package_info().version,
                    std::env::consts::OS,
                    bootjey_core::is_elevated()
                ),
            );
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            commands::list_devices,
            commands::inspect_image,
            commands::validate_write,
            commands::write_image,
            commands::cancel_write,
            commands::read_logs,
            commands::clear_logs,
        ])
        .run(tauri::generate_context!())
        .expect("error while running BootJey");
}

/// Asks the operating system for the privileges needed to write raw devices.
///
/// Windows handles this through the executable manifest (UAC before `main`).
/// On macOS and Linux the app starts a privileged copy of itself and exits. If
/// elevation is declined the app keeps running unprivileged, and the UI explains
/// why writes are unavailable.
fn request_elevation() {
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    {
        // Development builds run from `target/debug`; prompting for root on every
        // `tauri dev` is noisy and can leave root-owned build artefacts. Set
        // BOOTJEY_FORCE_ELEVATION=1 to exercise the real path while developing.
        if cfg!(debug_assertions) && std::env::var_os("BOOTJEY_FORCE_ELEVATION").is_none() {
            return;
        }
        if bootjey_core::is_elevated() || elevation::already_attempted() {
            return;
        }
        match elevation::relaunch() {
            elevation::Outcome::Relaunched => std::process::exit(0),
            elevation::Outcome::Unavailable(reason) => {
                eprintln!(
                    "BootJey: administrator rights were not granted ({reason}); \
                     running without them, writes will be blocked"
                );
            }
        }
    }
}
