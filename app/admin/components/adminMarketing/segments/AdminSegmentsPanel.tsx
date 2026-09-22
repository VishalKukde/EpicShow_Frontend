"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Check,
    Copy,
    Crown,
    RefreshCcw,
    Search,
    Sparkles,
    UserMinus,
    Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { compact, formatCurrency } from "../../adminDashboard/formatters";

type SegmentKey = "new" | "active" | "lapsed" | "vip";

type CustomerRow = {
    _id: string;
    name: string;
    email: string;
    phone: string;
    membership: string;
    joinedAt: string | null;
    bookings: number;
    spend: number;
    lastBookingAt: string | null;
    segment: string;
    isVip: boolean;
};

type SegmentsResponse = {
    segment: SegmentKey;
    data: CustomerRow[];
    segments: Record<SegmentKey, { label: string; count: number; value: number }>;
    windows: { activeDays: number; lapsedDays: number; vipCount: number };
};

const SEGMENT_META: {
    key: SegmentKey;
    label: string;
    icon: typeof Users;
    accent: string;
    pitch: string;
}[] = [
        {
            key: "active",
            label: "Active",
            icon: Sparkles,
            accent: "#1baf7a",
            pitch: "Booked recently — keep them warm",
        },
        {
            key: "lapsed",
            label: "Lapsed",
            icon: UserMinus,
            accent: "#eb6834",
            pitch: "Booked once, gone quiet — win them back",
        },
        {
            key: "new",
            label: "Never booked",
            icon: Users,
            accent: "#2a78d6",
            pitch: "Signed up but never converted",
        },
        {
            key: "vip",
            label: "Top spenders",
            icon: Crown,
            accent: "#4a3aa7",
            pitch: "Your most valuable customers",
        },
    ];

const formatDate = (value: string | null) =>
    value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value)) : "—";

/**
 * Customer Segments.
 *
 * Groups customers by what they did rather than what they are, so an offer can
 * be aimed at a reason — lapsed, never converted, high value — instead of being
 * blasted at everyone.
 */
