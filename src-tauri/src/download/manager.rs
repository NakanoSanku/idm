use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};

use chrono::Utc;
use futures::stream::{self, StreamExt};
use parking_lot::{Mutex, RwLock};
use reqwest::header::RANGE;
use tauri::{AppHandle, Emitter};
use tauri_plugin_notification::NotificationExt;
use tokio::fs::{File, OpenOptions};
use tokio::io::{AsyncSeekExt, AsyncWriteExt, SeekFrom};
use tokio::sync::watch;
use tokio::task::JoinHandle;
use uuid::Uuid;

use crate::config::Settings;
use crate::database::{queries, Database};
use crate::download::chunk::{calculate_chunks, Chunk, ChunkStatus};
use crate::download::http::fetch_url_info;
use crate::download::task::{DownloadStatus, DownloadTask, FileCategory};
use crate::error::DownloadError;

fn build_client(config: &Settings) -> reqwest::Client {
    let mut builder = reqwest::Client::builder()
        .timeout(Duration::from_secs(30))
        .connect_timeout(Duration::from_secs(10));
    
    if let Some(proxy_config) = &config.proxy {
        if proxy_config.enabled {
            let proxy_url = if proxy_config.proxy_type == "socks5" {
                format!("socks5://{}:{}", proxy_config.host, proxy_config.port)
            } else {
                format!("http://{}:{}", proxy_config.host, proxy_config.port)
            };
            
            if let Ok(mut proxy) = reqwest::Proxy::all(&proxy_url) {
                if let (Some(username), Some(password)) = (&proxy_config.username, &proxy_config.password) {
                    if !username.is_empty() {
                        proxy = proxy.basic_auth(username, password);
                    }
                }
                builder = builder.proxy(proxy);
            }
        }
    }
    
    builder.build().unwrap_or_else(|_| reqwest::Client::new())
}

