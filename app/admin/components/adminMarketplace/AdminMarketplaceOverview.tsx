"use client";

import { Badge, Notice, Spinner, Stat, TrendBars, card, fmtDate, inr, useLoad } from "@/components/marketplace/ui";

type Overview = {
  sales: { grossSales: number; periodGross: number; bookings: number; tickets: number; commissionSettled: number; defaultCommissionRate: number };
  listings: { active: number; pending: number; rejected: number; pendingEdits: number; upcoming: number };
  organizers: { pending: number; active: number; suspended: number };
  payouts: { pending: { n: number }; processing: { n: number }; failed: { n: number }; pendingAmount: number };
  refundsRecent: number;
  trend: { date: string; revenue: number; bookings: number }[];
  recentActivity: { _id: string; actorName: string; actorRole: string; action: string; resourceLabel: string; createdAt: string }[];
};

/** Marketplace figures for the Overview page, computed server-side from real bookings and listings. */
export default function AdminMarketplaceOverview() {
  const { data, error, loading } = useLoad<Overview>("/admin/marketplace/overview?days=30");

  if (loading && !data) return <Spinner text="Loading marketplace…" />;
  if (error) return <Notice>{error}</Notice>;
  if (!data) return null;

  return (
    <section style={{ display: "grid", gap: 12, marginTop: 22, paddingBottom: 32 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "var(--admin-text)" }}>Organizer marketplace</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
        <Stat label="Organizer gross sales" value={inr(data.sales.grossSales)} hint={`${inr(data.sales.periodGross)} in 30 days`} />
        <Stat label="Commission settled" value={inr(data.sales.commissionSettled)} hint={`Default rate ${data.sales.defaultCommissionRate}%`} />
        <Stat label="Bookings / tickets" value={`${data.sales.bookings} / ${data.sales.tickets}`} />
        <Stat label="Active listings" value={data.listings.active} hint={`${data.listings.upcoming} upcoming`} />
        <Stat label="Awaiting review" value={data.listings.pending + data.listings.pendingEdits} hint={`${data.listings.pendingEdits} edits to live listings`} />
        <Stat label="Rejected / changes asked" value={data.listings.rejected} />
        <Stat label="Organizers" value={`${data.organizers.active} active`} hint={`${data.organizers.pending} pending · ${data.organizers.suspended} suspended`} />
        <Stat label="Payouts to action" value={data.payouts.pending.n + data.payouts.processing.n} hint={`${inr(data.payouts.pendingAmount)} pending · ${data.payouts.failed.n} failed`} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12 }}>
        <div style={{ ...card, padding: 14 }}>
          <strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Organizer revenue, last 30 days</strong>
          <TrendBars points={data.trend} value="revenue" />
        </div>
        <div style={{ ...card, padding: 14 }}>
          <strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Recent platform activity</strong>
          {!data.recentActivity.length && <p style={{ fontSize: 12.5, color: "var(--admin-text-secondary)" }}>Nothing recorded yet.</p>}
          {data.recentActivity.map((a) => (
            <div key={a._id} style={{ display: "flex", gap: 8, padding: "4px 0", fontSize: 12, color: "var(--admin-text)", flexWrap: "wrap" }}>
              <Badge tone="blue">{a.action}</Badge><span style={{ fontWeight: 700 }}>{a.resourceLabel}</span><span style={{ color: "var(--admin-text-muted)", marginLeft: "auto" }}>{a.actorName || "System"} · {fmtDate(a.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
