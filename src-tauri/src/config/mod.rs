pub mod settings;

use std::fs;
use std::path::Path;

pub use settings::Settings;

pub struct ConfigManager {
    config_path: std::path::PathBuf,
    settings: Settings,
}

impl ConfigManager {
    pub fn new(config_path: &Path) -> Self {
        let settings = if config_path.exists() {
            fs::read_to_string(config_path)
                .ok()
                .and_then(|content| serde_json::from_str(&content).ok())
                .unwrap_or_default()
        } else {
            Settings::default()
        };

        Self {
            config_path: config_path.to_path_buf(),
            settings,
        }
    }

    pub fn get_settings(&self) -> &Settings {
        &self.settings
    }

    pub fn update_settings(&mut self, settings: Settings) -> Result<(), String> {
        self.settings = settings;
        self.save()
    }

    pub fn save(&self) -> Result<(), String> {
        let content = serde_json::to_string_pretty(&self.settings)
            .map_err(|e| format!("Failed to serialize settings: {}", e))?;

        if let Some(parent) = self.config_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create config directory: {}", e))?;
        }

        fs::write(&self.config_path, content)
            .map_err(|e| format!("Failed to write config file: {}", e))?;

        Ok(())
    }
}
