use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Chunk {
    pub id: Option<i64>,
    pub download_id: String,
    pub chunk_index: u32,
    pub start_byte: u64,
    pub end_byte: u64,
    pub downloaded: u64,
    pub status: ChunkStatus,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ChunkStatus {
    Pending,
    Downloading,
    Completed,
    Failed,
}

impl ChunkStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            ChunkStatus::Pending => "pending",
            ChunkStatus::Downloading => "downloading",
            ChunkStatus::Completed => "completed",
            ChunkStatus::Failed => "failed",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s.to_lowercase().as_str() {
            "pending" => ChunkStatus::Pending,
            "downloading" => ChunkStatus::Downloading,
            "completed" => ChunkStatus::Completed,
            "failed" => ChunkStatus::Failed,
            _ => ChunkStatus::Pending,
        }
    }
}

pub fn calculate_chunks(total_size: u64, num_connections: u32) -> Vec<(u64, u64)> {
    if total_size == 0 || num_connections == 0 {
        return vec![];
    }

    let chunk_size = total_size / num_connections as u64;
    let mut chunks = Vec::with_capacity(num_connections as usize);

    for i in 0..num_connections {
        let start = i as u64 * chunk_size;
        let end = if i == num_connections - 1 {
            total_size - 1
        } else {
            (i as u64 + 1) * chunk_size - 1
        };
        chunks.push((start, end));
    }

    chunks
}