fn resolve_filename_conflict(save_path: &str, file_name: &str) -> String {
    let base_path = PathBuf::from(save_path);
    let original_path = base_path.join(file_name);
    
    if !original_path.exists() && !base_path.join(format!("{}.part", file_name)).exists() {
        return file_name.to_string();
    }
    
    let (name, ext) = if let Some(pos) = file_name.rfind('.') {
        (&file_name[..pos], &file_name[pos..])
    } else {
        (file_name, "")
    };
    
    for i in 1..=999 {
        let new_name = format!("{}({}){}", name, i, ext);
        let new_path = base_path.join(&new_name);
        if !new_path.exists() && !base_path.join(format!("{}.part", &new_name)).exists() {
            return new_name;
        }
    }
    
    format!("{}_{}{}", name, Uuid::new_v4(), ext)
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct ProgressPayload {
    pub task_id: String,
    pub downloaded_size: u64,
    pub total_size: Option<u64>,
    pub speed: u64,
    pub eta: Option<u64>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct StatusPayload {
    pub task_id: String,
    pub status: DownloadStatus,
    pub error_message: Option<String>,
}

pub struct TaskHandle {
    pub handle: JoinHandle<()>,
    pub cancel_tx: watch::Sender<bool>,
}

pub struct DownloadManager {
    pub db: Arc<Mutex<Database>>,
    pub config: Arc<RwLock<Settings>>,
    pub active_tasks: Arc<Mutex<HashMap<String, TaskHandle>>>,
    pub app_handle: AppHandle,
}

impl DownloadManager {
    pub fn new(
        db: Arc<Mutex<Database>>,
        config: Arc<RwLock<Settings>>,
        app_handle: AppHandle,
    ) -> Self {
        Self {
            db,
            config,
            active_tasks: Arc::new(Mutex::new(HashMap::new())),
            app_handle,
        }
    }

    pub async fn add_download(
        &self,
        url: String,
        save_path: Option<String>,
        file_name: Option<String>,
    ) -> Result<String, DownloadError> {
        let url_info = fetch_url_info(&url).await?;
        
        let file_name = file_name.unwrap_or(url_info.file_name);
        let save_path = save_path.unwrap_or_else(|| {
            self.config.read().default_save_path.clone()
        });
        let file_name = resolve_filename_conflict(&save_path, &file_name);
        
        let extension = file_name.rsplit('.').next().unwrap_or("");
        let category = FileCategory::from_extension(extension);
        
        let task = DownloadTask {
            id: Uuid::new_v4().to_string(),
            url: url.clone(),
            file_name,
            save_path,
            total_size: url_info.total_size,
            downloaded_size: 0,
            status: DownloadStatus::Pending,
            category,
            created_at: Utc::now(),
            completed_at: None,
            error_message: None,
            speed: 0,
            eta: None,
        };
        
        {
            let db = self.db.lock();
            queries::insert_download(db.conn(), &task)?;
            
            if url_info.supports_range && url_info.total_size.is_some() {
                let num_connections = self.config.read().connections_per_task;
                let chunks = calculate_chunks(url_info.total_size.unwrap(), num_connections);
                for (i, (start, end)) in chunks.iter().enumerate() {
                    let chunk = Chunk {
                        id: None,
                        download_id: task.id.clone(),
                        chunk_index: i as u32,
                        start_byte: *start,
                        end_byte: *end,
                        downloaded: 0,
                        status: ChunkStatus::Pending,
                    };
                    queries::insert_chunk(db.conn(), &chunk)?;
                }
            }
        }
        
        let task_id = task.id.clone();
        self.start_download(task, url_info.supports_range).await?;
        
        Ok(task_id)
    }

    async fn start_download(&self, task: DownloadTask, supports_range: bool) -> Result<(), DownloadError> {
        let (cancel_tx, cancel_rx) = watch::channel(false);
        
        let db = self.db.clone();
        let app_handle = self.app_handle.clone();
        let config = self.config.clone();
        let task_id = task.id.clone();
        let task_id_for_status = task_id.clone();
        
        let handle = tokio::spawn(async move {
            let result = if supports_range && task.total_size.is_some() {
                Self::download_chunked(db.clone(), app_handle.clone(), config, task.clone(), cancel_rx).await
            } else {
                Self::download_single(db.clone(), app_handle.clone(), config, task.clone(), cancel_rx).await
            };
            
            match result {
                Ok(()) => {
                    let db = db.lock();
                    let _ = queries::update_download_status(
                        db.conn(),
                        &task.id,
                        DownloadStatus::Completed,
                        None,
                    );
                    let _ = app_handle.emit("download-status-changed", StatusPayload {
                        task_id: task.id.clone(),
                        status: DownloadStatus::Completed,
                        error_message: None,
                    });
                    let _ = app_handle.emit("download-completed", serde_json::json!({
                        "task_id": task.id,
                        "file_path": PathBuf::from(&task.save_path).join(&task.file_name),
                    }));
                    let _ = app_handle.notification()
                        .builder()
                        .title("Download Complete")
                        .body(&format!("{} has been downloaded", task.file_name))
                        .show();
                }
                Err(DownloadError::Cancelled) => {
                    // Already handled
                }
                Err(e) => {
                    let db = db.lock();
                    let _ = queries::update_download_status(
                        db.conn(),
                        &task.id,
                        DownloadStatus::Failed,
                        Some(&e.to_string()),
                    );
                    let _ = app_handle.emit("download-status-changed", StatusPayload {
                        task_id: task.id.clone(),
                        status: DownloadStatus::Failed,
                        error_message: Some(e.to_string()),
                    });
                }
            }
        });
        
        self.active_tasks.lock().insert(task_id, TaskHandle { handle, cancel_tx });
        
        {
            let db = self.db.lock();
            queries::update_download_status(db.conn(), &task_id_for_status, DownloadStatus::Downloading, None)?;
        }
        self.app_handle.emit("download-status-changed", StatusPayload {
            task_id: task_id_for_status,
            status: DownloadStatus::Downloading,
            error_message: None,
        }).ok();
        
        Ok(())
    }

    async fn download_single(
        db: Arc<Mutex<Database>>,
        app_handle: AppHandle,
        config: Arc<RwLock<Settings>>,
        task: DownloadTask,
        cancel_rx: watch::Receiver<bool>,
    ) -> Result<(), DownloadError> {
        let settings = config.read().clone();
        let max_retries = settings.max_retries;
        let speed_limit = settings.speed_limit;
        let client = build_client(&settings);
        
        let mut retry_count = 0;
        
        loop {
            match Self::do_download_single(
                db.clone(),
                app_handle.clone(),
                task.clone(),
                cancel_rx.clone(),
                speed_limit,
                client.clone(),
            ).await {
                Ok(()) => return Ok(()),
                Err(DownloadError::Cancelled) => return Err(DownloadError::Cancelled),
                Err(e) if retry_count < max_retries => {
                    retry_count += 1;
                    let delay = Duration::from_secs(2u64.pow(retry_count));
                    tokio::time::sleep(delay).await;
                    
                    if *cancel_rx.borrow() {
                        return Err(DownloadError::Cancelled);
                    }
                }
                Err(e) => return Err(e),
            }
        }
    }

    async fn do_download_single(
        db: Arc<Mutex<Database>>,
        app_handle: AppHandle,
        task: DownloadTask,
        mut cancel_rx: watch::Receiver<bool>,
        speed_limit: Option<u64>,
        client: reqwest::Client,
    ) -> Result<(), DownloadError> {
        let response = client.get(&task.url).send().await
            .map_err(|e| DownloadError::Network(e.to_string()))?;
        
        let file_path = PathBuf::from(&task.save_path).join(format!("{}.part", &task.file_name));
        std::fs::create_dir_all(&task.save_path)?;
        let mut file = File::create(&file_path).await?;
        
        let mut stream = response.bytes_stream();
        let mut downloaded: u64 = 0;
        let mut last_update = Instant::now();
        let mut last_downloaded: u64 = 0;
        let start_time = Instant::now();
        
        loop {
            tokio::select! {
                _ = cancel_rx.changed() => {
                    if *cancel_rx.borrow() {
                        return Err(DownloadError::Cancelled);
                    }
                }
                chunk = stream.next() => {
                    match chunk {
                        Some(Ok(bytes)) => {
                            file.write_all(&bytes).await?;
                            downloaded += bytes.len() as u64;
                            
                            if let Some(limit) = speed_limit {
                                let elapsed = start_time.elapsed().as_secs_f64();
                                let expected_time = downloaded as f64 / limit as f64;
                                if expected_time > elapsed {
                                    let sleep_duration = Duration::from_secs_f64(expected_time - elapsed);
                                    tokio::time::sleep(sleep_duration.min(Duration::from_millis(100))).await;
                                }
                            }
                            
                            if last_update.elapsed() >= Duration::from_millis(200) {
                                let speed = ((downloaded - last_downloaded) as f64 / last_update.elapsed().as_secs_f64()) as u64;
                                let eta = task.total_size.map(|total| {
                                    if speed > 0 { (total - downloaded) / speed } else { 0 }
                                });
                                
                                {
                                    let db = db.lock();
                                    let _ = queries::update_download_progress(db.conn(), &task.id, downloaded);
                                }
                                
                                let _ = app_handle.emit("download-progress", ProgressPayload {
                                    task_id: task.id.clone(),
                                    downloaded_size: downloaded,
                                    total_size: task.total_size,
                                    speed,
                                    eta,
                                });
                                
                                last_update = Instant::now();
                                last_downloaded = downloaded;
                            }
                        }
                        Some(Err(e)) => return Err(DownloadError::Network(e.to_string())),
                        None => break,
                    }
                }
            }
        }
        
        file.flush().await?;
        drop(file);
        
        let final_path = PathBuf::from(&task.save_path).join(&task.file_name);
        tokio::fs::rename(&file_path, &final_path).await?;
        
        Ok(())
    }

    async fn download_chunked(
        db: Arc<Mutex<Database>>,
        app_handle: AppHandle,
        config: Arc<RwLock<Settings>>,
        task: DownloadTask,
        cancel_rx: watch::Receiver<bool>,
    ) -> Result<(), DownloadError> {
        let settings = config.read().clone();
        let max_retries = settings.max_retries;
        let speed_limit = settings.speed_limit;
        let num_connections = settings.connections_per_task as usize;
        let client = build_client(&settings);
        
        let mut retry_count = 0;
        
        loop {
            match Self::do_download_chunked(
                db.clone(),
                app_handle.clone(),
                task.clone(),
                cancel_rx.clone(),
                speed_limit,
                num_connections,
                client.clone(),
            ).await {
                Ok(()) => return Ok(()),
                Err(DownloadError::Cancelled) => return Err(DownloadError::Cancelled),
                Err(e) if retry_count < max_retries => {
                    retry_count += 1;
                    let delay = Duration::from_secs(2u64.pow(retry_count));
                    tokio::time::sleep(delay).await;
                    
                    if *cancel_rx.borrow() {
                        return Err(DownloadError::Cancelled);
                    }
                }
                Err(e) => return Err(e),
            }
        }
    }

    async fn do_download_chunked(
        db: Arc<Mutex<Database>>,
        app_handle: AppHandle,
        task: DownloadTask,
        cancel_rx: watch::Receiver<bool>,
        speed_limit: Option<u64>,
        num_connections: usize,
        client: reqwest::Client,
    ) -> Result<(), DownloadError> {
        let total_size = task.total_size.unwrap();
        let file_path = PathBuf::from(&task.save_path).join(format!("{}.part", &task.file_name));
        std::fs::create_dir_all(&task.save_path)?;
        
        {
            let file = std::fs::File::create(&file_path)?;
            file.set_len(total_size)?;
        }
        
        let chunks: Vec<Chunk> = {
            let db = db.lock();
            queries::get_chunks_by_download(db.conn(), &task.id)?
        };
        
        let progress = Arc::new(Mutex::new(HashMap::<u32, u64>::new()));
        for chunk in &chunks {
            progress.lock().insert(chunk.chunk_index, chunk.downloaded);
        }
        
        let progress_clone = progress.clone();
        let db_clone = db.clone();
        let app_clone = app_handle.clone();
        let task_id = task.id.clone();
        let cancel_for_progress = cancel_rx.clone();
        
        let progress_task = tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_millis(200));
            let mut last_total: u64 = 0;
            let mut last_time = Instant::now();
            
            loop {
                interval.tick().await;
                
                if *cancel_for_progress.borrow() {
                    break;
                }
                
                let current_total: u64 = progress_clone.lock().values().sum();
                let elapsed = last_time.elapsed().as_secs_f64();
                let speed = if elapsed > 0.0 {
                    ((current_total - last_total) as f64 / elapsed) as u64
                } else {
                    0
                };
                let eta = if speed > 0 {
                    Some((total_size - current_total) / speed)
                } else {
                    None
                };
                
                {
                    let db = db_clone.lock();
                    let _ = queries::update_download_progress(db.conn(), &task_id, current_total);
                }
                
                let _ = app_clone.emit("download-progress", ProgressPayload {
                    task_id: task_id.clone(),
                    downloaded_size: current_total,
                    total_size: Some(total_size),
                    speed,
                    eta,
                });
                
                last_total = current_total;
                last_time = Instant::now();
                
                if current_total >= total_size {
                    break;
                }
            }
        });
        
        let file = Arc::new(tokio::sync::Mutex::new(
            OpenOptions::new().write(true).open(&file_path).await?
        ));
        
        let per_connection_limit = speed_limit.map(|l| l / num_connections as u64);
        
        let results: Vec<Result<(), DownloadError>> = stream::iter(chunks)
            .map(|chunk| {
                let client = client.clone();
                let url = task.url.clone();
                let file = file.clone();
                let progress = progress.clone();
                let db = db.clone();
                let task_id = task.id.clone();
                let mut cancel_rx = cancel_rx.clone();
                
                async move {
                    if chunk.status == ChunkStatus::Completed {
                        return Ok(());
                    }
                    
                    let start = chunk.start_byte + chunk.downloaded;
                    let end = chunk.end_byte;
                    
                    if start > end {
                        return Ok(());
                    }
                    
                    let response = client
                        .get(&url)
                        .header(RANGE, format!("bytes={}-{}", start, end))
                        .send()
                        .await
                        .map_err(|e| DownloadError::Network(e.to_string()))?;
                    
                    let mut stream = response.bytes_stream();
                    let mut chunk_downloaded = chunk.downloaded;
                    let mut last_save = Instant::now();
                    let chunk_start_time = Instant::now();
                    
                    loop {
                        tokio::select! {
                            _ = cancel_rx.changed() => {
                                if *cancel_rx.borrow() {
                                    return Err(DownloadError::Cancelled);
                                }
                            }
                            data = stream.next() => {
                                match data {
                                    Some(Ok(bytes)) => {
                                        let mut f = file.lock().await;
                                        f.seek(SeekFrom::Start(chunk.start_byte + chunk_downloaded)).await?;
                                        f.write_all(&bytes).await?;
                                        drop(f);
                                        
                                        chunk_downloaded += bytes.len() as u64;
                                        progress.lock().insert(chunk.chunk_index, chunk_downloaded);
                                        
                                        if let Some(limit) = per_connection_limit {
                                            if limit > 0 {
                                                let elapsed = chunk_start_time.elapsed().as_secs_f64();
                                                let bytes_since_start = chunk_downloaded - chunk.downloaded;
                                                let expected_time = bytes_since_start as f64 / limit as f64;
                                                if expected_time > elapsed {
                                                    let sleep_duration = Duration::from_secs_f64(expected_time - elapsed);
                                                    tokio::time::sleep(sleep_duration.min(Duration::from_millis(100))).await;
                                                }
                                            }
                                        }
                                        
                                        if last_save.elapsed() >= Duration::from_millis(500) {
                                            let db = db.lock();
                                            let _ = queries::update_chunk_progress(
                                                db.conn(),
                                                &task_id,
                                                chunk.chunk_index,
                                                chunk_downloaded,
                                                if chunk_downloaded >= (chunk.end_byte - chunk.start_byte + 1) {
                                                    ChunkStatus::Completed
                                                } else {
                                                    ChunkStatus::Downloading
                                                },
                                            );
                                            last_save = Instant::now();
                                        }
                                    }
                                    Some(Err(e)) => return Err(DownloadError::Network(e.to_string())),
                                    None => break,
                                }
                            }
                        }
                    }
                    
                    {
                        let db = db.lock();
                        let _ = queries::update_chunk_progress(
                            db.conn(),
                            &task_id,
                            chunk.chunk_index,
                            chunk_downloaded,
                            ChunkStatus::Completed,
                        );
                    }
                    
                    Ok(())
                }
            })
            .buffer_unordered(num_connections)
            .collect()
            .await;
        
        progress_task.abort();
        
        for result in results {
            result?;
        }
        
        {
            let mut f = file.lock().await;
            f.flush().await?;
        }
        
        let final_path = PathBuf::from(&task.save_path).join(&task.file_name);
        tokio::fs::rename(&file_path, &final_path).await?;
        
        Ok(())
    }

    pub async fn pause_download(&self, task_id: &str) -> Result<(), DownloadError> {
        if let Some(handle) = self.active_tasks.lock().remove(task_id) {
            let _ = handle.cancel_tx.send(true);
            handle.handle.abort();
        }
        
        {
            let db = self.db.lock();
            queries::update_download_status(db.conn(), task_id, DownloadStatus::Paused, None)?;
        }
        
        self.app_handle.emit("download-status-changed", StatusPayload {
            task_id: task_id.to_string(),
            status: DownloadStatus::Paused,
            error_message: None,
        }).ok();
        
        Ok(())
    }

    pub async fn resume_download(&self, task_id: &str) -> Result<(), DownloadError> {
        let task = {
            let db = self.db.lock();
            queries::get_download(db.conn(), task_id)?
                .ok_or_else(|| DownloadError::TaskNotFound(task_id.to_string()))?
        };
        
        let url_info = fetch_url_info(&task.url).await?;
        self.start_download(task, url_info.supports_range).await
    }

    pub async fn cancel_download(&self, task_id: &str) -> Result<(), DownloadError> {
        if let Some(handle) = self.active_tasks.lock().remove(task_id) {
            let _ = handle.cancel_tx.send(true);
            handle.handle.abort();
        }
        
        let task = {
            let db = self.db.lock();
            queries::get_download(db.conn(), task_id)?
        };
        
        if let Some(task) = task {
            let part_file = PathBuf::from(&task.save_path).join(format!("{}.part", &task.file_name));
            let _ = tokio::fs::remove_file(&part_file).await;
        }
        
        {
            let db = self.db.lock();
            queries::update_download_status(db.conn(), task_id, DownloadStatus::Cancelled, None)?;
        }
        
        self.app_handle.emit("download-status-changed", StatusPayload {
            task_id: task_id.to_string(),
            status: DownloadStatus::Cancelled,
            error_message: None,
        }).ok();
        
        Ok(())
    }

    pub async fn restore_downloads(&self) -> Result<(), DownloadError> {
        let tasks: Vec<DownloadTask> = {
            let db = self.db.lock();
            queries::get_all_downloads(db.conn())?
                .into_iter()
                .filter(|t| t.status == DownloadStatus::Downloading)
                .collect()
        };

        for task in tasks {
            let db = self.db.lock();
            queries::update_download_status(db.conn(), &task.id, DownloadStatus::Paused, None)?;
        }

        Ok(())
    }

    pub async fn delete_download(&self, task_id: &str, delete_file: bool) -> Result<(), DownloadError> {
        self.cancel_download(task_id).await.ok();
        
        if delete_file {
            let task = {
                let db = self.db.lock();
                queries::get_download(db.conn(), task_id)?
            };
            
            if let Some(task) = task {
                let file_path = PathBuf::from(&task.save_path).join(&task.file_name);
                let _ = tokio::fs::remove_file(&file_path).await;
            }
        }
        
        {
            let db = self.db.lock();
            queries::delete_download(db.conn(), task_id)?;
        }
        
        Ok(())
    }
}
