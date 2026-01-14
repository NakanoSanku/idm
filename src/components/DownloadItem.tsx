import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as ContextMenu from '@radix-ui/react-context-menu';
import {
  Play,
  Pause,
  X,
  Trash2,
  FolderOpen,
  FileVideo,
  FileAudio,
  FileArchive,
  FileText,
  File,
  Package,
  ExternalLink,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { useDownloadStore } from '../stores/downloadStore';
import { toast } from '../stores/toastStore';
import { formatBytes, formatSpeed, formatTime, cn } from '../lib/utils';
import ProgressBar from './ProgressBar';
import ConfirmDialog from './ConfirmDialog';
import DownloadDetailsModal from './DownloadDetailsModal';
import type { DownloadTask, FileCategory } from '../types';

interface DownloadItemProps {
  task: DownloadTask;
}

const categoryIcons: Record<FileCategory, typeof File> = {
  video: FileVideo,
  audio: FileAudio,
  compressed: FileArchive,
  document: FileText,
  application: Package,
  misc: File,
};

const categoryColors: Record<FileCategory, string> = {
  video: 'from-indigo-500 to-purple-600',
  audio: 'from-emerald-500 to-teal-600',
  compressed: 'from-amber-500 to-orange-600',
  document: 'from-sky-500 to-blue-600',
  application: 'from-violet-500 to-indigo-600',
  misc: 'from-slate-500 to-slate-600',
};

export default function DownloadItem({ task }: DownloadItemProps) {
  const { t } = useTranslation();
  const { pauseDownload, resumeDownload, cancelDownload, deleteDownload, addDownload } =
    useDownloadStore();
  const selectedIds = useDownloadStore((s) => s.selectedIds);
  const toggleSelect = useDownloadStore((s) => s.toggleSelect);
  const isSelected = selectedIds.includes(task.id);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteWithFile, setDeleteWithFile] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const Icon = categoryIcons[task.category] || File;
  const colorClass = categoryColors[task.category] || categoryColors.misc;
  const progress =
    task.total_size && task.total_size > 0
      ? Math.round((task.downloaded_size / task.total_size) * 100)
      : 0;

  const handleOpenFile = async () => {
    try {
      await invoke('open_file', { id: task.id });
    } catch (e) {
      console.error('Failed to open file:', e);
    }
  };

  const handleOpenFolder = async () => {
    try {
      await invoke('open_folder', { id: task.id });
    } catch (e) {
      console.error('Failed to open folder:', e);
    }
  };

  const handleDeleteClick = (withFile: boolean) => {
    setDeleteWithFile(withFile);
    setDeleteConfirmOpen(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(task.url);
      toast.success(t('download.linkCopied', 'Link copied to clipboard'));
    } catch {
      toast.error(t('download.copyFailed', 'Failed to copy link'));
    }
  };

  const handleRedownload = async () => {
    try {
      await addDownload(task.url, task.save_path, task.file_name);
      toast.success(t('download.redownloadStarted', 'Re-download started'));
    } catch {
      // Error already handled in addDownload
    }
  };

  const handleConfirmDelete = async () => {
    await deleteDownload(task.id, deleteWithFile);
    setDeleteConfirmOpen(false);
  };

  const statusConfig = {
    downloading: { color: 'text-accent', bg: 'bg-accent/10', border: 'border-accent/30' },
    completed: { color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
    paused: { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
    failed: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
    pending: { color: 'text-foreground-muted', bg: 'bg-white/[0.03]', border: 'border-white/[0.06]' },
    cancelled: { color: 'text-foreground-muted', bg: 'bg-white/[0.03]', border: 'border-white/[0.06]' },
  };

  const status = statusConfig[task.status];

  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger asChild>
          <div
            className={cn(
              "group relative rounded-2xl border p-5 cursor-pointer overflow-hidden transition-all duration-200",
              "bg-gradient-to-b from-white/[0.08] to-white/[0.02]",
              "shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_2px_20px_rgba(0,0,0,0.4)]",
              isSelected 
                ? "border-accent/50 bg-accent/5 shadow-[0_0_40px_rgba(94,106,210,0.15)]" 
                : "border-white/[0.06] hover:border-white/[0.10] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_4px_30px_rgba(0,0,0,0.5)]"
            )}
            onClick={() => setDetailsOpen(true)}
          >
            <div className="relative flex items-start gap-4">
              <div className="flex items-center gap-3">
                <label
                  className="flex h-12 w-10 cursor-pointer items-center justify-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(task.id)}
                  />
                </label>
                <div className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br",
                  colorClass
                )}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="truncate font-medium text-foreground text-sm">
                    {task.file_name}
                  </h3>
                  <span
                    className={cn(
                      'shrink-0 rounded-lg px-3 py-1 text-xs font-semibold border',
                      status.color, status.bg, status.border
                    )}
                  >
                    {t(`download.status.${task.status}`)}
                  </span>
                </div>

                <div className="mt-3">
                  <ProgressBar value={progress} status={task.status} />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-4 text-foreground-muted font-mono">
                    <span>
                      {formatBytes(task.downloaded_size)}
                      {task.total_size && (
                        <span className="text-foreground-muted/60"> / {formatBytes(task.total_size)}</span>
                      )}
                    </span>
                    {task.status === 'downloading' && task.speed > 0 && (
                      <>
                        <span className="text-accent">{formatSpeed(task.speed)}</span>
                        {task.eta !== null && (
                          <span className="text-foreground-muted/60">{formatTime(task.eta)}</span>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    {task.status === 'downloading' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); pauseDownload(task.id); }}
                        className="rounded-lg p-2 text-foreground-muted transition-colors duration-200 hover:bg-amber-500/10 hover:text-amber-400"
                        title={t('download.pause')}
                      >
                        <Pause className="h-4 w-4" />
                      </button>
                    )}
                    {(task.status === 'paused' || task.status === 'pending') && (
                      <button
                        onClick={(e) => { e.stopPropagation(); resumeDownload(task.id); }}
                        className="rounded-lg p-2 text-foreground-muted transition-colors duration-200 hover:bg-green-500/10 hover:text-green-400"
                        title={t('download.resume')}
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    )}
                    {(task.status === 'downloading' || task.status === 'paused') && (
                      <button
                        onClick={(e) => { e.stopPropagation(); cancelDownload(task.id); }}
                        className="rounded-lg p-2 text-foreground-muted transition-colors duration-200 hover:bg-white/[0.05] hover:text-foreground"
                        title={t('download.cancel')}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    {task.status === 'completed' && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleOpenFile(); }}
                          className="rounded-lg p-2 text-foreground-muted transition-colors duration-200 hover:bg-accent/10 hover:text-accent"
                          title={t('download.openFile')}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleOpenFolder(); }}
                          className="rounded-lg p-2 text-foreground-muted transition-colors duration-200 hover:bg-violet-500/10 hover:text-violet-400"
                          title={t('download.openFolder')}
                        >
                          <FolderOpen className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteClick(false); }}
                      className="rounded-lg p-2 text-foreground-muted transition-colors duration-200 hover:bg-red-500/10 hover:text-red-400"
                      title={t('download.delete')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </ContextMenu.Trigger>

        <ContextMenu.Portal>
          <ContextMenu.Content
            className="min-w-[200px] rounded-xl bg-background-elevated border border-white/[0.06] p-2 shadow-2xl z-50 animate-in fade-in-0 zoom-in-95"
          >
            {task.status === 'downloading' && (
              <ContextMenu.Item
                className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-amber-400 outline-none transition-colors duration-200"
                onClick={() => pauseDownload(task.id)}
              >
                <Pause className="h-4 w-4" />
                {t('download.pause')}
              </ContextMenu.Item>
            )}
            {(task.status === 'paused' || task.status === 'failed' || task.status === 'pending') && (
              <ContextMenu.Item
                className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-green-400 outline-none transition-colors duration-200"
                onClick={() => resumeDownload(task.id)}
              >
                <Play className="h-4 w-4" />
                {t('download.resume')}
              </ContextMenu.Item>
            )}
            {(task.status === 'downloading' || task.status === 'paused') && (
              <ContextMenu.Item
                className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-foreground outline-none transition-colors duration-200"
                onClick={() => cancelDownload(task.id)}
              >
                <X className="h-4 w-4" />
                {t('download.cancel')}
              </ContextMenu.Item>
            )}
            {task.status === 'completed' && (
              <>
                <ContextMenu.Item
                  className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-accent outline-none transition-colors duration-200"
                  onClick={handleOpenFile}
                >
                  <ExternalLink className="h-4 w-4" />
                  {t('download.openFile')}
                </ContextMenu.Item>
                <ContextMenu.Item
                  className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-violet-400 outline-none transition-colors duration-200"
                  onClick={handleOpenFolder}
                >
                  <FolderOpen className="h-4 w-4" />
                  {t('download.openFolder')}
                </ContextMenu.Item>
              </>
            )}
            <ContextMenu.Separator className="h-px bg-white/[0.06] my-2" />
            <ContextMenu.Item
              className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-foreground outline-none transition-colors duration-200"
              onClick={handleCopyLink}
            >
              <Copy className="h-4 w-4" />
              {t('download.copyLink', 'Copy Link')}
            </ContextMenu.Item>
            {(task.status === 'completed' || task.status === 'failed' || task.status === 'cancelled') && (
              <ContextMenu.Item
                className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-foreground-muted hover:bg-white/[0.05] hover:text-accent outline-none transition-colors duration-200"
                onClick={handleRedownload}
              >
                <RefreshCw className="h-4 w-4" />
                {t('download.redownload', 'Re-download')}
              </ContextMenu.Item>
            )}
            <ContextMenu.Separator className="h-px bg-white/[0.06] my-2" />
            <ContextMenu.Item
              className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-red-400 hover:bg-red-500/10 outline-none transition-colors duration-200"
              onClick={() => handleDeleteClick(false)}
            >
              <Trash2 className="h-4 w-4" />
              {t('download.delete')}
            </ContextMenu.Item>
            <ContextMenu.Item
              className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer rounded-lg text-red-400 hover:bg-red-500/10 outline-none transition-colors duration-200"
              onClick={() => handleDeleteClick(true)}
            >
              <Trash2 className="h-4 w-4" />
              {t('download.deleteWithFile')}
            </ContextMenu.Item>
          </ContextMenu.Content>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t('dialog.deleteTitle')}
        description={
          deleteWithFile
            ? t('dialog.deleteWithFileDesc')
            : t('dialog.deleteDesc')
        }
        confirmText={t('download.delete')}
        onConfirm={handleConfirmDelete}
        variant="destructive"
      />

      <DownloadDetailsModal 
        task={task} 
        open={detailsOpen} 
        onOpenChange={setDetailsOpen} 
      />
    </>
  );
}
