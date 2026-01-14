import { useDownloadStore } from '../stores/downloadStore';
import DownloadItem from './DownloadItem';
import EmptyState from './EmptyState';
import { DownloadListSkeleton } from './DownloadSkeleton';

interface DownloadListProps {
  onAddDownload?: () => void;
}

export default function DownloadList({ onAddDownload }: DownloadListProps) {
  const downloads = useDownloadStore((s) => s.downloads);
  const filter = useDownloadStore((s) => s.filter);
  const isLoading = useDownloadStore((s) => s.isLoading);
  const searchQuery = useDownloadStore((s) => s.searchQuery);
  const sortBy = useDownloadStore((s) => s.sortBy);
  const sortOrder = useDownloadStore((s) => s.sortOrder);

  const filteredDownloads = downloads.filter((d) => {
    if (searchQuery && !d.file_name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filter.status && d.status !== filter.status) {
      if (!(filter.status === 'downloading' && d.status === 'pending')) {
        return false;
      }
    }
    if (filter.category && d.category !== filter.category) {
      return false;
    }
    return true;
  });

  const sortedDownloads = [...filteredDownloads].sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case 'file_name':
        comparison = a.file_name.localeCompare(b.file_name);
        break;
      case 'total_size':
        comparison = (a.total_size || 0) - (b.total_size || 0);
        break;
      case 'status':
        comparison = a.status.localeCompare(b.status);
        break;
      case 'created_at':
      default:
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  if (isLoading) {
    return <DownloadListSkeleton count={3} />;
  }

  if (downloads.length === 0) {
    return <EmptyState type="no-downloads" onAddDownload={onAddDownload} />;
  }

  if (sortedDownloads.length === 0) {
    if (searchQuery) {
      return <EmptyState type="no-results" />;
    }
    return <EmptyState type="category-empty" />;
  }

  return (
    <div className="flex flex-col gap-3">
      {sortedDownloads.map((task) => (
        <DownloadItem key={task.id} task={task} />
      ))}
    </div>
  );
}
