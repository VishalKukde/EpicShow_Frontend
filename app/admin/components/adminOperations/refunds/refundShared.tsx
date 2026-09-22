"use client";

import type { ReactNode } from "react";

/** One row of `/admin/orders`, shared by the refund queue and the settled-refund ledger. */
export type RefundRow = {
    _id: string;
    orderId: string;
    paymentId: string;
    bookingId: string;
    userName: string;
    userEmail: string;
    bookingStatus: "cancelled" | "pending" | "paid" | "failed" | "expired" | "unknown";
    totalAmount: number;
    paymentStatus: "paid" | "failed" | "refunded" | "refund_initiated";
    paymentMethod: string;
    ticketCount: number;
    createdDate: string;
    /** When the payment row was last written — for a refunded order, when it settled. */
    settledDate?: string;
    bookingType?: string;
    bookingTitle?: string;
    bookingVenue?: string;
    bookingDate?: string;
    bookingSlot?: string;
    seatIds?: string[];
    coupon?: string;
    couponDiscount?: number;
    rewardPointsRedeemed?: number;
    rewardDiscount?: number;
    refundId?: string;
    currency?: string;
};

export type RefundStats = {
    totalOrders: number;
    totalRevenue: number;
    ticketsSold: number;
    refundInitiatedOrders: number;
    refundedOrders?: number;
    refundedAmount?: number;
};

export type RefundsResponse = {
    data: RefundRow[];
    filters: { methods: string[] };
    stats: RefundStats;
    pagination: { page: number; limit: number; total: number; totalPages: number; hasMore: boolean };
};

export function formatDecimalCurrency(val: number) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(val || 0);
}

export function formatInteger(val: number) {
    return new Intl.NumberFormat("en-IN").format(Math.floor(val || 0));
}

export function formatDate(value?: string) {
    if (!value) return "—";
    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

export function methodLabel(value: string) {
    if (!value) return "Wallet";
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function statusLabel(value: string) {
    if (!value) return "Unknown";
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

/** Matches a row against a free-text search across its identifiers and customer. */
export function matchesRefundSearch(row: RefundRow, term: string) {
    const needle = term.toLowerCase().trim();
    if (!needle) return true;
    return [row.userName, row.userEmail, row.bookingId, row.orderId, row.paymentId, row.refundId]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(needle));
}

export function ModernRefundKpiCard({
    accent,
    icon,
    label,
    sublabel,
    value,
}: {
    accent: string;
    icon: ReactNode;
    label: string;
    sublabel: string;
    value: string;
}) {
    return (
        <div
            className="admin-kpi-card select-none"
            style={{
                background: "var(--admin-surface)",
                border: "1px solid var(--admin-border)",
                borderRadius: 16,
                padding: "14px 16px",
                minHeight: 104,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 10px 28px rgba(15,13,26,.035)",
                transition: "all 0.2s ease",
            }}
        >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                    style={{
                        color: "var(--admin-text-muted)",
                        fontSize: 10.5,
                        fontWeight: 800,
                        letterSpacing: ".06em",
                        textTransform: "uppercase",
                    }}
                >
                    {label}
                </span>
                <div
                    style={{
                        width: 30,
                        height: 30,
                        borderRadius: 9,
                        background: `${accent}18`,
                        color: accent,
                        display: "grid",
                        placeItems: "center",
                    }}
                >
                    {icon}
                </div>
            </div>
            <div>
                <p
                    style={{
                        margin: 0,
                        color: "var(--admin-text)",
                        fontSize: 21,
                        fontWeight: 900,
                        letterSpacing: "-.02em",
                        lineHeight: 1.1,
                    }}
                >
                    {value}
                </p>
                <p
                    style={{
                        margin: "3px 0 0",
                        color: "var(--admin-text-muted)",
                        fontSize: 10.5,
                        fontWeight: 600,
                    }}
                >
                    {sublabel}
                </p>
            </div>
        </div>
    );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 m-0">
                {title}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
        </div>
    );
}

export function Metric({
    label,
    value,
    tone,
}: {
    label: string;
    value: string;
    tone?: "rose" | "emerald";
}) {
    const toneClass =
        tone === "rose"
            ? "text-rose-600 dark:text-rose-400"
            : tone === "emerald"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-900 dark:text-white";

    return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
            <p className="m-0 text-[10px] font-black uppercase tracking-[.06em] text-slate-500 dark:text-slate-400">
                {label}
            </p>
            <p className={`mt-1 text-[15px] font-black m-0 ${toneClass}`} style={{ overflowWrap: "anywhere" }}>
                {value}
            </p>
        </div>
    );
}

export function SeatPanel({ seats }: { seats: string[] }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 m-0">
                Seats Allocated
            </p>
            <div className="flex flex-wrap gap-1.5">
                {seats.length ? (
                    seats.map((seat) => (
                        <span
                            key={seat}
                            className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-black text-amber-600 dark:text-amber-400"
                        >
                            {seat}
                        </span>
                    ))
                ) : (
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        No seat data available
                    </span>
                )}
            </div>
        </div>
    );
}

export function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0">
            <p className="m-0 text-[10px] font-black uppercase tracking-[.06em] text-slate-500 dark:text-slate-400">
                {label}
            </p>
            <p
                className="mt-1 text-xs font-extrabold text-slate-800 dark:text-slate-200 m-0"
                style={{ overflowWrap: "anywhere" }}
            >
                {value || "-"}
            </p>
        </div>
    );
}

export const cellStyle: React.CSSProperties = {
    padding: "12px 14px",
    borderBottom: "1px solid var(--admin-border)",
    color: "var(--admin-text)",
    fontSize: 12,
    verticalAlign: "middle",
};

export function pageButtonStyle(disabled: boolean): React.CSSProperties {
    return {
        border: "1px solid var(--admin-border)",
        background: disabled ? "var(--admin-soft-solid)" : "var(--admin-surface)",
        color: disabled ? "var(--admin-text-muted)" : "var(--admin-text)",
        borderRadius: 8,
        padding: "6px 12px",
        fontSize: 12,
        fontWeight: 800,
        cursor: disabled ? "not-allowed" : "pointer",
    };
}

export const tableHeadCellStyle: React.CSSProperties = {
    padding: "12px 14px",
    color: "var(--admin-text-secondary)",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: ".06em",
    textTransform: "uppercase",
    textAlign: "left",
    whiteSpace: "nowrap",
    borderBottom: "1px solid var(--admin-border)",
    background: "var(--admin-surface)",
};

export const searchInputStyle: React.CSSProperties = {
    background: "var(--admin-soft-solid)",
    border: "1px solid var(--admin-border)",
    borderRadius: 10,
    padding: "8px 12px 8px 34px",
    color: "var(--admin-text)",
    fontSize: 12,
    fontWeight: 600,
    width: 220,
    outline: "none",
};
