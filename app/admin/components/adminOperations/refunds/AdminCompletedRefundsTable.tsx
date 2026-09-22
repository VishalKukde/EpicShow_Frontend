"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, DollarSign, Filter, Search, Ticket, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import AdminFilterModal from "../../shared/AdminFilterModal";
import {
    Detail,
    Metric,
    ModernRefundKpiCard,
    SeatPanel,
    Section,
    cellStyle,
    formatDate,
    formatDecimalCurrency,
    formatInteger,
    matchesRefundSearch,
    methodLabel,
    pageButtonStyle,
    searchInputStyle,
    statusLabel,
    tableHeadCellStyle,
    type RefundRow,
    type RefundsResponse,
} from "./refundShared";

const COLUMNS = [
    "Booking ID",
    "User (Name/Email)",
    "Category",
    "Refunded Amount",
    "Method",
    "Refund ID",
    "Refunded On",
    "Actions",
];

/** Settled refunds — a read-only ledger of money already returned to customers. */
export default function AdminCompletedRefundsTable() {
    const [rows, setRows] = useState<RefundRow[]>([]);
    const [stats, setStats] = useState<RefundsResponse["stats"] | null>(null);
    const [methods, setMethods] = useState<string[]>([]);
    const [method, setMethod] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState<RefundsResponse["pagination"] | null>(null);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState<RefundRow | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const query = useMemo(() => {
        const params = new URLSearchParams({ page: String(page), limit: "10", status: "refunded" });
        if (method) params.set("method", method);
        return params.toString();
    }, [method, page]);

    const loadRefunds = useCallback(() => {
        setLoading(true);
        setError("");

        apiFetch(`/admin/orders?${query}`, { notifyOnError: false })
            .then((payload: RefundsResponse) => {
                setRows(payload.data || []);
                setStats(payload.stats || null);
                setMethods(payload.filters?.methods || []);
                setPagination(payload.pagination || null);
            })
            .catch((err) => setError(err instanceof Error ? err.message : "Failed to load completed refunds"))
            .finally(() => setLoading(false));
    }, [query]);

    useEffect(() => {
        const timer = window.setTimeout(loadRefunds, 0);
        return () => window.clearTimeout(timer);
    }, [loadRefunds]);

    const filteredRows = useMemo(
        () => rows.filter((row) => matchesRefundSearch(row, search)),
        [rows, search]
    );

    const updateMethod = (value: string) => {
        setMethod(value);
        setPage(1);
    };

    const clearFilters = () => {
        setMethod("");
        setSearch("");
        setPage(1);
    };

    const refundedCount = stats?.refundedOrders ?? stats?.totalOrders ?? 0;
    const refundedAmount = stats?.refundedAmount ?? 0;

    return (
        <section style={{ display: "grid", gap: 16 }} className="select-none">
            <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-black text-emerald-600 dark:text-emerald-400 backdrop-blur-md">
                    <CheckCircle2 size={13} strokeWidth={2.5} />
                    <span>Settled Refunds: {formatInteger(refundedCount)}</span>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <ModernRefundKpiCard
                    label="Refunds Completed"
                    value={formatInteger(refundedCount)}
                    sublabel="Bookings fully refunded"
                    accent="#10B981"
                    icon={<CheckCircle2 size={16} />}
                />
                <ModernRefundKpiCard
                    label="Amount Disbursed"
                    value={formatDecimalCurrency(refundedAmount)}
                    sublabel="Total capital returned to customers"
                    accent="#6366F1"
                    icon={<DollarSign size={16} />}
                />
                <ModernRefundKpiCard
                    label="Tickets Released"
                    value={formatInteger(stats?.ticketsSold || 0)}
                    sublabel="Seats returned to inventory"
                    accent="#F59E0B"
                    icon={<Ticket size={16} />}
                />
            </div>

            <div
                className="admin-table-shell"
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 18,
                    overflow: "hidden",
                    boxShadow: "0 18px 50px rgba(15,13,26,.07)",
                    backdropFilter: "blur(16px)",
                }}
            >
                <div
                    style={{
                        padding: "16px 20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        borderBottom: "1px solid var(--admin-border)",
                        background: "var(--admin-soft)",
                        flexWrap: "wrap",
                    }}
                >
                    <div>
                        <p style={{ margin: 0, color: "var(--admin-text)", fontSize: 15, fontWeight: 800 }}>
                            Completed Refund History
                        </p>
                        <p style={{ margin: "3px 0 0", color: "var(--admin-text-secondary)", fontSize: 12, fontWeight: 500 }}>
                            Refunds already settled, with the full payment and booking trail.
                        </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                            <Search
                                size={14}
                                style={{ position: "absolute", left: 12, color: "var(--admin-text-secondary)", pointerEvents: "none" }}
                            />
                            <input
                                type="text"
                                placeholder="Search booking, refund ID, user..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={searchInputStyle}
                            />
                        </div>

                        <button
                            onClick={() => setFiltersOpen(true)}
                            className="cursor-pointer select-none"
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 7,
                                border: "1px solid var(--admin-border)",
                                background: method ? "var(--admin-primary)" : "var(--admin-surface)",
                                color: method ? "#FFFFFF" : "var(--admin-text)",
                                borderRadius: 10,
                                padding: "8px 13px",
                                fontSize: 12,
                                fontWeight: 800,
                            }}
                        >
                            <Filter size={14} />
                            <span>{method ? methodLabel(method) : "Filters"}</span>
                        </button>
                    </div>
                </div>

                {error && (
                    <div
                        style={{
                            padding: "10px 20px",
                            color: "var(--auth-error-text)",
                            background: "var(--auth-error-bg)",
                            fontSize: 12,
                            fontWeight: 700,
                            borderBottom: "1px solid var(--admin-border)",
                        }}
                    >
                        {error}
                    </div>
                )}

                <div style={{ maxHeight: 400, overflowY: "auto", position: "relative" }}>
                    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0, tableLayout: "auto" }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                            <tr style={{ background: "var(--admin-surface)", backdropFilter: "blur(8px)" }}>
                                {COLUMNS.map((head) => (
                                    <th key={head} style={tableHeadCellStyle}>
                                        {head}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading &&
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        <td colSpan={COLUMNS.length} style={{ padding: 18, borderBottom: "1px solid var(--admin-border)" }}>
                                            <div style={{ height: 16, borderRadius: 999, background: "var(--admin-soft)", opacity: 0.6 }} />
                                        </td>
                                    </tr>
                                ))}

                            {!loading && filteredRows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={COLUMNS.length}
                                        style={{ padding: 38, color: "var(--admin-text-secondary)", textAlign: "center", fontWeight: 700 }}
                                    >
                                        No refunds have been completed yet.
                                    </td>
                                </tr>
                            )}

                            {!loading &&
                                filteredRows.map((row) => {
                                    const displayId = row.bookingId || row.orderId || row.paymentId || row._id;
                                    return (
                                        <tr key={row._id} style={{ background: "transparent" }}>
                                            <td style={{ ...cellStyle, maxWidth: 130 }}>
                                                <strong
                                                    title={displayId}
                                                    style={{
                                                        color: "var(--admin-primary)",
                                                        fontSize: 12,
                                                        display: "block",
                                                        maxWidth: 120,
                                                        overflow: "hidden",
                                                        textOverflow: "ellipsis",
                                                        whiteSpace: "nowrap",
                                                    }}
                                                >
                                                    {displayId}
                                                </strong>
                                            </td>
                                            <td style={cellStyle}>
                                                <strong style={{ color: "var(--admin-text)", fontSize: 13 }}>
                                                    {row.userName || "Guest User"}
                                                </strong>
                                                <div style={{ color: "var(--admin-text-secondary)", fontSize: 11.5, marginTop: 1 }}>
                                                    {row.userEmail || "No email"}
                                                </div>
                                            </td>
                                            <td style={cellStyle}>
                                                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                                                    {statusLabel(row.bookingType || "—")}
                                                </span>
                                            </td>
                                            <td style={cellStyle}>
                                                <strong style={{ color: "var(--admin-text)", fontSize: 13 }}>
                                                    {formatDecimalCurrency(row.totalAmount || 0)}
                                                </strong>
                                            </td>
                                            <td style={cellStyle}>{methodLabel(row.paymentMethod)}</td>
                                            <td style={{ ...cellStyle, maxWidth: 150 }}>
                                                <span
                                                    title={row.refundId || "-"}
                                                    style={{
                                                        display: "block",
                                                        maxWidth: 140,
                                                        overflow: "hidden",
                                                        textOverflow: "ellipsis",
                                                        whiteSpace: "nowrap",
                                                        color: "var(--admin-text-secondary)",
                                                        fontFamily: "monospace",
                                                    }}
                                                >
                                                    {row.refundId || "—"}
                                                </span>
                                            </td>
                                            <td style={cellStyle}>{formatDate(row.settledDate || row.createdDate)}</td>
                                            <td style={cellStyle}>
                                                <button
                                                    onClick={() => setSelectedRow(row)}
                                                    style={{
                                                        border: "1px solid var(--admin-border)",
                                                        background: "var(--admin-surface)",
                                                        color: "var(--admin-text)",
                                                        borderRadius: 8,
                                                        padding: "7px 14px",
                                                        fontSize: 11.5,
                                                        fontWeight: 800,
                                                        cursor: "pointer",
                                                    }}
                                                    className="cursor-pointer select-none"
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                        </tbody>
                    </table>
                </div>

                <div
                    style={{
                        padding: "14px 18px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderTop: "1px solid var(--admin-border)",
                        background: "var(--admin-surface)",
                    }}
                >
                    <span style={{ color: "var(--admin-text-secondary)", fontSize: 13 }}>
                        Showing page {pagination?.page || page} of {pagination?.totalPages || 1} • {pagination?.total || 0} records
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => setPage((value) => Math.max(value - 1, 1))}
                            style={pageButtonStyle(page <= 1 || loading)}
                        >
                            Previous
                        </button>
                        <button
                            disabled={!pagination?.hasMore || loading}
                            onClick={() => setPage((value) => value + 1)}
                            style={pageButtonStyle(!pagination?.hasMore || loading)}
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            {/* Read-only receipt — a settled refund has no action left to take */}
            {selectedRow && (
                <div
                    className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-md cursor-pointer select-none"
                    onClick={() => setSelectedRow(null)}
                >
                    <div
                        className="flex max-h-[min(85vh,700px)] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-white cursor-default select-none"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="shrink-0 flex items-start justify-between gap-4 border-b border-slate-700/40 bg-slate-900 px-6 py-4 text-white">
                            <div>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-200 backdrop-blur-md">
                                    <CheckCircle2 size={12} className="text-emerald-400" />
                                    Refund Settled
                                </span>
                                <p className="mt-1.5 text-xl font-black leading-tight text-white m-0">
                                    {selectedRow.bookingTitle || selectedRow.bookingId || "Refunded Booking"}
                                </p>
                                <p className="mt-1 text-xs font-semibold text-slate-300 m-0">
                                    Booking ID: {selectedRow.bookingId || "-"} • Order ID: {selectedRow.orderId || "-"}
                                </p>
                            </div>
                            <button
                                aria-label="Close refund details"
                                onClick={() => setSelectedRow(null)}
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                            >
                                <X size={15} strokeWidth={2.4} />
                            </button>
                        </div>

                        <div className="grid gap-3.5 overflow-auto p-5">
                            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                                <Metric
                                    label="Amount Refunded"
                                    value={formatDecimalCurrency(selectedRow.totalAmount || 0)}
                                    tone="emerald"
                                />
                                <Metric label="Refunded On" value={formatDate(selectedRow.settledDate || selectedRow.createdDate)} />
                                <Metric label="Payment Status" value={statusLabel(selectedRow.paymentStatus)} />
                                <Metric label="Tickets Count" value={formatInteger(selectedRow.ticketCount || 0)} />
                            </div>

                            <Section title="Customer Specification">
                                <Detail label="Customer Name" value={selectedRow.userName || "Guest User"} />
                                <Detail label="Email Address" value={selectedRow.userEmail || "No email"} />
                                <Detail label="Booking Status" value={statusLabel(selectedRow.bookingStatus)} />
                            </Section>

                            <Section title="Booking Details">
                                <Detail label="Category Type" value={selectedRow.bookingType || "-"} />
                                <Detail label="Event Title" value={selectedRow.bookingTitle || "-"} />
                                <Detail label="Venue Location" value={selectedRow.bookingVenue || "-"} />
                                <Detail
                                    label="Date / Slot"
                                    value={[selectedRow.bookingDate, selectedRow.bookingSlot].filter(Boolean).join(" at ") || "-"}
                                />
                                <Detail label="Booked On" value={formatDate(selectedRow.createdDate)} />
                                <Detail label="Coupon Code" value={selectedRow.coupon || "-"} />
                            </Section>

                            <Section title="Refund Trail">
                                <Detail label="Refund ID" value={selectedRow.refundId || "-"} />
                                <Detail label="Payment ID" value={selectedRow.paymentId || "-"} />
                                <Detail label="Order ID" value={selectedRow.orderId || selectedRow._id} />
                                <Detail label="Payment Method" value={methodLabel(selectedRow.paymentMethod)} />
                                <Detail label="Currency" value={selectedRow.currency || "INR"} />
                                <Detail
                                    label="Savings Discount"
                                    value={formatDecimalCurrency(
                                        (selectedRow.couponDiscount || 0) + (selectedRow.rewardDiscount || 0)
                                    )}
                                />
                                <Detail
                                    label="Reward Points Redeemed"
                                    value={formatInteger(selectedRow.rewardPointsRedeemed || 0)}
                                />
                            </Section>

                            <SeatPanel seats={selectedRow.seatIds || []} />
                        </div>

                        <div className="shrink-0 flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
                            <span className="text-[11px] font-bold text-slate-400">
                                This refund is settled — no further action is available.
                            </span>
                            <button
                                onClick={() => setSelectedRow(null)}
                                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {filtersOpen && (
                <AdminFilterModal
                    title="Filter completed refunds"
                    subtitle="Click a payment chip to update the ledger immediately."
                    onClear={clearFilters}
                    onClose={() => setFiltersOpen(false)}
                    sections={[
                        {
                            title: "Payment method",
                            value: method,
                            allLabel: "All methods",
                            options: methods.map((item) => ({ value: item, label: methodLabel(item) })),
                            onSelect: updateMethod,
                        },
                    ]}
                />
            )}
        </section>
    );
}
