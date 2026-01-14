use tauri::State;
use tauri_plugin_dialog::DialogExt;

use crate::config::Settings;
use crate::AppState;

#[tauri::command]
pub async fn get_settings(state: State<'_, AppState>) -> Result<Settings, String> {
    let config = state.config.read();
    Ok(config.get_settings().clone())
}

#[tauri::command]
pub async fn update_settings(
    state: State<'_, AppState>,
    settings: Settings,
) -> Result<(), String> {
    let mut config = state.config.write();
    config.update_settings(settings)
}

#[tauri::command]
pub async fn select_folder(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let folder = app.dialog()
        .file()
        .set_title("Select Download Folder")
        .blocking_pick_folder();
    
    Ok(folder.map(|p| p.as_path().map(|path| path.to_string_lossy().to_string())).flatten())
}
