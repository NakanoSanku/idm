import { useTranslation } from 'react-i18next';
import { Download, Clock, CheckCircle, HardDrive } from 'lucide-react';
import { useDownloadStore } from '../stores/downloadStore';
import { formatBytes, formatSpeed } from '../lib/utils';

export default function StatsBar() {
  const { t } = useTranslation();
  const downloads = useDownloadStore((s) => s.downloads);

  const stats = {
    active: downloads.filter((d) => d.status === 'downloading').length,
    pending: downloads.filter((d) => d.status === 'pending' || d.status === 'paused').length,
    completed: downloads.filter((d) => d.status === 'completed').length,
    totalSpeed: downloads
      .filter((d) => d.status === 'downloading')
      .reduce((sum, d) => sum + d.speed, 0),
    totalSize: downloads
      .filter((d) => d.status === 'completed')
      .reduce((sum, d) => sum + (d.total_size || 0), 0),
  };

  return (
    <div className="flex items-center gap-6 rounded-lg border border-white/[0.06] bg-background-elevated/50 backdrop-blur-sm px-4 py-2.5">
      <StatItem
        icon={Download}
        label={t('stats.active', 'Active')}
        value={stats.active}
        subValue={stats.totalSpeed > 0 ? formatSpeed(stats.totalSpeed) : undefined}
        highlight={stats.active > 0}
      />
      <div className="h-4 w-px bg-white/[0.06]" />
      <StatItem
        icon={Clock}
        label={t('stats.pending', 'Pending')}
        value={stats.pending}
      />
      <div className="h-4 w-px bg-white/[0.06]" />
      <StatItem
        icon={CheckCircle}
        label={t('stats.completed', 'Completed')}
        value={stats.completed}
      />
      <div className="h-4 w-px bg-white/[0.06]" />
      <StatItem
        icon={HardDrive}
        label={t('stats.downloaded', 'Total')}
        value={formatBytes(stats.totalSize)}
        isText
      />
    </div>
  );
}

interface StatItemProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  subValue?: string;
  highlight?: boolean;
  isText?: boolean;
}

function StatItem({ icon: Icon, label, value, subValue, highlight, isText }: StatItemProps) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-3.5 w-3.5 text-foreground-muted" />
      <span className="text-xs text-foreground-muted">{label}</span>
      <span className={`font-mono text-xs ${highlight ? 'text-accent' : 'text-foreground'}`}>
        {isText ? value : value}
      </span>
      {subValue && (
        <span className="font-mono text-xs text-accent">
          {subValue}
        </span>
      )}
    </div>
  );
}
