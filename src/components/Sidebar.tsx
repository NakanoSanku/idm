import { useTranslation } from 'react-i18next';
import {
  Download,
  CheckCircle,
  List,
  Video,
  Music,
  Archive,
  FileText,
  Package,
  Trash2,
  Zap,
} from 'lucide-react';
import { useDownloadStore } from '../stores/downloadStore';
import { cn } from '../lib/utils';
import type { DownloadStatus, FileCategory } from '../types';

interface FilterItem {
  label: string;
  icon: typeof List;
  status?: DownloadStatus;
}

interface CategoryItem {
  label: string;
  icon: typeof Video;
  category: FileCategory;
}

export default function Sidebar() {
  const { t } = useTranslation();
  const downloads = useDownloadStore((s) => s.downloads);
  const filter = useDownloadStore((s) => s.filter);
  const setFilter = useDownloadStore((s) => s.setFilter);
  const clearCompleted = useDownloadStore((s) => s.clearCompleted);

  const stats = {
    total: downloads.length,
    downloading: downloads.filter(d => d.status === 'downloading' || d.status === 'pending').length,
    completed: downloads.filter(d => d.status === 'completed').length,
    finished: downloads.filter(d => d.status === 'completed' || d.status === 'cancelled' || d.status === 'failed').length,
    video: downloads.filter(d => d.category === 'video').length,
    audio: downloads.filter(d => d.category === 'audio').length,
    compressed: downloads.filter(d => d.category === 'compressed').length,
    document: downloads.filter(d => d.category === 'document').length,
    application: downloads.filter(d => d.category === 'application').length,
    misc: downloads.filter(d => d.category === 'misc').length,
  };

  const statusFilters: FilterItem[] = [
    { label: t('sidebar.all'), icon: List },
    { label: t('sidebar.downloading'), icon: Download, status: 'downloading' },
    { label: t('sidebar.completed'), icon: CheckCircle, status: 'completed' },
  ];

  const categoryFilters: CategoryItem[] = [
    { label: t('sidebar.video'), icon: Video, category: 'video' },
    { label: t('sidebar.audio'), icon: Music, category: 'audio' },
    { label: t('sidebar.compressed'), icon: Archive, category: 'compressed' },
    { label: t('sidebar.document'), icon: FileText, category: 'document' },
    { label: t('sidebar.application'), icon: Package, category: 'application' },
  ];

  const handleStatusClick = (status?: DownloadStatus) => {
    setFilter({ ...filter, status, category: undefined });
  };

  const handleCategoryClick = (category: FileCategory) => {
    setFilter({ ...filter, category, status: undefined });
  };

  const getStatusCount = (status?: DownloadStatus) => {
    if (status === undefined) return stats.total;
    if (status === 'downloading') return stats.downloading;
    if (status === 'completed') return stats.completed;
    return 0;
  };

  return (
    <aside className="flex h-full w-64 flex-col border-r border-white/[0.06] bg-background-elevated/50 backdrop-blur-xl">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-bright shadow-lg shadow-accent/20">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-b from-white via-white/95 to-white/70 bg-clip-text text-transparent">
              {t('app.name')}
            </h1>
            <p className="text-xs text-foreground-muted font-mono">v1.0.0</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {statusFilters.map((item) => {
          const isActive =
            item.status === undefined
              ? !filter.status && !filter.category
              : filter.status === item.status;
          const count = getStatusCount(item.status);

          return (
            <button
              key={item.label}
              onClick={() => handleStatusClick(item.status)}
              className={cn(
                'group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
                isActive
                  ? 'bg-accent/10 text-accent border border-accent/30 shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_8px_rgba(94,106,210,0.1)]'
                  : 'text-foreground-muted hover:bg-white/[0.05] hover:text-foreground border border-transparent'
              )}
            >
              <item.icon className={cn(
                "h-4 w-4 transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
                isActive ? "text-accent" : "text-foreground-muted group-hover:text-accent"
              )} />
              <span className="flex-1 text-left">{item.label}</span>
              <span className={cn(
                "rounded-full px-2 py-0.5 text-xs font-mono",
                isActive 
                  ? "bg-accent/20 text-accent" 
                  : "bg-white/[0.05] text-foreground-muted"
              )}>
                {count}
              </span>
            </button>
          );
        })}

        <div className="py-6">
          <h2 className="mb-3 px-4 text-[10px] font-mono uppercase tracking-widest text-foreground-muted">
            {t('sidebar.categories')}
          </h2>
          <div className="space-y-1">
            {categoryFilters.map((item) => {
              const isActive = filter.category === item.category;
              const count = stats[item.category] || 0;

              return (
                <button
                  key={item.category}
                  onClick={() => handleCategoryClick(item.category)}
                  className={cn(
                    'group flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    isActive
                      ? 'bg-accent/10 text-accent border border-accent/30 shadow-[0_1px_2px_rgba(0,0,0,0.1),0_4px_8px_rgba(94,106,210,0.1)]'
                      : 'text-foreground-muted hover:bg-white/[0.05] hover:text-foreground border border-transparent'
                  )}
                >
                  <item.icon className={cn(
                    "h-4 w-4 transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    isActive ? "text-accent" : "text-foreground-muted group-hover:text-accent"
                  )} />
                  <span className="flex-1 text-left">{item.label}</span>
                  <span className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-mono",
                    isActive 
                      ? "bg-accent/20 text-accent" 
                      : "bg-white/[0.05] text-foreground-muted"
                  )}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {stats.finished > 0 && (
        <div className="p-3">
          <button
            onClick={clearCompleted}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-transparent bg-transparent px-4 py-3 text-sm font-medium text-foreground-muted transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-accent-red/30 hover:bg-accent-red/10 hover:text-accent-red"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t('sidebar.clearCompleted', 'Clear Finished')}</span>
            <span className="rounded-full bg-accent-red/20 px-2 py-0.5 text-xs font-mono text-accent-red">
              {stats.finished}
            </span>
          </button>
        </div>
      )}
    </aside>
  );
}
