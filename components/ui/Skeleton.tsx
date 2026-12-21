/** Grey shapes shown while a page loads, shaped like what is coming so nothing jumps. */

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

/** Appears only if loading drags on: the free server takes a while to wake after a quiet spell. */
function SlowNote() {
  return <p className="skeleton-slow" role="status">Waking up the server. This can take up to a minute the first time.</p>;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 pb-10 pt-24" role="status" aria-label="Loading">
      <Skeleton className="h-52 rounded-3xl sm:h-72" />
      <Skeleton className="h-6 w-44 rounded-full" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="aspect-[2/3] rounded-2xl" />
            <Skeleton className="h-4 w-3/4 rounded-full" />
          </div>
        ))}
      </div>
      <SlowNote />
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 pb-10 pt-24" role="status" aria-label="Loading">
      <Skeleton className="h-64 rounded-3xl sm:h-80" />
      <Skeleton className="h-8 w-2/3 rounded-full" />
      <div className="flex gap-2">
        {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-7 w-20 rounded-full" />)}
      </div>
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-12 rounded-2xl" />
    </div>
  );
}

export function SeatSkeleton() {
  return (
    <div className="mx-auto max-w-md space-y-3 px-4 py-10" role="status" aria-label="Loading seat layout">
      <Skeleton className="mx-auto h-3 w-2/3 rounded-full" />
      {Array.from({ length: 7 }, (_, row) => (
        <div key={row} className="flex justify-center gap-2">
          {Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-7 w-7 rounded-md" />)}
        </div>
      ))}
    </div>
  );
}

export function TicketSkeletonCard() {
  return (
    <div className="mx-auto max-w-sm space-y-3 px-4 pb-10 pt-24" role="status" aria-label="Loading ticket">
      <Skeleton className="h-20 rounded-3xl" />
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="mx-auto h-56 w-56 rounded-2xl" />
    </div>
  );
}
