mod commands;
mod models;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(commands::AppState::default());

    // Development-only: lets coding agents inspect and drive the running app.
    // Never register this bridge in a release build.
    #[cfg(debug_assertions)]
    let builder = builder.plugin(
        tauri_plugin_mcp_bridge::Builder::new()
            .bind_address("127.0.0.1")
            .build(),
    );

    builder
        .invoke_handler(tauri::generate_handler![
            commands::file::open_file,
            commands::file::save_file,
            commands::file::open_directory,
            commands::file::check_file_status,
            commands::file::get_path_kind,
            commands::app::get_app_version,
            commands::app::get_app_name,
            commands::app::get_dev_startup_target,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
