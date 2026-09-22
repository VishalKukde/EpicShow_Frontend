"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import {
    CreditCard,
    CheckCircle2,
    Clock,
    RefreshCw,
    Layers,
    PieChart as PieChartIcon,
    Wallet,
    Smartphone,
    Landmark,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { categoryColor } from "../../adminDashboard/constants";
import type { DashboardData } from "../../adminDashboard/types";
import { currency } from "../../adminDashboard/formatters";
import RevenueChart from "../../adminDashboard/RevenueChart";

type AdminRevenuePanelProps = {
    dashboard?: DashboardData | null;
    loading?: boolean;
};

type OrderSummary = {
    _id: string;
    orderId?: string;
    totalAmount?: number;
    amount?: number;
    paymentStatus?: "paid" | "failed" | "refunded" | "refund_initiated" | "success" | "pending";
    status?: string;
    paymentMethod?: string;
    method?: string;
    ticketCount?: number;
    bookingTitle?: string;
    title?: string;
    bookingType?: string;
    showType?: string;
    createdDate?: string;
    createdAt?: string;
    bookingTime?: string;
};

type OrdersBreakdown = {
    byCategory: { type: string; orders: number; tickets: number; revenue: number }[];
    byMethod: { method: string; orders: number; revenue: number }[];
};

/** Normalises a backend booking type onto one of the four dashboard categories. */
function categoryKey(value?: string) {
    const type = (value || "").toLowerCase();
    if (type.includes("movie")) return "movies";
    // Gaming is tested before sports: "esports" contains "sport".
    if (type.includes("gam") || type.includes("esport")) return "gaming";
    if (type.includes("sport")) return "sports";
    if (type.includes("train") || type.includes("transit")) return "trains";
    if (type.includes("event")) return "events";
    return "";
}

/** Normalises a payment method onto one of the four tracked rails. */
function methodKey(value?: string) {
    const method = (value || "").toLowerCase();
    if (method.includes("upi") || method.includes("qr")) return "upi";
    if (method.includes("card") || method.includes("credit") || method.includes("debit")) return "card";
    if (method.includes("wallet") || method.includes("epic")) return "wallet";
    if (method.includes("net") || method.includes("bank")) return "netbanking";
    return "";
}

// Helper to compute SVG Donut Arc Path
function getDonutArcPath(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
    const angleDiff = endAngle - startAngle;
    if (angleDiff <= 0) return "";
    const actualEndAngle = angleDiff >= 360 ? startAngle + 359.99 : endAngle;

    const startRad = ((startAngle - 90) * Math.PI) / 180;
    const endRad = ((actualEndAngle - 90) * Math.PI) / 180;

    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);

    const largeArcFlag = angleDiff > 180 ? "1" : "0";
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
}

