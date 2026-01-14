export default function DownloadSkeleton() {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-background-elevated p-4">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-white/[0.05] animate-pulse" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-48 rounded bg-white/[0.05] animate-pulse" />
            <div className="h-5 w-20 rounded-full bg-white/[0.05] animate-pulse" />
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-white/[0.05] animate-pulse" />
          <div className="mt-3 flex items-center justify-between">
            <div className="h-3 w-32 rounded bg-white/[0.05] animate-pulse" />
            <div className="h-3 w-24 rounded bg-white/[0.05] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DownloadListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <DownloadSkeleton key={i} />
      ))}
    </div>
  );
}
