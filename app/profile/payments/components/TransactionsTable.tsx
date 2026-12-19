import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useThemeStore } from "@/store/themeStore";
import type { PaymentStatus, PaymentTransaction } from "../types";
import { Eye, X } from "lucide-react";

type TransactionsTableProps = {
  payments: PaymentTransaction[];
  onBackToRecent: () => void;
  onLoadMore: () => void;
  hasMore: boolean;
  loadingMore: boolean;
};

export default function TransactionsTable({
  payments,
  onBackToRecent,
  onLoadMore,
  hasMore,
  loadingMore,
}: TransactionsTableProps) {
  const mode = useThemeStore((state) => state.mode);
  const dark = mode === "dark";
  const [openFilterModal, setOpenFilterModal] = useState(false);
  useEscapeKey(openFilterModal, () => setOpenFilterModal(false));
  const [selectedStatuses, setSelectedStatuses] = useState<PaymentStatus[]>([]);
  const [selectedShowTypes, setSelectedShowTypes] = useState<string[]>([]);
  const [viewing, setViewing] = useState<PaymentTransaction | null>(null);
  useEscapeKey(viewing !== null, () => setViewing(null));

  const statusOptions: PaymentStatus[] = ["Success", "Failed", "Refunded"];
  const showTypeOptions = useMemo(() => {
    const values = new Set(
      payments.map((payment) => {
        const value = String(payment.showType || "").trim();
        return value || "N/A";
      })
    );
    return Array.from(values);
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const currentShowType = String(payment.showType || "").trim() || "N/A";
      const statusMatch =
        selectedStatuses.length === 0 || selectedStatuses.includes(payment.status);
      const showTypeMatch =
        selectedShowTypes.length === 0 || selectedShowTypes.includes(currentShowType);
      return statusMatch && showTypeMatch;
    });
  }, [payments, selectedShowTypes, selectedStatuses]);

  const toggleStatus = (status: PaymentStatus) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status]
    );
  };

  const toggleShowType = (showType: string) => {
    setSelectedShowTypes((prev) =>
      prev.includes(showType)
        ? prev.filter((item) => item !== showType)
        : [...prev, showType]
    );
  };

  const clearFilters = () => {
    setSelectedStatuses([]);
    setSelectedShowTypes([]);
  };

  const activeFilterCount = selectedStatuses.length + selectedShowTypes.length;

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const secondaryBtn = dark
    ? "bg-white/8 text-zinc-100 hover:bg-white/12"
    : "bg-slate-100 text-slate-700 hover:bg-slate-200";
  const statusClass = (status: PaymentStatus) =>
    status === "Success"
      ? dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
      : status === "Refunded"
        ? dark ? "bg-amber-500/15 text-amber-300" : "bg-amber-50 text-amber-700"
        : dark ? "bg-rose-500/15 text-rose-300" : "bg-rose-50 text-rose-700";
  const filterPill = (selected: boolean) =>
    `cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
      selected ? "bg-indigo-600 text-white" : secondaryBtn
    }`;

  return (
    <section
      className={`rounded-3xl border p-5 select-none ${
        dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className={`text-base font-semibold tracking-tight ${strong}`}>All Transactions</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenFilterModal(true)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeFilterCount > 0
                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                : secondaryBtn
            }`}
          >
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
          <button
            onClick={onBackToRecent}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${secondaryBtn}`}
          >
            Back to recent
          </button>
        </div>
      </div>

      <div className={`max-h-[460px] overflow-auto rounded-2xl border ${dark ? "border-white/10" : "border-slate-200"}`}>
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className={`sticky top-0 z-10 ${dark ? "bg-zinc-900" : "bg-slate-50"}`}>
            <tr className={`border-b text-[10px] uppercase tracking-[0.18em] ${dark ? "border-white/10 text-zinc-400" : "border-slate-200 text-slate-500"}`}>
              <th className="px-3 py-2 font-bold">Transaction</th>
              <th className="px-3 py-2 font-bold">Date</th>
              <th className="px-3 py-2 font-bold">Status</th>
              <th className="px-3 py-2 text-right font-bold">Amount</th>
              <th className="px-3 py-2 text-right font-bold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={`divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
            {filteredPayments.length === 0 && (
              <tr>
                <td colSpan={5} className={`px-4 py-8 text-center text-sm ${muted}`}>
                  No transactions found.
                </td>
              </tr>
            )}
            {filteredPayments.map((payment) => (
              <tr key={payment.id} className={`transition ${dark ? "hover:bg-white/4" : "hover:bg-slate-50"}`}>
                <td className="max-w-[260px] px-3 py-2">
                  <p className={`truncate text-[13px] font-medium ${strong}`}>{payment.title}</p>
                  <p className={`truncate text-[10.5px] ${muted}`}>{payment.id}</p>
                </td>
                <td className={`whitespace-nowrap px-3 py-2 text-xs ${muted}`}>{payment.date}</td>
                <td className="px-3 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass(payment.status)}`}>
                    {payment.status}
                  </span>
                </td>
                <td className={`whitespace-nowrap px-3 py-2 text-right text-[13px] font-semibold tabular-nums ${strong}`}>₹{payment.amount}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => setViewing(payment)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${secondaryBtn}`}
                  >
                    <Eye className="h-3 w-3" />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {openFilterModal &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center px-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}
            onClick={() => setOpenFilterModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Filter transactions"
              className={`w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl ${
                dark ? "border-white/10 bg-zinc-950 text-zinc-50" : "border-slate-200 bg-white text-slate-900"
              }`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${dark ? "border-white/10" : "border-slate-100"}`}>
                <div>
                  <h3 className="text-base font-semibold tracking-tight">Filter Transactions</h3>
                  <p className={`mt-0.5 text-xs ${muted}`}>Filter by show type and payment status.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenFilterModal(false)}
                  aria-label="Close"
                  className={`cursor-pointer rounded-full p-2 transition ${secondaryBtn}`}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-5 px-5 py-4">
                <div>
                  <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${muted}`}>Show Type</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {showTypeOptions.map((showType) => (
                      <button
                        key={showType}
                        type="button"
                        onClick={() => toggleShowType(showType)}
                        className={filterPill(selectedShowTypes.includes(showType))}
                      >
                        {showType}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${muted}`}>Status</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {statusOptions.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => toggleStatus(status)}
                        className={filterPill(selectedStatuses.includes(status))}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`flex items-center justify-end gap-2 border-t px-5 py-4 ${dark ? "border-white/10" : "border-slate-100"}`}>
                <button
                  type="button"
                  onClick={clearFilters}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold ${secondaryBtn}`}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setOpenFilterModal(false)}
                  className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {viewing &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center px-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}
            onClick={() => setViewing(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Payment details"
              className={`w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl ${dark ? "border-white/10 bg-zinc-950 text-zinc-50" : "border-slate-200 bg-white text-slate-900"}`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${dark ? "border-white/10" : "border-slate-100"}`}>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold tracking-tight">{viewing.title}</h3>
                  <p className={`mt-0.5 text-xs ${muted}`}>Payment details</p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  aria-label="Close"
                  className={`cursor-pointer rounded-full p-2 transition ${secondaryBtn}`}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-semibold tabular-nums">₹{viewing.amount}</p>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(viewing.status)}`}>
                    {viewing.status}
                  </span>
                </div>
                <dl className={`mt-4 divide-y text-sm ${dark ? "divide-white/8" : "divide-slate-100"}`}>
                  {[
                    ["Transaction ID", viewing.id],
                    ["Date & time", viewing.date],
                    ["Type", viewing.showType || "N/A"],
                    ["Payment method", viewing.method],
                    ...(viewing.details ? [["Details", viewing.details]] : []),
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 py-2.5">
                      <dt className={`shrink-0 text-xs ${muted}`}>{label}</dt>
                      <dd className={`min-w-0 break-all text-right text-[13px] font-medium ${strong}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className={`flex justify-end border-t px-5 py-3.5 ${dark ? "border-white/10" : "border-slate-100"}`}>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={onLoadMore}
            disabled={loadingMore}
            className={`cursor-pointer rounded-full px-5 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${secondaryBtn}`}
          >
            {loadingMore ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </section>
  );
}
