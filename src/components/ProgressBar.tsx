import * as Progress from '@radix-ui/react-progress';
import { cn } from '../lib/utils';
import type { DownloadStatus } from '../types';

interface ProgressBarProps {
  value: number;
  status: DownloadStatus;
}

const statusStyles: Record<DownloadStatus, string> = {
  pending: 'bg-white/20',
  downloading: 'bg-accent shadow-[0_0_8px_rgba(94,106,210,0.5)]',
  paused: 'bg-amber-500',
  completed: 'bg-green-500',
  failed: 'bg-red-500',
  cancelled: 'bg-white/20',
};

export default function ProgressBar({ value, status }: ProgressBarProps) {
  return (
    <Progress.Root
      className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]"
      value={value}
    >
      <Progress.Indicator
        className={cn(
          'h-full rounded-full transition-all duration-300 ease-out',
          statusStyles[status]
        )}
        style={{ width: `${value}%` }}
      />
    </Progress.Root>
  );
}
