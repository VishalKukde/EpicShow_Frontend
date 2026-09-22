"use client";

import type { ReactNode } from "react";
import type { DashboardData } from "./types";
import AdminInformativeCard from "./AdminInformativeCard";
import AdminCalendarCard, { DateFilterState } from "./AdminCalendarCard";
import KpiHighlights from "./KpiHighlights";
import CategoryStatsGrid from "./CategoryStatsGrid";
import RevenueChart from "./RevenueChart";
import CategorySplit from "./CategorySplit";
import { sortByCategoryOrder } from "./constants";

const ACTIVE_CATEGORIES = new Set(["movies", "sports", "trains", "gaming"]);

type DashboardOverviewProps = {
  dashboard: DashboardData | null;
  loading: boolean;
  onDateFilterChange?: (filterState: DateFilterState) => void;
};

/** Quiet rule + small-caps heading that separates one band of the overview from the next. */
function SectionHeading({ title, hint }: { title: string; hint?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <span
        style={{
          color: "var(--admin-text-muted)",
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: ".16em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      >
        {title}
      </span>
      <span style={{ flex: 1, height: 1, background: "var(--admin-border)" }} />
      {hint && (
        <span style={{ color: "var(--admin-text-muted)", fontSize: 11, fontWeight: 500 }}>{hint}</span>
      )}
    </div>
  );
}

export default function DashboardOverview({
  dashboard,
  loading,
  onDateFilterChange,
}: DashboardOverviewProps) {
  const allStats = dashboard?.categoryStats || [];
  const stats = sortByCategoryOrder(allStats.filter((s) => s.type && ACTIVE_CATEGORIES.has(s.type)));
  const splits = sortByCategoryOrder(
    (dashboard?.categorySplits || []).filter((s) => s.type && ACTIVE_CATEGORIES.has(s.type))
  );

  return (
    <section style={{ display: "grid", gap: 26, paddingBottom: 40 }}>
      {/* ── Hero: live channel ticker (left) · date filter (right) ── */}
      <div className="admin-overview-split" style={{ display: "grid", gap: 16, alignItems: "start" }}>
        <AdminInformativeCard dashboard={dashboard} loading={loading} />
        <AdminCalendarCard onFilterChange={onDateFilterChange} />
      </div>

      {/* ── Performance: headline counters ── */}
      <div style={{ display: "grid", gap: 14 }}>
        <SectionHeading title="Performance" hint="All active categories" />
        <KpiHighlights dashboard={dashboard} loading={loading} />
      </div>

      {/* ── Verticals: per-category bookings and revenue ── */}
      {stats.length > 0 && (
        <div style={{ display: "grid", gap: 14 }}>
          <SectionHeading title="Verticals" hint={`${stats.length} live`} />
          <CategoryStatsGrid stats={stats} />
        </div>
      )}

      {/* ── Trends: revenue over time and its category mix ── */}
      {dashboard && (
        <div style={{ display: "grid", gap: 14 }}>
          <SectionHeading title="Trends" />
          <div className="admin-overview-split" style={{ display: "grid", gap: 16, alignItems: "stretch" }}>
            <RevenueChart data={dashboard.monthlyRevenue} />
            <CategorySplit data={splits} />
          </div>
        </div>
      )}
    </section>
  );
}
