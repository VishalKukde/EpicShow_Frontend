"use client";

import { useState, useMemo, useEffect, useCallback, type CSSProperties } from "react";
import { FileDown, Download, FileSpreadsheet, Search, RefreshCcw, X, Layers, FileText, Filter } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { currency } from "../../adminDashboard/formatters";
import StatStrip from "../../shared/StatStrip";
import { downloadCsv, downloadExcel, downloadPdf, type ReportMeta, type ReportRow } from "./reportExport";

export type { ReportRow };

type ApiOrder = {
    _id?: string;
    orderId?: string;
    paymentId?: string;
    refundId?: string;
    bookingType?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    createdDate?: string;
    totalAmount?: number;
    couponDiscount?: number;
    rewardDiscount?: number;
    bookingTitle?: string;
    userName?: string;
    userEmail?: string;
    bookingVenue?: string;
    bookingDate?: string;
    bookingSlot?: string;
    ticketCount?: number;
    currency?: string;
};

type OrdersPage = { data?: ApiOrder[]; pagination?: { hasMore: boolean } };

type Row = ReportRow & { createdAt: number };

const STATUSES: ReportRow["status"][] = ["Confirmed", "Pending", "Refund pending", "Refunded", "Failed", "Cancelled"];

const STATUS_TONE: Record<ReportRow["status"], string> = {
    Confirmed: "paid",
    Pending: "pending",
    "Refund pending": "refund-initiated",
    Refunded: "refunded",
    Failed: "failed",
    Cancelled: "cancelled",
};

const STATUS_BY_PAYMENT: Record<string, ReportRow["status"]> = {
    paid: "Confirmed",
    success: "Confirmed",
    refund_initiated: "Refund pending",
    refunded: "Refunded",
    failed: "Failed",
    cancelled: "Cancelled",
};

const DATE_RANGES = [
    { value: "all", label: "All time", days: 0 },
    { value: "today", label: "Today", days: 1 },
    { value: "7days", label: "Last 7 days", days: 7 },
    { value: "30days", label: "Last 30 days", days: 30 },
];

function categoryOf(type: string): ReportRow["category"] {
    if (type.includes("gam")) return "Gaming";
    if (type.includes("sport")) return "Sports";
    if (type.includes("train")) return "Trains";
    if (type.includes("event")) return "Events";
    return "Movies";
}

function methodOf(method: string): ReportRow["paymentMethod"] {
    if (method.includes("card")) return "Credit Card";
    if (method.includes("upi")) return "UPI / QR";
    if (method.includes("net") || method.includes("bank")) return "NetBanking";
    return "EpicWallet";
}

function toRow(order: ApiOrder, index: number): Row {
    const category = categoryOf((order.bookingType || "movie").toLowerCase());
    const status = STATUS_BY_PAYMENT[(order.paymentStatus || "").toLowerCase()] ?? "Pending";
    const created = order.createdDate ? new Date(order.createdDate) : null;
    const pad = (value: number) => String(value).padStart(2, "0");
    const paid = order.totalAmount || 0;
    // The order amount is what was charged, so the price before discounts is added back.
    const discount = (order.couponDiscount || 0) + (order.rewardDiscount || 0);
    const title = (order.bookingTitle || "").trim();

    return {
        id: order._id || `REP-${index}`,
        transactionId: order.paymentId || order.orderId || "-",
        orderId: order.orderId || order._id || "-",
        customerName: order.userName || "Guest",
        customerEmail: order.userEmail || "-",
        category,
        itemTitle: title && !/^[0-9a-f]{24}$/i.test(title) ? title : "Untitled booking",
        venue: order.bookingVenue || "-",
        eventDate: [order.bookingDate, order.bookingSlot].filter(Boolean).join(" ") || "-",
        tickets: order.ticketCount || 0,
        grossRevenue: paid + discount,
        discount,
        // Only money actually kept counts as revenue.
        revenue: status === "Confirmed" ? paid : 0,
        paymentMethod: methodOf((order.paymentMethod || "").toLowerCase()),
        date: created ? `${created.getFullYear()}-${pad(created.getMonth() + 1)}-${pad(created.getDate())} ${pad(created.getHours())}:${pad(created.getMinutes())}` : "-",
        status,
        refundId: order.refundId || "-",
        currency: order.currency || "INR",
        createdAt: created ? created.getTime() : 0,
    };
}

