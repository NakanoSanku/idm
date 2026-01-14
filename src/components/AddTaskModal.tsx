import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import * as Dialog from '@radix-ui/react-dialog';
import { X, FolderOpen, Loader2, Link2, FileDown } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { useDownloadStore } from '../stores/downloadStore';
import { useSettingsStore } from '../stores/settingsStore';
import { formatBytes } from '../lib/utils';
import type { UrlInfo } from '../types';

interface AddTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialUrl?: string;
}

export default function AddTaskModal({ open, onOpenChange, initialUrl }: AddTaskModalProps) {
  const { t } = useTranslation();
  const addDownload = useDownloadStore((s) => s.addDownload);
  const settings = useSettingsStore((s) => s.settings);

  const [url, setUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [savePath, setSavePath] = useState('');
  const [urlInfo, setUrlInfo] = useState<UrlInfo | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (settings?.default_save_path) {
      setSavePath(settings.default_save_path);
    }
  }, [settings]);

  useEffect(() => {
    if (open && initialUrl) {
      setUrl(initialUrl);
    }
  }, [open, initialUrl]);

  useEffect(() => {
    if (!url) {
      setUrlInfo(null);
      setFileName('');
      return;
    }

    const timer = setTimeout(async () => {
      setIsFetching(true);
      try {
        const info = await invoke<UrlInfo>('fetch_url_info_cmd', { url });
        setUrlInfo(info);
        setFileName(info.file_name);
      } catch {
        setUrlInfo(null);
      } finally {
        setIsFetching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [url]);

  const handleSelectFolder = async () => {
    try {
      const path = await invoke<string | null>('select_folder');
      if (path) {
        setSavePath(path);
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !savePath || !fileName) return;

    setIsSubmitting(true);
    try {
      await addDownload(url, savePath, fileName);
      onOpenChange(false);
      setUrl('');
      setFileName('');
      setUrlInfo(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/[0.06] bg-background-elevated p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_25px_50px_-12px_rgba(0,0,0,0.8)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent">
              <FileDown className="h-6 w-6 text-white" />
            </div>
            <Dialog.Title className="text-xl font-semibold tracking-tight text-foreground">
              {t('download.add')}
            </Dialog.Title>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground-muted">
                <Link2 className="h-4 w-4" />
                URL
              </label>
              <div className="relative">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/file.zip"
                  className="w-full rounded-lg border border-white/10 bg-background-base px-4 py-3 text-sm text-foreground placeholder-foreground-muted transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 font-mono"
                  required
                />
                {isFetching && (
                  <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-accent" />
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground-muted">
                {t('settings.defaultPath')}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="filename.zip"
                  className="flex-1 rounded-lg border border-white/10 bg-background-base px-4 py-3 text-sm text-foreground placeholder-foreground-muted transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 font-mono"
                  required
                />
              </div>
              {urlInfo?.total_size && (
                <p className="mt-2 flex items-center gap-2 text-xs text-foreground-muted font-mono">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  Size: <span className="text-accent">{formatBytes(urlInfo.total_size)}</span>
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground-muted">
                Save to
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={savePath}
                  onChange={(e) => setSavePath(e.target.value)}
                  className="flex-1 rounded-lg border border-white/10 bg-background-base px-4 py-3 text-sm text-foreground placeholder-foreground-muted transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 font-mono"
                  required
                />
                <button
                  type="button"
                  onClick={handleSelectFolder}
                  className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-4 py-3 text-foreground-muted transition-all hover:bg-white/[0.08] hover:text-foreground"
                >
                  <FolderOpen className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg px-5 py-2.5 text-sm font-medium text-foreground-muted transition-all hover:bg-white/[0.05] hover:text-foreground"
                >
                  {t('dialog.cancel')}
                </button>
              </Dialog.Close>
              <button
                type="submit"
                disabled={isSubmitting || !url || !savePath || !fileName}
                className="flex items-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_0_1px_rgba(99,102,241,0.4),0_4px_12px_rgba(99,102,241,0.3),0_1px_2px_rgba(99,102,241,0.2)] transition-all hover:bg-accent-bright disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  t('dialog.confirm')
                )}
              </button>
            </div>
          </form>

          <Dialog.Close asChild>
            <button
              className="absolute right-4 top-4 rounded-lg p-2 text-foreground-muted transition-all hover:bg-white/[0.05] hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
