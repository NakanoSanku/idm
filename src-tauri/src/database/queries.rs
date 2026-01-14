use rusqlite::{params, Connection, Result};

use crate::download::chunk::{Chunk, ChunkStatus};
use crate::download::task::{DownloadStatus, DownloadTask, FileCategory};

pub fn insert_download(conn: &Connection, task: &DownloadTask) -> Result<()> {
    conn.execute(
        "INSERT INTO downloads (id, url, file_name, save_path, total_size, downloaded_size, status, category, created_at, completed_at, error_message)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
        params![
            task.id,
            task.url,
            task.file_name,
            task.save_path,
            task.total_size,
            task.downloaded_size,
            serde_json::to_string(&task.status).unwrap_or_default().trim_matches('"'),
            serde_json::to_string(&task.category).unwrap_or_default().trim_matches('"'),
            task.created_at.to_rfc3339(),
            task.completed_at.map(|dt| dt.to_rfc3339()),
            task.error_message,
        ],
    )?;
    Ok(())
}

pub fn get_download(conn: &Connection, id: &str) -> Result<Option<DownloadTask>> {
    let mut stmt = conn.prepare(
        "SELECT id, url, file_name, save_path, total_size, downloaded_size, status, category, created_at, completed_at, error_message
         FROM downloads WHERE id = ?1",
    )?;

    let mut rows = stmt.query(params![id])?;
    if let Some(row) = rows.next()? {
        Ok(Some(row_to_download_task(row)?))
    } else {
        Ok(None)
    }
}

pub fn get_all_downloads(conn: &Connection) -> Result<Vec<DownloadTask>> {
    let mut stmt = conn.prepare(
        "SELECT id, url, file_name, save_path, total_size, downloaded_size, status, category, created_at, completed_at, error_message
         FROM downloads ORDER BY created_at DESC",
    )?;

    let rows = stmt.query_map([], |row| row_to_download_task(row))?;
    let mut downloads = Vec::new();
    for download in rows {
        downloads.push(download?);
    }
    Ok(downloads)
}

pub fn update_download_progress(
    conn: &Connection,
    id: &str,
    downloaded_size: u64,
) -> Result<()> {
    conn.execute(
        "UPDATE downloads SET downloaded_size = ?1 WHERE id = ?2",
        params![downloaded_size, id],
    )?;
    Ok(())
}

pub fn update_download_status(
    conn: &Connection,
    id: &str,
    status: DownloadStatus,
    error_message: Option<&str>,
) -> Result<()> {
    let status_str = serde_json::to_string(&status).unwrap_or_default();
    let status_str = status_str.trim_matches('"');

    if status == DownloadStatus::Completed {
        conn.execute(
            "UPDATE downloads SET status = ?1, completed_at = CURRENT_TIMESTAMP, error_message = ?2 WHERE id = ?3",
            params![status_str, error_message, id],
        )?;
    } else {
        conn.execute(
            "UPDATE downloads SET status = ?1, error_message = ?2 WHERE id = ?3",
            params![status_str, error_message, id],
        )?;
    }
    Ok(())
}

pub fn delete_download(conn: &Connection, id: &str) -> Result<()> {
    conn.execute("DELETE FROM downloads WHERE id = ?1", params![id])?;
    Ok(())
}

pub fn insert_chunk(conn: &Connection, chunk: &Chunk) -> Result<i64> {
    conn.execute(
        "INSERT INTO chunks (download_id, chunk_index, start_byte, end_byte, downloaded, status)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            chunk.download_id,
            chunk.chunk_index,
            chunk.start_byte,
            chunk.end_byte,
            chunk.downloaded,
            chunk.status.as_str(),
        ],
    )?;
    Ok(conn.last_insert_rowid())
}

pub fn get_chunks_by_download(conn: &Connection, download_id: &str) -> Result<Vec<Chunk>> {
    let mut stmt = conn.prepare(
        "SELECT id, download_id, chunk_index, start_byte, end_byte, downloaded, status
         FROM chunks WHERE download_id = ?1 ORDER BY chunk_index",
    )?;

    let rows = stmt.query_map(params![download_id], |row| {
        Ok(Chunk {
            id: Some(row.get(0)?),
            download_id: row.get(1)?,
            chunk_index: row.get(2)?,
            start_byte: row.get(3)?,
            end_byte: row.get(4)?,
            downloaded: row.get(5)?,
            status: ChunkStatus::from_str(&row.get::<_, String>(6)?),
        })
    })?;

    let mut chunks = Vec::new();
    for chunk in rows {
        chunks.push(chunk?);
    }
    Ok(chunks)
}

pub fn update_chunk_progress(
    conn: &Connection,
    download_id: &str,
    chunk_index: u32,
    downloaded: u64,
    status: ChunkStatus,
) -> Result<()> {
    conn.execute(
        "UPDATE chunks SET downloaded = ?1, status = ?2 WHERE download_id = ?3 AND chunk_index = ?4",
        params![downloaded, status.as_str(), download_id, chunk_index],
    )?;
    Ok(())
}

fn row_to_download_task(row: &rusqlite::Row) -> Result<DownloadTask> {
    let status_str: String = row.get(6)?;
    let category_str: String = row.get(7)?;
    let created_at_str: String = row.get(8)?;
    let completed_at_str: Option<String> = row.get(9)?;

    Ok(DownloadTask {
        id: row.get(0)?,
        url: row.get(1)?,
        file_name: row.get(2)?,
        save_path: row.get(3)?,
        total_size: row.get(4)?,
        downloaded_size: row.get::<_, i64>(5)? as u64,
        status: parse_status(&status_str),
        category: parse_category(&category_str),
        created_at: chrono::DateTime::parse_from_rfc3339(&created_at_str)
            .map(|dt| dt.with_timezone(&chrono::Utc))
            .unwrap_or_else(|_| chrono::Utc::now()),
        completed_at: completed_at_str.and_then(|s| {
            chrono::DateTime::parse_from_rfc3339(&s)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .ok()
        }),
        error_message: row.get(10)?,
        speed: 0,
        eta: None,
    })
}

fn parse_status(s: &str) -> DownloadStatus {
    match s.to_lowercase().as_str() {
        "pending" => DownloadStatus::Pending,
        "downloading" => DownloadStatus::Downloading,
        "paused" => DownloadStatus::Paused,
        "completed" => DownloadStatus::Completed,
        "failed" => DownloadStatus::Failed,
        "cancelled" => DownloadStatus::Cancelled,
        _ => DownloadStatus::Pending,
    }
}

fn parse_category(s: &str) -> FileCategory {
    match s.to_lowercase().as_str() {
        "video" => FileCategory::Video,
        "audio" => FileCategory::Audio,
        "compressed" => FileCategory::Compressed,
        "document" => FileCategory::Document,
        "application" => FileCategory::Application,
        _ => FileCategory::Misc,
    }
}