export default function AdminSegmentsPanel() {
    const [segment, setSegment] = useState<SegmentKey>("active");
    const [rows, setRows] = useState<CustomerRow[]>([]);
    const [counts, setCounts] = useState<SegmentsResponse["segments"] | null>(null);
    const [windows, setWindows] = useState<SegmentsResponse["windows"] | null>(null);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);

    const load = useCallback(() => {
        setLoading(true);
        setError("");
        apiFetch(`/admin/customer-segments?segment=${segment}`, { notifyOnError: false })
            .then((payload: SegmentsResponse) => {
                setRows(payload.data || []);
                setCounts(payload.segments || null);
                setWindows(payload.windows || null);
            })
            .catch((err) =>
                setError(err instanceof Error ? err.message : "Failed to load customer segments")
            )
            .finally(() => setLoading(false));
    }, [segment]);

    useEffect(() => {
        const timer = window.setTimeout(load, 0);
        return () => window.clearTimeout(timer);
    }, [load]);

    const filtered = useMemo(() => {
        const term = search.toLowerCase().trim();
        if (!term) return rows;
        return rows.filter((row) =>
            [row.name, row.email, row.phone]
                .filter(Boolean)
                .some((field) => field.toLowerCase().includes(term))
        );
    }, [rows, search]);

    const copyEmails = async () => {
        const emails = filtered.map((row) => row.email).filter(Boolean);
        if (emails.length === 0) {
            toast.warning("No email addresses in this segment.");
            return;
        }
        try {
            await navigator.clipboard.writeText(emails.join(", "));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
            toast.success(`${emails.length} email address(es) copied.`);
        } catch {
            toast.error("Could not copy to the clipboard.");
        }
    };

    const activeMeta = SEGMENT_META.find((item) => item.key === segment);

    return (
        <section style={{ display: "grid", gap: 16, paddingBottom: 32 }} className="select-none">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-black text-indigo-600 dark:text-indigo-400">
                    <Users size={13} strokeWidth={2.5} />
                    <span>
                        Active window {windows?.activeDays ?? 30} days · lapsed after{" "}
                        {windows?.lapsedDays ?? 60}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={load}
                    disabled={loading}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-50"
                    style={{
                        background: "var(--admin-surface)",
                        borderColor: "var(--admin-border)",
                        color: "var(--admin-text)",
                    }}
                >
                    <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            {/* Segment picker — each card is the filter */}
            <div className="admin-kpi-grid" style={{ display: "grid", gap: 14 }}>
                {SEGMENT_META.map((meta) => {
                    const Icon = meta.icon;
                    const stats = counts?.[meta.key];
                    const isActive = segment === meta.key;

                    return (
                        <button
                            key={meta.key}
                            type="button"
                            onClick={() => setSegment(meta.key)}
                            className="admin-kpi-card cursor-pointer text-left transition"
                            style={{
                                background: "var(--admin-surface)",
                                border: `1px solid ${isActive ? meta.accent : "var(--admin-border)"}`,
                                borderRadius: 18,
                                boxShadow: isActive ? `0 0 0 1px ${meta.accent}` : undefined,
                                padding: 18,
                            }}
                        >
                            <span className="flex items-center gap-2" style={{ color: meta.accent }}>
                                <Icon size={14} />
                                <span className="text-[10px] font-black uppercase tracking-[.14em]">
                                    {meta.label}
                                </span>
                            </span>

                            <p
                                style={{ color: "var(--admin-text)" }}
                                className="m-0 mt-2.5 text-[28px] font-extrabold leading-none tracking-tight"
                            >
                                {compact.format(stats?.count ?? 0)}
                            </p>

                            <p
                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text-muted)" }}
                                className="m-0 mt-2 border-t pt-2.5 text-[11px] font-medium"
                            >
                                {formatCurrency(stats?.value ?? 0)} lifetime
                            </p>
                        </button>
                    );
                })}
            </div>

            <div
                className="admin-table-shell"
                style={{
                    background: "var(--admin-surface)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 18,
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        background: "var(--admin-soft)",
                        borderBottom: "1px solid var(--admin-border)",
                        padding: "16px 20px",
                    }}
                    className="flex flex-wrap items-center justify-between gap-3"
                >
                    <div>
                        <p style={{ color: "var(--admin-text)" }} className="m-0 text-[15px] font-extrabold">
                            {activeMeta?.label ?? "Customers"}
                        </p>
                        <p
                            style={{ color: "var(--admin-text-secondary)" }}
                            className="m-0 mt-0.5 text-xs font-medium"
                        >
                            {activeMeta?.pitch}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative flex items-center">
                            <Search
                                size={14}
                                style={{ position: "absolute", left: 12, color: "var(--admin-text-secondary)" }}
                            />
                            <input
                                type="text"
                                placeholder="Search name, email, phone..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={{
                                    background: "var(--admin-soft-solid)",
                                    border: "1px solid var(--admin-border)",
                                    borderRadius: 10,
                                    color: "var(--admin-text)",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    outline: "none",
                                    padding: "8px 12px 8px 34px",
                                    width: 220,
                                }}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={copyEmails}
                            disabled={loading || filtered.length === 0}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                            {copied ? "Copied" : `Copy ${filtered.length} email(s)`}
                        </button>
                    </div>
                </div>

                {error && (
                    <div
                        style={{
                            background: "var(--auth-error-bg)",
                            borderBottom: "1px solid var(--admin-border)",
                            color: "var(--auth-error-text)",
                        }}
                        className="px-5 py-2.5 text-xs font-bold"
                    >
                        {error}
                    </div>
                )}

                <div style={{ maxHeight: 460, overflowY: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                            <tr>
                                {["Customer", "Plan", "Bookings", "Lifetime Spend", "Last Booking", "Joined"].map(
                                    (head) => (
                                        <th
                                            key={head}
                                            style={{
                                                background: "var(--admin-surface)",
                                                borderBottom: "1px solid var(--admin-border)",
                                                color: "var(--admin-text-secondary)",
                                                fontSize: 11,
                                                fontWeight: 800,
                                                letterSpacing: ".06em",
                                                padding: "12px 14px",
                                                textAlign: "left",
                                                textTransform: "uppercase",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {head}
                                        </th>
                                    )
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {loading &&
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        <td colSpan={6} style={{ borderBottom: "1px solid var(--admin-border)", padding: 18 }}>
                                            <div
                                                style={{ background: "var(--admin-soft)", borderRadius: 999, height: 16, opacity: 0.6 }}
                                            />
                                        </td>
                                    </tr>
                                ))}

                            {!loading && filtered.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        style={{
                                            color: "var(--admin-text-secondary)",
                                            fontWeight: 700,
                                            padding: 38,
                                            textAlign: "center",
                                        }}
                                    >
                                        No customers in this segment yet.
                                    </td>
                                </tr>
                            )}

                            {!loading &&
                                filtered.map((row) => (
                                    <tr key={row._id}>
                                        <td style={cellStyle}>
                                            <span className="flex items-center gap-2">
                                                <strong style={{ color: "var(--admin-text)", fontSize: 13 }}>
                                                    {row.name}
                                                </strong>
                                                {row.isVip && (
                                                    <Crown size={12} className="text-amber-500" aria-label="Top spender" />
                                                )}
                                            </span>
                                            <div
                                                style={{ color: "var(--admin-text-secondary)", fontSize: 11.5, marginTop: 2 }}
                                            >
                                                {row.email || "No email"}
                                            </div>
                                        </td>

                                        <td style={cellStyle}>
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${row.membership === "pro"
                                                    ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                                                    : "bg-slate-500/10 text-slate-500"
                                                    }`}
                                            >
                                                {row.membership}
                                            </span>
                                        </td>

                                        <td style={cellStyle}>{row.bookings}</td>

                                        <td style={cellStyle}>
                                            <strong style={{ color: "var(--admin-text)", fontSize: 13 }}>
                                                {formatCurrency(row.spend)}
                                            </strong>
                                        </td>

                                        <td style={cellStyle}>{formatDate(row.lastBookingAt)}</td>
                                        <td style={cellStyle}>{formatDate(row.joinedAt)}</td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}

const cellStyle: React.CSSProperties = {
    borderBottom: "1px solid var(--admin-border)",
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "12px 14px",
    verticalAlign: "middle",
};
