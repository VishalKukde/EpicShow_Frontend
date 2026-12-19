"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, Loader2, RotateCcw, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { useThemeStore } from "@/store/themeStore";

type RefundItem = {
  id: string;
  bookingId: string;
  orderId: string;
  paymentId: string;
  refundId: string;
  status: "refunded" | "refund_initiated";
  refundAmount: number;
  paymentAmount: number;
  currency: string;
  paymentMethod: string;
  bookingStatus: string;
  bookingType: string;
  bookingTitle: string;
  bookingVenue: string;
  bookingDate?: string;
  bookingSlot?: string;
  seatIds: string[];
  ticketCount: number;
  coupon?: string;
  couponDiscount: number;
  rewardPointsRedeemed: number;
  rewardDiscount: number;
  walletBalanceAfter?: number;
  note?: string;
  bookedAt?: string;
  refundedAt: string;
};

type RefundsResponse = {
  refunds?: RefundItem[];
  stats?: {
    totalRefunds: number;
    totalAmount: number;
    completed: number;
    pending: number;
    byType: { type: string; count: number; amount: number }[];
  };
  pagination?: {
    page: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
};

const PAGE_SIZE = 6;

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatCurrency(value: number) {
  return currency.format(Number(value || 0));
}

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function labelize(value?: string) {
  if (!value) return "-";
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function RefundPage() {
  const { user } = useAuth();
  const dark = useThemeStore((s) => s.mode === "dark");
  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [stats, setStats] = useState<RefundsResponse["stats"] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const fetchRefunds = useCallback(async (nextPage: number, append: boolean) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setRefunds([]);
    }
    setError("");

    try {
      const query = new URLSearchParams({
        page: String(nextPage),
        limit: String(PAGE_SIZE),
      });
      const payload = (await apiFetch(`/refunds?${query.toString()}`, {
        notifyOnError: false,
      })) as RefundsResponse;

      const nextRefunds = payload.refunds || [];
      setRefunds((prev) => (append ? [...prev, ...nextRefunds] : nextRefunds));
      setStats(payload.stats || null);
      setHasMore(Boolean(payload.pagination?.hasMore));
      setPage(nextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load refund history");
      if (!append) setRefunds([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void fetchRefunds(1, false);
  }, [fetchRefunds, user?.id]);

  const byType = useMemo(() => stats?.byType || [], [stats?.byType]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div className="space-y-3 px-3 py-1 pb-4 select-none sm:px-4 lg:px-0">
      <ProfilePageHeader icon={RotateCcw} title="Refund history" subtitle="Refunds credited to your wallet across movies, sports, events and gaming." />
      {/* Compact summary */}
      <section
        className={`grid grid-cols-2 divide-x rounded-2xl border sm:grid-cols-4 ${
          dark ? "divide-white/8 border-white/10 bg-zinc-900/60" : "divide-slate-100 border-slate-200 bg-white"
        }`}
      >
        <Summary dark={dark} label="Total refunded" value={formatCurrency(stats?.totalAmount || 0)} />
        <Summary dark={dark} label="Records" value={String(stats?.totalRefunds || 0)} />
        <Summary dark={dark} label="Completed" value={String(stats?.completed || 0)} />
        <Summary dark={dark} label="Processing" value={String(stats?.pending || 0)} />
      </section>

      {byType.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {byType.map((item) => (
            <span
              key={item.type}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                dark ? "bg-white/8 text-zinc-200" : "bg-indigo-50 text-indigo-800"
              }`}
            >
              {labelize(item.type)}
              <span className={dark ? "text-zinc-400" : "text-indigo-500"}>
                {item.count} · {formatCurrency(item.amount)}
              </span>
            </span>
          ))}
        </div>
      ) : null}

      <section className={`overflow-hidden rounded-2xl border ${dark ? "border-white/10 bg-zinc-900/60" : "border-slate-200 bg-white"}`}>
        {error ? (
          <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="divide-y divide-slate-100 dark:divide-white/8">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={`refund-skeleton-${index}`} className="flex animate-pulse items-center gap-3 px-4 py-3">
                <div className={`h-9 w-9 rounded-xl ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                <div className="flex-1 space-y-2">
                  <div className={`h-3 w-1/2 rounded ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                  <div className={`h-2.5 w-1/3 rounded ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                </div>
                <div className={`h-6 w-16 rounded-full ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
              </div>
            ))}
          </div>
        ) : refunds.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className={`grid h-12 w-12 place-items-center rounded-2xl ${dark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
              <RotateCcw className="h-5 w-5" />
            </span>
            <p className={`mt-3 text-sm font-semibold ${strong}`}>No refunds yet</p>
            <p className={`mt-1 text-xs ${muted}`}>Refunds for cancelled bookings will appear here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/8">
            {refunds.map((refund) => (
              <RefundRow key={refund.id} dark={dark} refund={refund} onView={() => setSelectedId(refund.id)} />
            ))}
          </ul>
        )}

        {(hasMore || loadingMore) && !loading ? (
          <div className={`flex justify-center border-t px-4 py-3 ${dark ? "border-white/8" : "border-slate-100"}`}>
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void fetchRefunds(page + 1, true)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-900 text-white hover:bg-black"
              }`}
            >
              {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          </div>
        ) : null}
      </section>

      {selectedId ? <RefundDetailsModal id={selectedId} dark={dark} onClose={() => setSelectedId(null)} /> : null}
    </div>
  );
}

function Summary({ dark, label, value }: { dark: boolean; label: string; value: string }) {
  return (
    <div className="px-4 py-3">
      <p className={`text-[10px] font-bold uppercase tracking-[0.16em] ${dark ? "text-zinc-500" : "text-slate-400"}`}>{label}</p>
      <p className={`mt-0.5 truncate text-base font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>{value}</p>
    </div>
  );
}

function StatusChip({ completed, dark }: { completed: boolean; dark: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
        completed
          ? dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
          : dark ? "bg-amber-500/15 text-amber-300" : "bg-amber-50 text-amber-700"
      }`}
    >
      {completed ? "Refunded" : "Processing"}
    </span>
  );
}

function RefundRow({ refund, dark, onView }: { refund: RefundItem; dark: boolean; onView: () => void }) {
  const completed = refund.status === "refunded";
  return (
    <li className={`flex items-center gap-3 px-4 py-3 transition ${dark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50/70"}`}>
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${dark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
        <RotateCcw className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>{refund.bookingTitle}</p>
        <p className={`mt-0.5 truncate text-[11px] ${dark ? "text-zinc-400" : "text-slate-500"}`}>
          {labelize(refund.bookingType)} · {formatDate(refund.refundedAt)}
        </p>
      </div>
      <StatusChip completed={completed} dark={dark} />
      <p className={`w-24 shrink-0 text-right text-sm font-bold tabular-nums ${dark ? "text-emerald-300" : "text-emerald-600"}`}>
        {formatCurrency(refund.refundAmount)}
      </p>
      <button
        type="button"
        onClick={onView}
        className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
          dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
        }`}
      >
        <Eye className="h-3.5 w-3.5" />
        View
      </button>
    </li>
  );
}

function RefundDetailsModal({ id, dark, onClose }: { id: string; dark: boolean; onClose: () => void }) {
  const [refund, setRefund] = useState<RefundItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const payload = (await apiFetch(`/refunds/${id}`, { notifyOnError: false })) as { refund?: RefundItem };
        if (cancelled) return;
        if (!payload.refund) throw new Error("Refund not found");
        setRefund(payload.refund);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load refund");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const savings = refund ? Number((refund.couponDiscount || 0) + (refund.rewardDiscount || 0)) : 0;

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      onClick={onClose}
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Refund details"
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border shadow-2xl ${
          dark ? "border-white/10 bg-zinc-950" : "border-slate-200 bg-white"
        }`}
      >
        <div className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${dark ? "border-white/8" : "border-slate-100"}`}>
          <div className="min-w-0">
            <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${muted}`}>Refund details</p>
            <h3 className={`mt-0.5 truncate text-base font-semibold ${strong}`}>
              {loading ? "Loading…" : refund?.bookingTitle || "Refund"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full transition ${
              dark ? "text-zinc-400 hover:bg-white/8 hover:text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={`h-9 animate-pulse rounded-xl ${dark ? "bg-zinc-800" : "bg-slate-100"}`} />
              ))}
            </div>
          ) : error || !refund ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error || "Refund not found"}
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`flex items-center justify-between rounded-2xl p-4 ${dark ? "bg-emerald-500/10" : "bg-emerald-50"}`}>
                <div>
                  <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "text-emerald-300" : "text-emerald-700"}`}>Credited to wallet</p>
                  <p className={`mt-0.5 text-2xl font-semibold ${strong}`}>{formatCurrency(refund.refundAmount)}</p>
                </div>
                <StatusChip completed={refund.status === "refunded"} dark={dark} />
              </div>

              <dl className="space-y-0">
                <ModalRow dark={dark} label="Booking" value={refund.bookingTitle} />
                <ModalRow dark={dark} label="Type" value={labelize(refund.bookingType)} />
                <ModalRow dark={dark} label="Venue" value={refund.bookingVenue} />
                <ModalRow dark={dark} label="Show date" value={[refund.bookingDate, refund.bookingSlot].filter(Boolean).join(" at ") || "-"} />
                <ModalRow dark={dark} label="Seats" value={refund.seatIds?.length ? refund.seatIds.join(", ") : `${refund.ticketCount || 0} ticket(s)`} />
                <ModalRow dark={dark} label="Paid" value={`${labelize(refund.paymentMethod)} · ${formatCurrency(refund.paymentAmount)}`} />
                <ModalRow dark={dark} label="Savings applied" value={savings ? formatCurrency(savings) : "-"} />
                <ModalRow dark={dark} label="Booked on" value={formatDate(refund.bookedAt)} />
                <ModalRow dark={dark} label="Refunded on" value={formatDate(refund.refundedAt)} />
                {refund.walletBalanceAfter !== undefined ? (
                  <ModalRow dark={dark} label="Wallet balance after" value={formatCurrency(refund.walletBalanceAfter)} />
                ) : null}
                <ModalRow dark={dark} label="Booking status" value={labelize(refund.bookingStatus)} />
                {refund.note ? <ModalRow dark={dark} label="Note" value={refund.note} /> : null}
              </dl>

              <div className={`space-y-2 rounded-2xl border p-3.5 text-[11px] ${dark ? "border-white/8 bg-white/[0.03]" : "border-slate-100 bg-slate-50"}`}>
                <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${muted}`}>Reference IDs</p>
                <IdLine dark={dark} label="Booking" value={refund.bookingId} />
                <IdLine dark={dark} label="Order" value={refund.orderId} />
                <IdLine dark={dark} label="Payment" value={refund.paymentId} />
                <IdLine dark={dark} label="Refund" value={refund.refundId} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ModalRow({ dark, label, value }: { dark: boolean; label: string; value: string }) {
  return (
    <div className={`flex items-start justify-between gap-4 border-b py-2 last:border-b-0 ${dark ? "border-white/8" : "border-slate-100"}`}>
      <dt className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>{label}</dt>
      <dd className={`min-w-0 break-words text-right text-sm font-medium ${dark ? "text-zinc-100" : "text-slate-900"}`}>{value || "-"}</dd>
    </div>
  );
}

function IdLine({ dark, label, value }: { dark: boolean; label: string; value?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className={dark ? "text-zinc-500" : "text-slate-400"}>{label}</span>
      <span className={`min-w-0 break-all text-right font-mono ${dark ? "text-zinc-200" : "text-slate-700"}`}>{value || "-"}</span>
    </div>
  );
}
