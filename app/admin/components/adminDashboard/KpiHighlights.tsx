import KpiCard from "./KpiCard";
import { compact, formatCurrency } from "./formatters";
import type { DashboardData } from "./types";

type KpiHighlightsProps = {
    dashboard: DashboardData | null;
    loading: boolean;
};

export default function KpiHighlights({ dashboard, loading }: KpiHighlightsProps) {
    const totalBookings = dashboard?.kpis?.totalBookings ?? dashboard?.totalBookings ?? 0;
    const revenue = dashboard?.kpis?.revenue ?? dashboard?.totalRevenue ?? 0;
    const totalUsers = dashboard?.kpis?.totalUsers ?? dashboard?.activeUsers ?? 0;
    const proUsers = dashboard?.kpis?.proUsers ?? 0;
    const freeUsers =
        dashboard?.kpis?.freeUsers !== undefined && dashboard.kpis.freeUsers > 0
            ? dashboard.kpis.freeUsers
            : Math.max(totalUsers - proUsers, 0);

    return (
        <div className="admin-kpi-grid-3" style={{ display: "grid", gap: 14 }}>
            <KpiCard
                label="Total Bookings"
                rawValue={totalBookings}
                formatter={(val) => (loading ? "–" : compact.format(val))}
                isInteger={true}
                helper="Across all active categories"
                color="var(--admin-primary)"
            />
            <KpiCard
                label="Total Revenue"
                rawValue={revenue}
                formatter={(val) => (loading ? "–" : formatCurrency(val))}
                isInteger={false}
                helper="Paid and confirmed sales"
                color="var(--admin-primary)"
            />
            <KpiCard
                label="Total Users"
                rawValue={totalUsers}
                formatter={(val) => (loading ? "–" : compact.format(val))}
                isInteger={true}
                helper="Membership breakdown"
                color="var(--admin-primary)"
                subMetrics={[
                    { label: "Free", rawValue: freeUsers, formatter: (val) => compact.format(val), isInteger: true, color: "var(--admin-text-muted)" },
                    { label: "Pro", rawValue: proUsers, formatter: (val) => compact.format(val), isInteger: true, color: "var(--admin-primary)" },
                ]}
            />
        </div>
    );
}