/** The orders API returns at most 50 per request, so read every page. */
async function loadAllOrders() {
    const orders: ApiOrder[] = [];
    for (let page = 1; page <= 200; page += 1) {
        const payload = (await apiFetch(`/admin/orders?page=${page}&limit=50`, { notifyOnError: false })) as OrdersPage;
        orders.push(...(payload.data || []));
        if (!payload.pagination?.hasMore) break;
    }
    return orders.map(toRow);
}

const controlStyle: CSSProperties = {
    background: "var(--admin-surface)",
    border: "1px solid var(--admin-border)",
    borderRadius: 999,
    color: "var(--admin-text)",
    fontSize: 12,
    fontWeight: 700,
    padding: "8px 12px",
    outline: "none",
    cursor: "pointer",
};

const headStyle: CSSProperties = { textAlign: "left", textTransform: "uppercase", whiteSpace: "nowrap", borderBottom: "1px solid var(--admin-border)" };
const cellStyle: CSSProperties = { borderBottom: "1px solid var(--admin-border)", color: "var(--admin-text)", fontSize: 12, verticalAlign: "middle" };
const subStyle: CSSProperties = { color: "var(--admin-text-secondary)", fontSize: 11.5, marginTop: 2 };
const clip: CSSProperties = { maxWidth: 210, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

export default function AdminReportingPanel() {
    const [rawOrders, setRawOrders] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [dateRange, setDateRange] = useState("all");
    const [since, setSince] = useState(0);
    const [categoryFilter, setCategoryFilter] = useState<string>("all");
    const [statusFilter, setStatusFilter] = useState<string>("all");

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Modal State for Format & Range Selection
    const [exportModalOpen, setExportModalOpen] = useState(false);
    const [exportFormat, setExportFormat] = useState<"excel" | "csv" | "pdf">("excel");
    const [exportRange, setExportRange] = useState<"filtered" | "page">("filtered");

    const loadReport = useCallback(() => {
        setLoading(true);
        setError("");
        loadAllOrders()
            .then(setRawOrders)
            .catch((err) => setError(err instanceof Error ? err.message : "Failed to load the report"))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(loadReport, 0);
        return () => window.clearTimeout(timer);
    }, [loadReport]);

    const changeDateRange = (value: string) => {
        const days = DATE_RANGES.find((item) => item.value === value)?.days || 0;
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - (days - 1));
        setDateRange(value);
        setSince(days ? start.getTime() : 0);
    };

    // Reset to Page 1 when filters change
    const filterKey = JSON.stringify([search, categoryFilter, statusFilter, dateRange]);
    const [pagedFilterKey, setPagedFilterKey] = useState(filterKey);
    if (pagedFilterKey !== filterKey) {
        setPagedFilterKey(filterKey);
        setCurrentPage(1);
    }

    // Filtered dataset
    const filteredData = useMemo(() => {
        const query = search.toLowerCase().trim();
        return rawOrders.filter(
            (row) =>
                [row.transactionId, row.customerName, row.customerEmail, row.itemTitle].some((field) => field.toLowerCase().includes(query)) &&
                (categoryFilter === "all" || row.category === categoryFilter) &&
                (statusFilter === "all" || row.status === statusFilter) &&
                row.createdAt >= since
        );
    }, [rawOrders, search, categoryFilter, statusFilter, since]);

    // Summary statistics
    const summaryStats = useMemo(() => {
        const totalNet = filteredData.reduce((acc, r) => acc + r.revenue, 0);
        const confirmedCount = filteredData.filter((r) => r.status === "Confirmed").length;
        const avgOrderValue = confirmedCount ? Math.round(totalNet / confirmedCount) : 0;
        return { totalNet, confirmedCount, avgOrderValue, count: filteredData.length };
    }, [filteredData]);

    // Pagination calculation
    const totalPages = Math.ceil(filteredData.length / pageSize) || 1;
    const paginatedData = useMemo(() => {
        const startIdx = (currentPage - 1) * pageSize;
        return filteredData.slice(startIdx, startIdx + pageSize);
    }, [filteredData, currentPage, pageSize]);

    // Download Report Function
    const triggerDownloadReport = () => {
        const exportRows = exportRange === "page" ? paginatedData : filteredData;

        const meta: ReportMeta = {
            generatedAt: new Date(),
            scopeLabel: exportRange === "page" ? `Current page (${currentPage} of ${totalPages})` : "All filtered records",
            filters: { search, category: categoryFilter, status: statusFilter, dateRange },
            summary: summaryStats,
        };

        if (exportFormat === "pdf") downloadPdf(exportRows, meta);
        else if (exportFormat === "excel") downloadExcel(exportRows, meta);
        else downloadCsv(exportRows, meta);

        setExportModalOpen(false);
    };

    const show = (value: string) => (loading ? "–" : value);
    const pager = (label: string, target: number, disabled: boolean) => (
        <button
            type="button"
            disabled={disabled}
            onClick={() => setCurrentPage(target)}
            style={{ ...controlStyle, opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
        >
            {label}
        </button>
    );
    const select = (label: string, value: string, onChange: (value: string) => void, options: { value: string; label: string }[]) => (
        <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} style={controlStyle}>
            {options.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
            ))}
        </select>
    );

    return (
        <section style={{ display: "grid", gap: 12, paddingBottom: 16 }} className="select-none">
            <StatStrip
                items={[
                    { label: "Net revenue", value: show(currency.format(summaryStats.totalNet)), color: "#10B981" },
                    { label: "Transactions", value: show(String(summaryStats.count)) },
                    { label: "Confirmed", value: show(String(summaryStats.confirmedCount)), color: "#38BDF8" },
                    { label: "Average order", value: show(currency.format(summaryStats.avgOrderValue)), color: "#818CF8" },
                    { label: "Success rate", value: show(`${summaryStats.count ? Math.round((summaryStats.confirmedCount / summaryStats.count) * 100) : 0}%`), color: "#F59E0B" },
                ]}
            />

            <div className="admin-table-shell" style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", overflow: "hidden" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--admin-border)" }}>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                        <Search size={14} style={{ position: "absolute", left: 12, color: "var(--admin-text-secondary)", pointerEvents: "none" }} />
                        <input
                            type="text"
                            placeholder="Search ID, customer, title..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ ...controlStyle, cursor: "text", paddingLeft: 34, width: 230 }}
                        />
                    </div>
                    {select("Category", categoryFilter, setCategoryFilter, [
                        { value: "all", label: "All categories" },
                        ...["Movies", "Sports", "Events", "Gaming"].map((item) => ({ value: item, label: item })),
                    ])}
                    {select("Status", statusFilter, setStatusFilter, [{ value: "all", label: "All statuses" }, ...STATUSES.map((item) => ({ value: item, label: item }))])}
                    {select("Period", dateRange, changeDateRange, DATE_RANGES)}
                    <span style={{ flex: 1 }} />
                    <button type="button" onClick={loadReport} disabled={loading} aria-label="Refresh" title="Refresh" style={{ ...controlStyle, display: "inline-flex", padding: 9 }}>
                        <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setExportModalOpen(true)}
                        disabled={loading || !filteredData.length}
                        style={{ ...controlStyle, display: "inline-flex", alignItems: "center", gap: 7, background: "var(--admin-primary-strong)", borderColor: "transparent", color: "#fff", padding: "8px 18px", opacity: loading || !filteredData.length ? 0.5 : 1 }}
                    >
                        <Download size={14} />
                        Export
                    </button>
                </div>

                {error && <div style={{ padding: "12px 18px", color: "var(--status-failed)", fontSize: 13, fontWeight: 700 }}>{error}</div>}

                <div style={{ maxHeight: "max(280px, calc(100vh - 290px))", overflow: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                            <tr>
                                {["Transaction ID", "Customer", "Title", "Net revenue", "Method", "Date", "Status"].map((head) => (
                                    <th key={head} style={headStyle}>{head}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {!paginatedData.length && (
                                <tr>
                                    <td colSpan={7} style={{ ...cellStyle, padding: 38, textAlign: "center", color: "var(--admin-text-secondary)" }}>
                                        {loading ? "Loading all orders..." : "No transactions match these filters."}
                                    </td>
                                </tr>
                            )}
                            {paginatedData.map((row) => (
                                <tr key={row.id}>
                                    <td style={{ ...cellStyle, color: "var(--admin-primary)", fontWeight: 700 }}>
                                        <div style={{ ...clip, maxWidth: 160 }} title={row.transactionId}>{row.transactionId}</div>
                                    </td>
                                    <td style={cellStyle}>
                                        <strong style={{ fontSize: 13 }}>{row.customerName}</strong>
                                        <div style={{ ...subStyle, ...clip }} title={row.customerEmail}>{row.customerEmail}</div>
                                    </td>
                                    <td style={cellStyle}>
                                        <div style={{ ...clip, fontWeight: 700 }} title={row.itemTitle}>{row.itemTitle}</div>
                                        <div style={subStyle}>{row.category}</div>
                                    </td>
                                    <td style={{ ...cellStyle, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{currency.format(row.revenue)}</td>
                                    <td style={cellStyle}>{row.paymentMethod}</td>
                                    <td style={{ ...cellStyle, whiteSpace: "nowrap" }}>{row.date}</td>
                                    <td style={cellStyle}>
                                        <span style={{ color: `var(--status-${STATUS_TONE[row.status]})`, fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                                            {row.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 18px", borderTop: "1px solid var(--admin-border)" }}>
                    <span style={{ color: "var(--admin-text-secondary)", fontSize: 13 }}>
                        Showing page {currentPage} of {totalPages} • {filteredData.length} records
                    </span>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        {select("Rows per page", String(pageSize), (value) => { setPageSize(Number(value)); setCurrentPage(1); }, [10, 20, 50].map((size) => ({ value: String(size), label: `${size} rows` })))}
                        {pager("Previous", currentPage - 1, currentPage === 1)}
                        {pager("Next", currentPage + 1, currentPage === totalPages)}
                    </div>
                </div>
            </div>

            {/* Format & Range Download Modal */}
            {exportModalOpen && (
                <div className="admin-modal-backdrop fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
                    <div
                        style={{
                            background: "var(--admin-surface)",
                            border: "1px solid var(--admin-border)",
                        }}
                        className="admin-modal w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-5 relative"
                    >
                        <button
                            onClick={() => setExportModalOpen(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                            <X size={18} />
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500 font-bold">
                                <Download size={20} />
                            </div>
                            <div>
                                <h3 style={{ color: "var(--admin-text)" }} className="text-base font-extrabold m-0">
                                    Export Financial Report
                                </h3>
                                <p style={{ color: "var(--admin-text-secondary)" }} className="text-xs font-semibold m-0">
                                    Choose file format & export range
                                </p>
                            </div>
                        </div>

                        {/* File Format Choice */}
                        <div className="space-y-2">
                            <label style={{ color: "var(--admin-text)" }} className="text-xs font-black uppercase tracking-wider block">
                                1. Select File Format
                            </label>
                            <div className="grid grid-cols-3 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setExportFormat("excel")}
                                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-bold transition cursor-pointer ${exportFormat === "excel"
                                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                                        }`}
                                >
                                    <FileSpreadsheet size={22} className="mb-1" />
                                    <span>Excel Workbook (.xls)</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setExportFormat("csv")}
                                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-bold transition cursor-pointer ${exportFormat === "csv"
                                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                                        }`}
                                >
                                    <FileText size={22} className="mb-1" />
                                    <span>Standard CSV (.csv)</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setExportFormat("pdf")}
                                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-bold transition cursor-pointer ${exportFormat === "pdf"
                                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                                        }`}
                                >
                                    <FileDown size={22} className="mb-1" />
                                    <span>PDF Report (.pdf)</span>
                                </button>
                            </div>
                        </div>

                        {/* Export Scope Choice */}
                        <div className="space-y-2">
                            <label style={{ color: "var(--admin-text)" }} className="text-xs font-black uppercase tracking-wider block">
                                2. Select Export Range
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setExportRange("filtered")}
                                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition cursor-pointer ${exportRange === "filtered"
                                        ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                                        }`}
                                >
                                    <Filter size={18} className="mb-1" />
                                    <span>All Filtered ({filteredData.length})</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setExportRange("page")}
                                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition cursor-pointer ${exportRange === "page"
                                        ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                                        : "border-slate-200 dark:border-slate-800 text-slate-500"
                                        }`}
                                >
                                    <Layers size={18} className="mb-1" />
                                    <span>Current Page ({paginatedData.length})</span>
                                </button>
                            </div>
                        </div>

                        <div className="pt-2 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setExportModalOpen(false)}
                                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={triggerDownloadReport}
                                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 cursor-pointer"
                            >
                                <Download size={14} />
                                <span>Confirm & Download</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
