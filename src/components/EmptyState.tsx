import { useTranslation } from 'react-i18next';
import { Download, Search, FolderOpen, Plus } from 'lucide-react';

interface EmptyStateProps {
  type: 'no-downloads' | 'no-results' | 'category-empty';
  onAddDownload?: () => void;
}

export default function EmptyState({ type, onAddDownload }: EmptyStateProps) {
  const { t } = useTranslation();

  const config = {
    'no-downloads': {
      icon: Download,
      title: t('empty.noDownloads', 'No downloads yet'),
      description: t('empty.noDownloadsDesc', 'Add a new download to get started'),
      showButton: true,
    },
    'no-results': {
      icon: Search,
      title: t('empty.noResults', 'No results found'),
      description: t('empty.noResultsDesc', 'Try a different search term'),
      showButton: false,
    },
    'category-empty': {
      icon: FolderOpen,
      title: t('empty.categoryEmpty', 'No downloads in this category'),
      description: t('empty.categoryEmptyDesc', 'Downloads matching this filter will appear here'),
      showButton: false,
    },
  };

  const { icon: Icon, title, description, showButton } = config[type];

  return (
    <div className="flex h-80 flex-col items-center justify-center text-center px-4">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/[0.05]">
        <Icon className="h-9 w-9 text-foreground-muted" />
      </div>
      <h3 className="mt-6 text-xl font-semibold text-foreground">
        {title}
      </h3>
      <p className="mt-2 max-w-xs text-sm text-foreground-muted">
        {description}
      </p>
      {showButton && onAddDownload && (
        <button
          onClick={onAddDownload}
          className="mt-6 flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-bright shadow-[0_0_20px_rgba(88,101,242,0.3)]"
        >
          <Plus className="h-4 w-4" />
          {t('download.add')}
        </button>
      )}
    </div>
  );
}
