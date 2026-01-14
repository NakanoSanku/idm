use std::sync::Arc;

use parking_lot::{Mutex, RwLock};
use tauri::Manager;

mod commands;
mod config;
mod database;
mod download;
mod error;

use config::ConfigManager;
use database::Database;
use download::DownloadManager;

pub struct AppState {
    pub db: Arc<Mutex<Database>>,
    pub config: Arc<RwLock<ConfigManager>>,
    pub manager: Arc<RwLock<Option<Arc<DownloadManager>>>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to get app data dir");

            std::fs::create_dir_all(&app_data_dir).expect("Failed to create app data dir");

            let db_path = app_data_dir.join("downloads.db");
            let db = Database::new(&db_path).expect("Failed to initialize database");

            let config_path = app_data_dir.join("settings.json");
            let config_manager = ConfigManager::new(&config_path);
            let settings = config_manager.get_settings().clone();

            let db = Arc::new(Mutex::new(db));
            let config = Arc::new(RwLock::new(config_manager));

            let state = AppState {
                db: db.clone(),
                config: config.clone(),
                manager: Arc::new(RwLock::new(None)),
            };

            app.manage(state);

            let app_handle = app.handle().clone();
            let state = app.state::<AppState>();
            let manager = Arc::new(DownloadManager::new(
                db,
                Arc::new(RwLock::new(settings)),
                app_handle,
            ));

            // Restore incomplete downloads (mark downloading tasks as paused)
            let rt = tokio::runtime::Runtime::new().unwrap();
            rt.block_on(async {
                if let Err(e) = manager.restore_downloads().await {
                    eprintln!("Failed to restore downloads: {}", e);
                }
            });

            *state.manager.write() = Some(manager);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::add_download,
            commands::pause_download,
            commands::resume_download,
            commands::cancel_download,
            commands::delete_download,
            commands::get_downloads,
            commands::fetch_url_info_cmd,
            commands::get_settings,
            commands::update_settings,
            commands::open_file,
            commands::open_folder,
            commands::select_folder,
            commands::clear_completed,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