export default function AdminRevenuePanel({ dashboard }: AdminRevenuePanelProps) {
    const [orders, setOrders] = useState<OrderSummary[]>([]);
    const [breakdown, setBreakdown] = useState<OrdersBreakdown | null>(null);
    const [fetchingOrders, setFetchingOrders] = useState(true);
    const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);

    // Fetch real order telemetry from backend API
    const loadOrdersTelemetry = useCallback(() => {
        setFetchingOrders(true);
        // The server caps limit at 50, so the rows are only the newest page —
        // totals and shares come from payload.breakdown, which covers every order.
        apiFetch("/admin/orders?limit=50", { notifyOnError: false })
            .then((payload: { data: OrderSummary[]; breakdown?: OrdersBreakdown }) => {
                if (payload?.data && Array.isArray(payload.data)) {
                    setOrders(payload.data);
                }
                setBreakdown(payload?.breakdown ?? null);
            })
            .catch(() => { })
            .finally(() => setFetchingOrders(false));
    }, []);

    useEffect(() => {
        loadOrdersTelemetry();
    }, [loadOrdersTelemetry]);

    // 1. Category-Wise Actual Sales (EXCLUDING Event Category)
    const categorySales = useMemo(() => {
        // Colours come from the validated dashboard palette, keyed by category, so
        // Movies and Trains stay distinguishable and a missing category never shifts hues.
        const catMap: Record<string, { name: string; revenue: number; count: number; color: string }> = {
            movies: { name: "Movies", revenue: 0, count: 0, color: categoryColor("movies") },
            sports: { name: "Sports", revenue: 0, count: 0, color: categoryColor("sports") },
            gaming: { name: "Gaming & Esports", revenue: 0, count: 0, color: categoryColor("gaming") },
            trains: { name: "Transit & Trains", revenue: 0, count: 0, color: categoryColor("trains") },
            other: { name: "Other", revenue: 0, count: 0, color: "var(--admin-text-muted)" },
        };

        const rows = breakdown?.byCategory
            ? breakdown.byCategory.map((item) => ({
                key: categoryKey(item.type),
                revenue: item.revenue,
                tickets: item.tickets || item.orders,
            }))
            : orders.map((ord) => ({
                key: categoryKey(ord.bookingType || ord.showType),
                revenue: ord.totalAmount || ord.amount || 0,
                tickets: ord.ticketCount || 1,
            }));

        rows.forEach((row) => {
            // Events are deliberately out of scope for this panel. Anything else we
            // cannot classify goes to "Other" rather than being folded into Movies,
            // so a mislabelled booking type shows up instead of skewing a real category.
            if (row.key === "events") return;
            const bucket = row.key && catMap[row.key] ? row.key : "other";
            catMap[bucket].revenue += row.revenue;
            catMap[bucket].count += row.tickets;
        });

        const totalCatRev = Object.values(catMap).reduce((acc, c) => acc + c.revenue, 0);

        return Object.entries(catMap)
            // "Other" only earns a row when something actually landed in it.
            .filter(([key, c]) => key !== "other" || c.revenue > 0 || c.count > 0)
            .map(([, c]) => ({
                ...c,
                share: totalCatRev > 0 ? Math.round((c.revenue / totalCatRev) * 100) : 0,
            }));
    }, [orders, breakdown]);

    const totalCategoryRev = useMemo(() => categorySales.reduce((acc, c) => acc + c.revenue, 0), [categorySales]);

    // 2. Payment Method Sales PIE CHART
    const paymentMethodSales = useMemo(() => {
        const methodMap: Record<string, { name: string; revenue: number; count: number; color: string; icon: any }> = {
            upi: { name: "UPI / QR Code", revenue: 0, count: 0, color: "#6366F1", icon: <Smartphone size={15} /> },
            card: { name: "Credit / Debit Card", revenue: 0, count: 0, color: "#38BDF8", icon: <CreditCard size={15} /> },
            wallet: { name: "EpicWallet", revenue: 0, count: 0, color: "#F59E0B", icon: <Wallet size={15} /> },
            netbanking: { name: "NetBanking", revenue: 0, count: 0, color: "#4338CA", icon: <Landmark size={15} /> },
        };

        const rows = breakdown?.byMethod
            ? breakdown.byMethod.map((item) => ({
                key: methodKey(item.method),
                revenue: item.revenue,
                orders: item.orders,
            }))
            : orders.map((ord) => ({
                key: methodKey(ord.paymentMethod || ord.method),
                revenue: ord.totalAmount || ord.amount || 0,
                orders: 1,
            }));

        rows.forEach((row) => {
            if (!row.key) return;
            methodMap[row.key].revenue += row.revenue;
            methodMap[row.key].count += row.orders;
        });

        const totalMethodRev = Object.values(methodMap).reduce((acc, m) => acc + m.revenue, 0);

        return Object.values(methodMap).map((m) => ({
            ...m,
            share: totalMethodRev > 0 ? Math.round((m.revenue / totalMethodRev) * 100) : 0,
        }));
    }, [orders, breakdown]);

    const totalPaymentRev = useMemo(() => paymentMethodSales.reduce((acc, p) => acc + p.revenue, 0), [paymentMethodSales]);

    // Compute angles for Pie / Donut Chart Slices
    const pieSlices = useMemo(() => {
        let cumulativeAngle = 0;
        return paymentMethodSales.map((pm) => {
            const sliceAngle = (pm.share / 100) * 360;
            const startAngle = cumulativeAngle;
            const endAngle = cumulativeAngle + sliceAngle;
            cumulativeAngle += sliceAngle;
            return {
                ...pm,
                startAngle,
                endAngle: Math.min(endAngle, 359.99),
            };
        });
    }, [paymentMethodSales]);

    // 3. Payment Status Breakdown
    const paymentStatusSales = useMemo(() => {
        let paidRev = 0;
        let paidCount = 0;
        let pendingRev = 0;
        let pendingCount = 0;
        let failedRev = 0;
        let failedCount = 0;

        orders.forEach((ord) => {
            const st = ord.paymentStatus || ord.status;
            const amt = ord.totalAmount || ord.amount || 0;
            if (st === "paid" || st === "success") {
                paidRev += amt;
                paidCount += 1;
            } else if (st === "refunded" || st === "refund_initiated" || st === "failed") {
                failedRev += amt;
                failedCount += 1;
            } else {
                pendingRev += amt;
                pendingCount += 1;
            }
        });

        const totalStatusCount = orders.length;

        return [
            {
                status: "Confirmed / Paid",
                revenue: paidRev,
                count: paidCount,
                share: totalStatusCount > 0 ? Math.round((paidCount / totalStatusCount) * 100) : 0,
                color: "#10B981",
                badgeBg: "rgba(16, 185, 129, 0.12)",
                badgeBorder: "rgba(16, 185, 129, 0.3)",
                icon: <CheckCircle2 size={14} />,
            },
            {
                status: "Pending / Processing",
                revenue: pendingRev,
                count: pendingCount,
                share: totalStatusCount > 0 ? Math.round((pendingCount / totalStatusCount) * 100) : 0,
                color: "#F59E0B",
                badgeBg: "rgba(245, 158, 11, 0.12)",
                badgeBorder: "rgba(245, 158, 11, 0.3)",
                icon: <Clock size={14} />,
            },
            {
                status: "Refunded / Failed",
                revenue: failedRev,
                count: failedCount,
                share: totalStatusCount > 0 ? Math.round((failedCount / totalStatusCount) * 100) : 0,
                color: "#EF4444",
                badgeBg: "rgba(239, 68, 68, 0.12)",
                badgeBorder: "rgba(239, 68, 68, 0.3)",
                icon: <RefreshCw size={14} />,
            },
        ];
    }, [orders]);

    return (
        <div className="space-y-6 pb-14 select-none">
            {/* Live Telemetry Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 backdrop-blur-md">
                <div className="flex items-center gap-3">
                    <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 style={{ color: "var(--admin-text)" }} className="text-base font-black m-0">
                                Revenue & Sales Intelligence
                            </h2>
                            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black text-emerald-500 uppercase tracking-wider">
                                Live Website Telemetry
                            </span>
                        </div>
                        <p style={{ color: "var(--admin-text-secondary)" }} className="mt-0.5 text-xs font-semibold m-0">
                            Real website revenue telemetry (Movies, Sports, Gaming, & Transit).
                        </p>
                    </div>
                </div>

                <button
                    onClick={loadOrdersTelemetry}
                    disabled={fetchingOrders}
                    className="flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-md shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                >
                    <RefreshCw size={14} className={fetchingOrders ? "animate-spin" : ""} />
                    <span>{fetchingOrders ? "Syncing Telemetry..." : "Refresh Live Sales"}</span>
                </button>
            </div>

            {/* Main Monthly Revenue Bar Graph driven by API data */}
            <RevenueChart data={dashboard?.monthlyRevenue || []} expanded={true} />

            {/* Category-Wise Sales (Actual Sales) & Payment Method PIE CHART */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 relative z-10">
                {/* CHART 1: Category-Wise Actual Sales Chart (No Events) */}
                <div
                    style={{
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                        borderRadius: 20,
                    }}
                    className="p-5 shadow-lg space-y-4"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <Layers className="text-indigo-500 dark:text-indigo-400" size={17} />
                                <h3 style={{ color: "var(--admin-text)" }} className="text-sm font-black uppercase tracking-wider m-0">
                                    Category-Wise Actual Sales
                                </h3>
                            </div>
                            <p style={{ color: "var(--admin-text-secondary)" }} className="mt-0.5 text-xs font-medium m-0">
                                Total Actual Sales: <strong>{currency.format(totalCategoryRev)}</strong>
                            </p>
                        </div>
                        <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-bold text-indigo-500 dark:text-indigo-400">
                            4 Active Categories
                        </span>
                    </div>

                    {/* Stacked Bar Visualizer */}
                    <div className="h-4 w-full rounded-xl overflow-hidden flex bg-slate-100 dark:bg-slate-800 p-0.5 shadow-inner">
                        {categorySales.map((cat) => (
                            <div
                                key={cat.name}
                                className="h-full first:rounded-l-lg last:rounded-r-lg transition-all duration-500"
                                style={{ width: `${Math.max(cat.share, 2)}%`, background: cat.color }}
                                title={`${cat.name}: ${cat.share}% (${currency.format(cat.revenue)})`}
                            />
                        ))}
                    </div>

                    {/* Actual Sales Category Cards */}
                    <div className="space-y-3 pt-1">
                        {categorySales.map((cat) => (
                            <div
                                key={cat.name}
                                style={{
                                    background: "var(--admin-soft)",
                                    border: "1px solid var(--admin-border)",
                                }}
                                className="flex items-center justify-between rounded-xl p-3 shadow-sm transition hover:scale-[1.01]"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="h-3 w-3 rounded-full" style={{ background: cat.color }} />
                                    <div>
                                        <p style={{ color: "var(--admin-text)" }} className="text-xs font-black m-0">
                                            {cat.name}
                                        </p>
                                        <p style={{ color: "var(--admin-text-secondary)" }} className="text-[11px] font-semibold m-0">
                                            {cat.count.toLocaleString()} Orders / Tickets
                                        </p>
                                    </div>
                                </div>

                                <div className="text-right">
                                    <span style={{ color: "var(--admin-text)" }} className="text-sm font-black font-mono">
                                        {currency.format(cat.revenue)}
                                    </span>
                                    <p className="text-[11px] font-extrabold text-indigo-500 m-0 dark:text-indigo-400">{cat.share}% Actual Share</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* CHART 2: Payment Method Sales PIE / DONUT CHART */}
                <div
                    style={{
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                        borderRadius: 20,
                    }}
                    className="p-5 shadow-lg space-y-4"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <PieChartIcon className="text-emerald-500" size={17} />
                                <h3 style={{ color: "var(--admin-text)" }} className="text-sm font-black uppercase tracking-wider m-0">
                                    Payment Method Sales (Pie Chart)
                                </h3>
                            </div>
                            <p style={{ color: "var(--admin-text-secondary)" }} className="mt-0.5 text-xs font-medium m-0">
                                Gateway turn-over: <strong>{currency.format(totalPaymentRev)}</strong>
                            </p>
                        </div>
                        <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-500">
                            Interactive Donut
                        </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
                        {/* Interactive SVG Pie / Donut Chart */}
                        <div className="relative grid place-items-center flex-shrink-0">
                            <svg viewBox="0 0 200 200" className="w-48 h-48 drop-shadow-md">
                                {pieSlices.map((slice, i) => {
                                    if (slice.share <= 0) return null;
                                    const arcPath = getDonutArcPath(100, 100, 65, slice.startAngle, slice.endAngle);
                                    return (
                                        <path
                                            key={slice.name}
                                            d={arcPath}
                                            fill="none"
                                            stroke={slice.color}
                                            strokeWidth={hoveredSlice === i ? "26" : "20"}
                                            className="transition-all duration-200 cursor-pointer"
                                            onMouseEnter={() => setHoveredSlice(i)}
                                            onMouseLeave={() => setHoveredSlice(null)}
                                        />
                                    );
                                })}
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                                <span style={{ color: "var(--admin-text)" }} className="text-xs font-black font-mono">
                                    {currency.format(hoveredSlice !== null && pieSlices[hoveredSlice] ? pieSlices[hoveredSlice].revenue : totalPaymentRev)}
                                </span>
                                <span style={{ color: "var(--admin-text-secondary)" }} className="text-[10px] font-bold uppercase">
                                    {hoveredSlice !== null && pieSlices[hoveredSlice] ? pieSlices[hoveredSlice].name : "Total Turnover"}
                                </span>
                            </div>
                        </div>

                        {/* Pie Chart Legend & Sales Numbers */}
                        <div className="w-full space-y-2.5">
                            {pieSlices.map((slice, i) => (
                                <div
                                    key={slice.name}
                                    onMouseEnter={() => setHoveredSlice(i)}
                                    onMouseLeave={() => setHoveredSlice(null)}
                                    style={{
                                        background: hoveredSlice === i ? "var(--admin-soft)" : "transparent",
                                        border: "1px solid var(--admin-border)",
                                    }}
                                    className="flex items-center justify-between rounded-xl p-2.5 transition cursor-pointer"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ background: slice.color }} />
                                        <span style={{ color: "var(--admin-text)" }} className="text-xs font-extrabold truncate">
                                            {slice.name}
                                        </span>
                                    </div>

                                    <div className="text-right flex items-center gap-2 font-mono">
                                        <span style={{ color: "var(--admin-text)" }} className="text-xs font-black">
                                            {currency.format(slice.revenue)}
                                        </span>
                                        <span
                                            style={{ background: `${slice.color}15`, color: slice.color }}
                                            className="rounded-md px-1.5 py-0.5 text-[10px] font-black"
                                        >
                                            {slice.share}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* 3: Payment Status Breakdown Chart (Full Width) */}
            <div
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 20,
                }}
                className="p-5 shadow-lg space-y-4 relative z-10"
            >
                <div className="flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="text-amber-500 dark:text-amber-400" size={17} />
                            <h3 style={{ color: "var(--admin-text)" }} className="text-sm font-black uppercase tracking-wider m-0">
                                Payment Status Breakdown Audit
                            </h3>
                        </div>
                        <p style={{ color: "var(--admin-text-secondary)" }} className="mt-0.5 text-xs font-medium m-0">
                            Audit conversion metrics & order completion statistics from website API logs.
                        </p>
                    </div>
                    <span className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-500 dark:text-amber-400">
                        Audit Status
                    </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-1">
                    {paymentStatusSales.map((st) => (
                        <div
                            key={st.status}
                            style={{
                                background: "var(--admin-soft)",
                                border: `1px solid ${st.badgeBorder}`,
                            }}
                            className="flex items-center justify-between rounded-xl p-4 shadow-sm"
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    style={{ background: st.badgeBg, color: st.color }}
                                    className="grid h-9 w-9 place-items-center rounded-xl font-bold"
                                >
                                    {st.icon}
                                </div>
                                <div>
                                    <span style={{ color: "var(--admin-text)" }} className="text-xs font-black">
                                        {st.status}
                                    </span>
                                    <p style={{ color: "var(--admin-text-secondary)" }} className="text-[11px] font-semibold m-0">
                                        {st.count.toLocaleString()} Orders Processed
                                    </p>
                                </div>
                            </div>

                            <div className="text-right">
                                <span style={{ color: "var(--admin-text)" }} className="text-sm font-black font-mono block">
                                    {currency.format(st.revenue)}
                                </span>
                                <span
                                    style={{ background: st.badgeBg, color: st.color }}
                                    className="inline-block rounded-md px-2 py-0.5 text-[10.5px] font-black mt-0.5"
                                >
                                    {st.share}%
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
