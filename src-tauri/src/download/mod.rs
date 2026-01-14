pub mod chunk;
pub mod http;
pub mod manager;
pub mod task;

// chunk types used internally by manager
pub use http::{fetch_url_info, UrlInfo};
pub use manager::DownloadManager;
pub use task::DownloadTask;
