use reqwest::header::{ACCEPT_RANGES, CONTENT_DISPOSITION, CONTENT_LENGTH, CONTENT_TYPE};
use serde::Serialize;

use crate::error::DownloadError;

#[derive(Debug, Serialize)]
pub struct UrlInfo {
    pub url: String,
    pub file_name: String,
    pub total_size: Option<u64>,
    pub supports_range: bool,
    pub content_type: Option<String>,
}

pub async fn fetch_url_info(url: &str) -> Result<UrlInfo, DownloadError> {
    let client = reqwest::Client::new();
    let response = client
        .head(url)
        .send()
        .await
        .map_err(|e| DownloadError::Network(e.to_string()))?;

    if !response.status().is_success() {
        return Err(DownloadError::Network(format!(
            "HTTP error: {}",
            response.status()
        )));
    }

    let headers = response.headers();

    let total_size = headers
        .get(CONTENT_LENGTH)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.parse().ok());

    let supports_range = headers
        .get(ACCEPT_RANGES)
        .and_then(|v| v.to_str().ok())
        .map(|v| v == "bytes")
        .unwrap_or(false);

    let content_type = headers
        .get(CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    let file_name = extract_filename(headers.get(CONTENT_DISPOSITION), url);

    Ok(UrlInfo {
        url: url.to_string(),
        file_name,
        total_size,
        supports_range,
        content_type,
    })
}

fn extract_filename(
    content_disposition: Option<&reqwest::header::HeaderValue>,
    url: &str,
) -> String {
    if let Some(cd) = content_disposition {
        if let Ok(cd_str) = cd.to_str() {
            if let Some(filename) = extract_filename_from_content_disposition(cd_str) {
                return filename;
            }
        }
    }

    url.split('/')
        .last()
        .and_then(|s| s.split('?').next())
        .filter(|s| !s.is_empty())
        .unwrap_or("download")
        .to_string()
}

fn extract_filename_from_content_disposition(cd: &str) -> Option<String> {
    for part in cd.split(';') {
        let part = part.trim();
        if part.starts_with("filename*=") {
            if let Some(value) = part.strip_prefix("filename*=UTF-8''") {
                return Some(urlencoding::decode(value).ok()?.into_owned());
            }
        } else if part.starts_with("filename=") {
            let value = part.strip_prefix("filename=")?;
            return Some(value.trim_matches('"').to_string());
        }
    }
    None
}
