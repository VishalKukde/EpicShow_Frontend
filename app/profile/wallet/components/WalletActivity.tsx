import { ArrowDownLeft, ArrowUpRight, RefreshCw } from "lucide-react";
import type { WalletTransaction } from "../constants";

type WalletActivityProps = {
  mode: "light" | "dark";
  transactions: WalletTransaction[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onRefresh?: () => void;
};

export default function WalletActivity({
  mode,
  transactions,
  loading,
  loadingMore,
  hasMore,
  onLoadMore,
  onRefresh,
}: WalletActivityProps) {
  const isDark = mode === "dark";

  const strong = isDark ? "text-zinc-50" : "text-slate-900";
  const muted = isDark ? "text-zinc-400" : "text-slate-500";

  return (
    <section className={`flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border p-4 sm:p-5 ${isDark ? "border-white/10 bg-gradient-to-b from-zinc-900 to-zinc-950" : "border-slate-200 bg-white"}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className={`text-base font-semibold ${strong}`}>Wallet activity</h2>
          <p className={`text-xs ${muted}`}>Latest credits and debits</p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
              isDark ? "bg-white/8 text-zinc-200 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
            title="Refresh transactions"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5">
        {loading && (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={`wallet-txn-skeleton-${index}`} className={`flex animate-pulse items-center gap-3 rounded-2xl border p-3.5 ${isDark ? "border-white/8" : "border-slate-100"}`}>
                <div className={`h-10 w-10 rounded-xl ${isDark ? "bg-zinc-800" : "bg-slate-200"}`} />
                <div className="flex-1 space-y-2">
                  <div className={`h-3 w-2/3 rounded ${isDark ? "bg-zinc-800" : "bg-slate-200"}`} />
                  <div className={`h-2.5 w-1/3 rounded ${isDark ? "bg-zinc-800" : "bg-slate-200"}`} />
                </div>
                <div className={`h-5 w-16 rounded-full ${isDark ? "bg-zinc-800" : "bg-slate-200"}`} />
              </div>
            ))}
          </div>
        )}

        {!loading && transactions.length === 0 && (
          <div className={`flex flex-col items-center rounded-2xl border border-dashed px-4 py-12 text-center ${isDark ? "border-white/10" : "border-slate-200"}`}>
            <span className={`grid h-12 w-12 place-items-center rounded-2xl ${isDark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
              <ArrowDownLeft className="h-5 w-5" />
            </span>
            <p className={`mt-3 text-sm font-semibold ${strong}`}>No transactions yet</p>
            <p className={`mt-1 text-xs ${muted}`}>Top-ups, refunds and payments will show up here.</p>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reload
              </button>
            )}
          </div>
        )}

        {!loading && transactions.length > 0 && (
          <>
            <div className="max-h-[60vh] min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1 lg:max-h-none">
              {transactions.map((txn) => {
                const isCredit = txn.type === "credit";
                return (
                  <article
                    key={txn.id}
                    className={`flex items-center gap-3.5 rounded-2xl border p-3.5 transition ${
                      isDark ? "border-white/8 bg-white/[0.03] hover:bg-white/[0.05]" : "border-slate-100 bg-slate-50/60 hover:bg-white hover:shadow-sm"
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        isCredit
                          ? isDark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-100 text-emerald-700"
                          : isDark ? "bg-white/8 text-zinc-300" : "bg-slate-200/70 text-slate-600"
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-semibold ${strong}`}>{txn.title}</p>
                      <p className={`mt-0.5 truncate text-[11px] ${muted}`}>
                        {txn.date} · {txn.id}
                      </p>
                    </div>
                    <p
                      className={`shrink-0 text-sm font-bold tabular-nums ${
                        isCredit ? (isDark ? "text-emerald-300" : "text-emerald-600") : strong
                      }`}
                    >
                      {isCredit ? "+" : "−"}₹{txn.amount.toFixed(2)}
                    </p>
                  </article>
                );
              })}
            </div>

            {(hasMore || loadingMore) && (
              <div className="flex flex-col items-center justify-center gap-2 pt-2">
                {hasMore && !loadingMore ? (
                  <button
                    type="button"
                    onClick={onLoadMore}
                    className={`cursor-pointer rounded-full px-6 py-2 text-xs font-semibold transition ${
                      isDark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-900 text-white hover:bg-black"
                    }`}
                  >
                    Load more
                  </button>
                ) : null}
                {loadingMore ? (
                  <div className={`inline-flex items-center gap-2 text-xs font-medium ${muted}`}>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-500" />
                    Loading more activity…
                  </div>
                ) : null}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
