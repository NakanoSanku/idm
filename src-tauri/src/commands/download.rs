use std::path::PathBuf;
use std::sync::Arc;

use tauri::State;
use tauri_plugin_opener::OpenerExt;

use crate::download::{DownloadManager, DownloadTask, UrlInfo};
use crate::AppState;

fn get_manager(state: &State<'_, AppState>) -> Result<Arc<DownloadManager>, String> {
    state.manager.read()
        .clone()
        .ok_or_else(|| "Manager not initialized".to_string())
}

#[tauri::command]
pub async fn add_download(
    state: State<'_, AppState>,
    url: String,
    save_path: Option<String>,
    file_name: Option<String>,
) -> Result<String, String> {
    let manager = get_manager(&state)?;
    manager.add_download(url, save_path, file_name).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn pause_download(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let manager = get_manager(&state)?;
    manager.pause_download(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn resume_download(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let manager = get_manager(&state)?;
    manager.resume_download(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn cancel_download(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let manager = get_manager(&state)?;
    manager.cancel_download(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn delete_download(
    state: State<'_, AppState>,
    id: String,
    delete_file: bool,
) -> Result<(), String> {
    let manager = get_manager(&state)?;
    manager.delete_download(&id, delete_file).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_downloads(state: State<'_, AppState>) -> Result<Vec<DownloadTask>, String> {
    let db = state.db.lock();
    crate::database::queries::get_all_downloads(db.conn())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn fetch_url_info_cmd(url: String) -> Result<UrlInfo, String> {
    crate::download::fetch_url_info(&url)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn open_file(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    let task = {
        let db = state.db.lock();
        crate::database::queries::get_download(db.conn(), &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Task not found: {}", id))?
    };
    
    let file_path = PathBuf::from(&task.save_path).join(&task.file_name);
    app.opener().open_path(file_path.to_string_lossy(), None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn open_folder(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    let task = {
        let db = state.db.lock();
        crate::database::queries::get_download(db.conn(), &id)
            .map_err(|e| e.to_string())?
            .ok_or_else(|| format!("Task not found: {}", id))?
    };
    
    app.opener().open_path(&task.save_path, None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn clear_completed(state: State<'_, AppState>) -> Result<u32, String> {
    let db = state.db.lock();
    let downloads = crate::database::queries::get_all_downloads(db.conn())
        .map_err(|e| e.to_string())?;
    
    let mut count = 0;
    for download in downloads {
        if download.status == crate::download::task::DownloadStatus::Completed 
            || download.status == crate::download::task::DownloadStatus::Cancelled
            || download.status == crate::download::task::DownloadStatus::Failed {
            crate::database::queries::delete_download(db.conn(), &download.id)
                .map_err(|e| e.to_string())?;
            count += 1;
        }
    }
    
    Ok(count)
}
