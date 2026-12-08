mod commands;
mod logging;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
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
        .expect("error while running Universal USB Boot Creator");
}
