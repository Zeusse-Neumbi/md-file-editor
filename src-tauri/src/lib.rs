mod commands;
mod models;

#[cfg(test)]
mod test_support;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(commands::AppState::default())
        .setup(|app| {
            use tauri::Manager;

            if let Ok(path) = app.path().app_data_dir() {
                let _ = app.state::<commands::AppState>().set_app_data_dir(path);
            }
            Ok(())
        });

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
