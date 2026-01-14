import { useTranslation } from 'react-i18next';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Copy, ExternalLink, FolderOpen, FileDown } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { formatBytes, formatSpeed, formatTime, cn } from '../lib/utils';
import { toast } from '../stores/toastStore';
import type { DownloadTask } from '../types';

interface DownloadDetailsModalProps {
  task: DownloadTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DownloadDetailsModal({ task, open, onOpenChange }: DownloadDetailsModalProps) {
  const { t } = useTranslation();

  if (!task) return null;

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(task.url);
    toast.success(t('download.linkCopied'));
  };

  const handleOpenFile = async () => {
    try {
      await invoke('open_file', { id: task.id });
    } catch {
      toast.error('Failed to open file');
    }
  };

  const handleOpenFolder = async () => {
    try {
      await invoke('open_folder', { id: task.id });
    } catch {
      toast.error('Failed to open folder');
    }
  };

  const progress = task.total_size 
    ? Math.round((task.downloaded_size / task.total_size) * 100) 
    : 0;

  const statusConfig = {
    downloading: { color: 'text-accent', bg: 'bg-accent/10' },
    completed: { color: 'text-green-500', bg: 'bg-green-500/10' },
    paused: { color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    failed: { color: 'text-red-500', bg: 'bg-red-500/10' },
    pending: { color: 'text-foreground-muted', bg: 'bg-white/[0.05]' },
    cancelled: { color: 'text-foreground-muted', bg: 'bg-white/[0.05]' },
  };

  const status = statusConfig[task.status];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 bg-background-elevated border border-white/[0.06] rounded-2xl shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_25px_50px_-12px_rgba(0,0,0,0.8)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <div className="flex items-center gap-4 border-b border-white/[0.06] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent">
              <FileDown className="h-6 w-6 text-white" />
            </div>
            <Dialog.Title className="text-foreground text-xl font-semibold tracking-tight">
              {t('details.title', 'Download Details')}
            </Dialog.Title>
          </div>

          <div className="p-6 space-y-4">
            <DetailRow label={t('details.fileName', 'File Name')} value={task.file_name} mono />
            <DetailRow 
              label={t('details.status', 'Status')} 
              value={t(`download.status.${task.status}`)}
              valueClassName={cn('inline-block rounded-lg px-3 py-1 text-xs font-semibold', status.bg, status.color)}
            />
            <DetailRow 
              label={t('details.size', 'Size')} 
              value={task.total_size ? formatBytes(task.total_size) : t('details.unknown', 'Unknown')} 
              mono
            />
            <DetailRow 
              label={t('details.progress', 'Progress')} 
              value={`${progress}%`}
              valueClassName="text-accent font-mono"
            />
            {task.status === 'downloading' && task.speed > 0 && (
              <>
                <DetailRow 
                  label={t('details.speed', 'Speed')} 
                  value={formatSpeed(task.speed)}
                  valueClassName="text-accent font-mono"
                />
                {task.eta && (
                  <DetailRow 
                    label={t('details.eta', 'ETA')} 
                    value={formatTime(task.eta)}
                    mono
                  />
                )}
              </>
            )}
            <DetailRow label={t('details.savePath', 'Save Path')} value={task.save_path} mono />
            <DetailRow label={t('details.category', 'Category')} value={t(`sidebar.${task.category}`)} />
            <DetailRow 
              label={t('details.createdAt', 'Created')} 
              value={new Date(task.created_at).toLocaleString()} 
            />
            {task.completed_at && (
              <DetailRow 
                label={t('details.completedAt', 'Completed')} 
                value={new Date(task.completed_at).toLocaleString()} 
              />
            )}
            {task.error_message && (
              <DetailRow 
                label={t('details.error', 'Error')} 
                value={task.error_message} 
                valueClassName="text-red-500" 
              />
            )}
            
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-foreground-muted">URL</p>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-background-base border border-white/10 p-3">
                <p className="flex-1 truncate text-sm text-foreground font-mono">{task.url}</p>
                <button
                  onClick={handleCopyUrl}
                  className="rounded-lg p-2 text-foreground-muted transition-all hover:bg-white/[0.05] hover:text-accent"
                  title={t('download.copyLink')}
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {task.status === 'completed' && (
            <div className="flex gap-3 border-t border-white/[0.06] p-6">
              <button
                onClick={handleOpenFile}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent hover:bg-accent-bright px-4 py-3 text-sm font-semibold text-white transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)]"
              >
                <ExternalLink className="h-4 w-4" />
                {t('download.openFile')}
              </button>
              <button
                onClick={handleOpenFolder}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 bg-background-base px-4 py-3 text-sm font-medium text-foreground-muted transition-all hover:bg-white/[0.05] hover:text-foreground"
              >
                <FolderOpen className="h-4 w-4" />
                {t('download.openFolder')}
              </button>
            </div>
          )}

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

function DetailRow({ 
  label, 
  value, 
  valueClassName,
  mono = false,
}: { 
  label: string; 
  value: string; 
  valueClassName?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-xs font-mono uppercase tracking-wider text-foreground-muted shrink-0">{label}</p>
      <p className={cn(
        'text-sm text-foreground truncate',
        mono && 'font-mono',
        valueClassName
      )}>
        {value}
      </p>
    </div>
  );
}
