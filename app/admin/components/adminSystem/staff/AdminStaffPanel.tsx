"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { RefreshCcw, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import StatStrip from "../../shared/StatStrip";

type StaffMember = {
    _id: string;
    name?: string;
    email?: string;
    avatar?: string;
    status?: string;
    lastLogin?: string;
    createdAt?: string;
};

const formatDate = (value?: string) =>
    value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

const statusColor = (status: string) =>
    status === "Active" ? "var(--status-paid)" : status === "Suspended" ? "var(--status-pending)" : "var(--status-failed)";

const headStyle: CSSProperties = { textAlign: "left", textTransform: "uppercase", whiteSpace: "nowrap", borderBottom: "1px solid var(--admin-border)" };
const cellStyle: CSSProperties = { borderBottom: "1px solid var(--admin-border)", color: "var(--admin-text)", fontSize: 12, verticalAlign: "middle" };
const controlStyle: CSSProperties = {
    background: "var(--admin-surface)",
    border: "1px solid var(--admin-border)",
    borderRadius: 999,
    color: "var(--admin-text)",
    fontSize: 12,
    fontWeight: 700,
    padding: "8px 12px",
    outline: "none",
};

/** Admin accounts. Read-only: admins cannot suspend or deactivate one another. */
export default function AdminStaffPanel() {
    const { user } = useAuth();
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const loadStaff = useCallback(() => {
        setLoading(true);
        setError("");
        apiFetch("/admin/users?role=admin&limit=50", { notifyOnError: false })
            .then((payload: { data?: StaffMember[] }) => setStaff(payload.data || []))
            .catch((err) => setError(err instanceof Error ? err.message : "Failed to load staff accounts"))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(loadStaff, 0);
        return () => window.clearTimeout(timer);
    }, [loadStaff]);

    const term = search.toLowerCase().trim();
    const rows = staff.filter((member) => `${member.name || ""} ${member.email || ""}`.toLowerCase().includes(term));
    const active = staff.filter((member) => (member.status || "Active") === "Active").length;
    const show = (value: number) => (loading ? "–" : String(value));

    return (
        <section style={{ display: "grid", gap: 12, paddingBottom: 16 }} className="select-none">
            <StatStrip
                items={[
                    { label: "Admin accounts", value: show(staff.length) },
                    { label: "Active", value: show(active), color: "#10B981" },
                    { label: "Suspended or deactivated", value: show(staff.length - active), color: "#EF4444" },
                ]}
            />

            <div className="admin-table-shell" style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", overflow: "hidden" }}>
                <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--admin-border)" }}>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                        <Search size={14} style={{ position: "absolute", left: 12, color: "var(--admin-text-secondary)", pointerEvents: "none" }} />
                        <input
                            type="text"
                            placeholder="Search name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ ...controlStyle, paddingLeft: 34, width: 230 }}
                        />
                    </div>
                    <button type="button" onClick={loadStaff} disabled={loading} aria-label="Refresh" title="Refresh" style={{ ...controlStyle, display: "inline-flex", padding: 9, cursor: "pointer" }}>
                        <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>

                {error && <div style={{ padding: "12px 18px", color: "var(--status-failed)", fontSize: 13, fontWeight: 700 }}>{error}</div>}

                <div style={{ maxHeight: "max(280px, calc(100vh - 260px))", overflow: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                            <tr>
                                {["Staff member", "Last login", "Joined", "Status"].map((head) => (
                                    <th key={head} style={headStyle}>{head}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {!rows.length && (
                                <tr>
                                    <td colSpan={4} style={{ ...cellStyle, textAlign: "center", color: "var(--admin-text-secondary)" }}>
                                        {loading ? "Loading..." : "No admin accounts found."}
                                    </td>
                                </tr>
                            )}
                            {rows.map((member) => (
                                <tr key={member._id}>
                                    <td style={cellStyle}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                            <span
                                                style={{
                                                    width: 34,
                                                    height: 34,
                                                    borderRadius: 999,
                                                    flexShrink: 0,
                                                    display: "grid",
                                                    placeItems: "center",
                                                    background: member.avatar ? `url(${member.avatar}) center/cover` : "var(--admin-primary)",
                                                    boxShadow: "0 0 0 2px var(--admin-surface), 0 0 0 3px var(--admin-primary-border)",
                                                    color: "#fff",
                                                    fontWeight: 800,
                                                }}
                                            >
                                                {!member.avatar && (member.name || member.email || "?").charAt(0).toUpperCase()}
                                            </span>
                                            <div>
                                                <strong style={{ fontSize: 13 }}>{member.name || "Unnamed"}</strong>
                                                {member.email && member.email === user?.email && (
                                                    <span style={{ marginLeft: 8, color: "var(--admin-primary)", fontSize: 10.5, fontWeight: 800 }}>YOU</span>
                                                )}
                                                <div style={{ color: "var(--admin-text-secondary)", fontSize: 11.5 }}>{member.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={cellStyle}>{formatDate(member.lastLogin)}</td>
                                    <td style={cellStyle}>{formatDate(member.createdAt)}</td>
                                    <td style={{ ...cellStyle, color: statusColor(member.status || "Active"), fontWeight: 800, textTransform: "uppercase", fontSize: 10.5 }}>
                                        {member.status || "Active"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}
