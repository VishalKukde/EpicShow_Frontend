export default function TicketSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200/70 dark:border-zinc-800">
      <div className="aspect-[2/3] bg-gray-200 dark:bg-zinc-800" />
      <div className="space-y-1.5 p-2.5">
        <div className="h-3.5 w-3/4 rounded bg-gray-200 dark:bg-zinc-800" />
        <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}
