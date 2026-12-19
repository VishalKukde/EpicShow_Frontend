import { ArrowUpRight, Receipt } from "lucide-react";
import type { PaymentTransaction } from "../types";
import { useThemeStore } from "@/store/themeStore";

type RecentTransactionsCardProps = {
  payments: PaymentTransaction[];
  onViewAll: () => void;
  loading: boolean;
};

export default function RecentTransactionsCard({
  payments,
  onViewAll,
  loading,
}: RecentTransactionsCardProps) {
  const dark = useThemeStore((s) => s.mode === "dark");
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const bone = dark ? "bg-white/8" : "bg-slate-200";

  const statusClass = (status: PaymentTransaction["status"]) =>
    status === "Success"
      ? dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
      : status === "Refunded"
        ? dark ? "bg-amber-500/15 text-amber-300" : "bg-amber-50 text-amber-700"
        : dark ? "bg-rose-500/15 text-rose-300" : "bg-rose-50 text-rose-700";

  return (
    <div
      className={`rounded-3xl border p-5 xl:col-span-2 ${
        dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <h2 className={`text-base font-semibold tracking-tight ${strong}`}>Recent Transactions</h2>
          <p className={`text-xs ${muted}`}>Your latest payment activity</p>
        </div>
        <button
          onClick={onViewAll}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          View all
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className={`divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
        {loading &&
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={`payment-skeleton-${idx}`} className="flex animate-pulse items-center gap-3 py-3">
              <div className={`h-10 w-10 shrink-0 rounded-xl ${bone}`} />
              <div className="flex-1 space-y-2">
                <div className={`h-3 w-40 max-w-full rounded ${bone}`} />
                <div className={`h-2.5 w-28 rounded ${bone}`} />
              </div>
              <div className={`h-4 w-14 rounded ${bone}`} />
            </div>
          ))}

        {!loading && payments.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${dark ? "bg-white/8 text-zinc-400" : "bg-slate-100 text-slate-500"}`}>
              <Receipt className="h-5 w-5" />
            </span>
            <p className={`text-sm ${muted}`}>No payment transactions yet.</p>
          </div>
        )}

        {!loading &&
          payments.map((payment) => (
            <article key={payment.id} className="flex items-center gap-3 py-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
                }`}
              >
                <Receipt className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-semibold ${strong}`}>{payment.title}</p>
                {payment.details && <p className={`truncate text-xs ${muted}`}>{payment.details}</p>}
                <p className={`truncate text-[11px] ${muted}`}>
                  {payment.id} • {payment.date}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"}`}>
                    {payment.showType}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"}`}>
                    {payment.method}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass(payment.status)}`}>
                    {payment.status}
                  </span>
                </div>
              </div>
              <p className={`shrink-0 text-sm font-semibold ${strong}`}>₹{payment.amount}</p>
            </article>
          ))}
      </div>
    </div>
  );
}
