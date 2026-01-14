use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub default_save_path: String,
    pub max_concurrent_downloads: u32,
    pub connections_per_task: u32,
    pub max_retries: u32,
    pub speed_limit: Option<u64>,
    pub proxy: Option<ProxyConfig>,
    pub theme: String,
    pub language: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxyConfig {
    pub enabled: bool,
    pub proxy_type: String,
    pub host: String,
    pub port: u16,
    pub username: Option<String>,
    pub password: Option<String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            default_save_path: dirs::download_dir()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_else(|| ".".to_string()),
            max_concurrent_downloads: 3,
            connections_per_task: 8,
            max_retries: 3,
            speed_limit: None,
            proxy: None,
            theme: "light".to_string(),
            language: "en".to_string(),
        }
    }
}
