export type DownloadStatus = 'pending' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
export type FileCategory = 'video' | 'audio' | 'compressed' | 'document' | 'application' | 'misc';

export interface DownloadTask {
  id: string;
  url: string;
  file_name: string;
  save_path: string;
  total_size: number | null;
  downloaded_size: number;
  status: DownloadStatus;
  category: FileCategory;
  created_at: string;
  completed_at: string | null;
  error_message: string | null;
  speed: number;
  eta: number | null;
}

export interface Settings {
  default_save_path: string;
  max_concurrent_downloads: number;
  connections_per_task: number;
  max_retries: number;
  speed_limit: number | null;
  proxy: ProxyConfig | null;
  theme: 'light' | 'dark';
  language: 'en' | 'zh';
}

export interface ProxyConfig {
  enabled: boolean;
  proxy_type: 'http' | 'socks5';
  host: string;
  port: number;
  username: string | null;
  password: string | null;
}

export interface UrlInfo {
  url: string;
  file_name: string;
  total_size: number | null;
  supports_range: boolean;
  content_type: string | null;
}
