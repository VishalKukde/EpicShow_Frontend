import StatStrip from "../shared/StatStrip";
import { compact, formatCurrency } from "./formatters";
import type { BookingType, DashboardData } from "./types";

type RouteOverviewProps = {
  activeItem: BookingType;
  dashboard: DashboardData | null;
  loading: boolean;
};

export default function RouteOverview({ activeItem, dashboard, loading }: RouteOverviewProps) {
  const stats = dashboard?.categoryStats.find((item) => item.type === activeItem);

  const totalBookings = stats?.totalBookings || 0;
  const pending = stats?.pending || 0;
  const refunds = stats?.refunds || 0;
  const paid = Math.max(totalBookings - pending - refunds, 0);
  const successRate = totalBookings > 0 ? Math.min(Math.round((paid / totalBookings) * 100), 100) : 100;
  const show = (value: string) => (loading ? "–" : value);

  return (
    <div style={{ marginBottom: 12 }}>
      <StatStrip
        items={[
          { label: "Bookings", value: show(compact.format(totalBookings)) },
          { label: "Revenue", value: show(formatCurrency(stats?.totalSales || 0)), color: "#10B981" },
          { label: "Success rate", value: show(`${successRate}%`), color: "#38BDF8" },
          { label: "Pending", value: show(compact.format(pending)), color: "#F59E0B" },
          { label: "Refunds", value: show(compact.format(refunds)), color: "#818CF8" },
        ]}
      />
    </div>
  );
}
