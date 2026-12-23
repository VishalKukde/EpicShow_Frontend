"use client";

import { useState } from "react";
import Link from "next/link";
import { IndianRupee, ShoppingBag, Ticket, Wallet, type LucideIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Badge, Btn, Empty, Notice, Spinner, Stat, TrendBars, card, errorText, fmtDate, inr, input, td, th } from "@/components/marketplace/ui";
import { openInvoice } from "@/components/marketplace/invoice";
import { useOrganizer } from "./OrganizerContext";
import { useOrgLoad } from "./useOrgLoad";
import { FoodSummaryWidget } from "./FoodPanels";

type Overview = {
  days: number;
  listings: { active: number; draft: number; pending: number; needsAttention: number };
  sales: { grossSales: number; commissionRate: number; estimatedCommission: number; estimatedNet: number } | null;
  bookings: number;
  tickets: number;
  lifetime: { grossSales?: number; bookings: number; tickets: number };
  trend: { date: string; revenue?: number; bookings: number }[];
  upcoming: { _id: string; title: string; startDateTime: string }[];
  adminComments: { id: string; title: string; lifecycle: string; comment: string }[];
};

export function OverviewPanel() {
  const { can, active } = useOrganizer();
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [listing, setListing] = useState("");
  const listings = useOrgLoad<{ listings: { _id: string; title: string }[] }>("/organizer/listings?limit=50");
  const { data, error, loading } = useOrgLoad<Overview>(`/organizer/overview?days=${days}${listing ? `&listing=${listing}` : ""}`);
  const inventory = useOrgLoad<{ alerts: { listingId: string; listing: string; tier: string; remaining: number; soldOut: boolean }[] }>(can("ticket.manage") ? "/organizer/inventory" : null);

  const first = (user?.name || "").split(" ")[0];
  const trendTotal = data ? data.trend.reduce((sum, p) => sum + ((data.sales ? p.revenue : p.bookings) || 0), 0) : 0;
  const alerts = inventory.data?.alerts || [];

  return (
    <div style={{ display: "grid", gap: 22, paddingBottom: 40, maxWidth: 1240 }}>
      <style>{`
        .ov-kpi{transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
        .ov-kpi:hover{transform:translateY(-2px);border-color:var(--admin-primary-border);box-shadow:0 18px 36px -24px rgba(79,70,229,.45)}
        .ov-bar{transition:opacity .15s}.ov-bars:hover .ov-bar{opacity:.5}.ov-bars .ov-bar:hover{opacity:1}
      `}</style>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: "-.02em", color: "var(--admin-text)" }}>{first ? `Welcome back, ${first}` : "Overview"}</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, fontWeight: 500, color: "var(--admin-text-secondary)" }}>Here is how {active?.organization.name || "your organization"} is doing.</p>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select aria-label="Listing" style={{ maxWidth: 220 }} value={listing} onChange={(e) => setListing(e.target.value)}>
            <option value="">All listings</option>
            {listings.data?.listings.map((l) => <option key={l._id} value={l._id}>{l.title}</option>)}
          </select>
          <select aria-label="Date range" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
          </select>
        </div>
      </div>

      <FoodSummaryWidget />

      {error && <Notice>{error}</Notice>}
      {loading && !data ? <Spinner /> : data && (
        <>
          <section aria-label="Performance" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 14 }}>
            {data.sales && <Kpi Icon={IndianRupee} tone="indigo" label="Gross sales" value={inr(data.sales.grossSales)} hint={`Last ${data.days} days, before commission`} />}
            {data.sales && <Kpi Icon={Wallet} tone="green" label="Est. net earnings" value={inr(data.sales.estimatedNet)} hint={`After ${data.sales.commissionRate}% commission (${inr(data.sales.estimatedCommission)})`} />}
            <Kpi Icon={ShoppingBag} tone="sky" label="Bookings" value={data.bookings} hint={`${data.lifetime.bookings} all time`} />
            <Kpi Icon={Ticket} tone="amber" label="Tickets sold" value={data.tickets} hint={`${data.lifetime.tickets} all time`} />
          </section>

          <section aria-label="Listings" style={{ ...card, padding: 6, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}>
            <Pill href="/organizer/listings" color="var(--status-paid)" label="Active listings" value={data.listings.active} />
            <Pill href="/organizer/listings" color="var(--admin-text-muted)" label="Drafts" value={data.listings.draft} />
            <Pill href="/organizer/approvals" color="var(--status-pending)" label="Pending approval" value={data.listings.pending} />
            <Pill href="/organizer/listings" color="var(--status-failed)" label="Needs attention" value={data.listings.needsAttention} />
          </section>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))", gap: 16, alignItems: "start" }}>
            <div style={{ ...card, padding: 20 }}>
              <CardHead title={data.sales ? "Revenue per day" : "Bookings per day"} sub={`Last ${data.days} days`} right={data.sales ? inr(trendTotal) : String(trendTotal)} />
              <div style={{ marginTop: 14 }}><TrendBars points={data.trend} value={data.sales ? "revenue" : "bookings"} /></div>
            </div>
            <div style={{ ...card, padding: 20 }}>
              <CardHead title="Upcoming" sub="Your next shows" />
              {!data.upcoming.length && <p style={{ margin: "16px 0 4px", fontSize: 13, color: "var(--admin-text-secondary)" }}>No upcoming shows yet.</p>}
              <div style={{ display: "grid", gap: 4, marginTop: 10 }}>
                {data.upcoming.map((u) => {
                  const d = new Date(u.startDateTime);
                  return (
                    <Link key={u._id} href={`/organizer/listings/${u._id}`} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 6px", borderRadius: 12, textDecoration: "none" }}>
                      <span style={{ display: "grid", placeItems: "center", width: 46, height: 46, borderRadius: 12, background: "var(--admin-primary-soft)", color: "var(--admin-primary)", lineHeight: 1.1, textAlign: "center", flexShrink: 0 }}>
                        <span><span style={{ display: "block", fontSize: 15, fontWeight: 900 }}>{d.getDate()}</span><span style={{ display: "block", fontSize: 9.5, fontWeight: 800, textTransform: "uppercase" }}>{d.toLocaleString("en-IN", { month: "short" })}</span></span>
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 700, color: "var(--admin-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.title}</span>
                        <span style={{ display: "block", fontSize: 12, color: "var(--admin-text-muted)" }}>{fmtDate(u.startDateTime)}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {(!!data.adminComments.length || !!alerts.length) && (
            <div style={{ ...card, padding: 20 }}>
              <CardHead title="Needs your attention" sub="Review feedback and stock warnings" />
              <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
                {data.adminComments.map((c) => (
                  <div key={c.id} style={{ padding: "12px 14px", borderRadius: 12, background: "var(--admin-soft)", fontSize: 13, color: "var(--admin-text)", lineHeight: 1.5 }}>
                    <Link href={`/organizer/listings/${c.id}`} style={{ fontWeight: 800, color: "var(--admin-primary)" }}>{c.title}</Link> <Badge status={c.lifecycle} />
                    <div style={{ marginTop: 4, color: "var(--admin-text-secondary)" }}>{c.comment}</div>
                  </div>
                ))}
                {alerts.map((a) => <Notice key={`${a.listingId}${a.tier}`} tone={a.soldOut ? "red" : "amber"}>{a.listing} · {a.tier} {a.soldOut ? "is sold out" : `has only ${a.remaining} left`}</Notice>)}
              </div>
            </div>
          )}
          <p style={{ margin: 0, fontSize: 12, color: "var(--admin-text-muted)", fontWeight: 500 }}>Gross sales are before commission and refunds. Net earnings are an estimate; settled amounts are on Earnings &amp; Payouts.</p>
        </>
      )}
    </div>
  );
}

const TONES = {
  indigo: ["var(--admin-primary)", "var(--admin-primary-soft)"],
  green: ["var(--status-paid)", "var(--status-paid-bg)"],
  sky: ["#0ea5e9", "rgba(14,165,233,.14)"],
  amber: ["var(--status-pending)", "var(--status-pending-bg)"],
} as const;

function Kpi({ Icon, tone, label, value, hint }: { Icon: LucideIcon; tone: keyof typeof TONES; label: string; value: React.ReactNode; hint?: string }) {
  const [fg, bg] = TONES[tone];
  return (
    <div className="ov-kpi" style={{ ...card, padding: 20, borderRadius: 20, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--admin-text-secondary)" }}>{label}</span>
        <span style={{ display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 12, color: fg, background: bg }}><Icon size={18} /></span>
      </div>
      <div style={{ marginTop: 10, fontSize: 30, fontWeight: 900, letterSpacing: "-.03em", lineHeight: 1.1, color: "var(--admin-text)" }}>{value}</div>
      {hint && <div style={{ marginTop: 8, fontSize: 12, fontWeight: 500, color: "var(--admin-text-muted)", lineHeight: 1.4 }}>{hint}</div>}
    </div>
  );
}

function Pill({ href, color, label, value }: { href: string; color: string; label: string; value: number }) {
  return (
    <Link href={href} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, textDecoration: "none", minWidth: 0 }}>
      <span style={{ width: 9, height: 9, borderRadius: 999, background: color, flexShrink: 0 }} />
      <span style={{ fontSize: 24, fontWeight: 900, color: "var(--admin-text)", letterSpacing: "-.02em" }}>{value}</span>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--admin-text-secondary)" }}>{label}</span>
    </Link>
  );
}

function CardHead({ title, sub, right }: { title: string; sub?: string; right?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
      <div>
        <div style={{ fontSize: 15, fontWeight: 800, color: "var(--admin-text)" }}>{title}</div>
        {sub && <div style={{ marginTop: 2, fontSize: 12, fontWeight: 500, color: "var(--admin-text-muted)" }}>{sub}</div>}
      </div>
      {right && <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: "-.02em", color: "var(--admin-text)" }}>{right}</div>}
    </div>
  );
}

export function AnalyticsPanel() {
  const [days, setDays] = useState(30);
  const overview = useOrgLoad<Overview>(`/organizer/overview?days=${days}`);
  const analytics = useOrgLoad<{ ticketCategories: { listing: string; tier: string; sold: number; revenue: number }[]; cancelledBookings: number }>("/organizer/analytics");
  const o = overview.data;
  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Revenue & analytics</h1>
        <select aria-label="Date range" style={{ ...input, maxWidth: 140, marginLeft: "auto" }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
        </select>
      </div>
      {(overview.error || analytics.error) && <Notice>{overview.error || analytics.error}</Notice>}
      {o && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12 }}>
          <div style={{ ...card, padding: 14 }}><strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Revenue per day</strong><TrendBars points={o.trend} value="revenue" /></div>
          <div style={{ ...card, padding: 14 }}><strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Bookings per day</strong><TrendBars points={o.trend} value="bookings" /></div>
        </div>
      )}
      <div style={{ ...card, overflowX: "auto" }}>
        <div style={{ padding: "12px 14px", fontSize: 12.5, fontWeight: 800, color: "var(--admin-text)" }}>Ticket category performance {analytics.data && <span style={{ color: "var(--admin-text-muted)", fontWeight: 600 }}>· {analytics.data.cancelledBookings} cancelled bookings</span>}</div>
        {analytics.loading && !analytics.data ? <Spinner /> : !analytics.data?.ticketCategories.length ? <Empty>No tickets sold yet.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Listing", "Category", "Sold", "Revenue"].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{analytics.data.ticketCategories.map((c) => <tr key={c.listing + c.tier}><td style={{ ...td, fontWeight: 700 }}>{c.listing}</td><td style={td}>{c.tier}</td><td style={td}>{c.sold}</td><td style={td}>{inr(c.revenue)}</td></tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

type Earnings = {
  earnings: {
    commissionRate: number; grossSales: number; bookings: number; tickets: number; unsettledGross: number; estimatedUnsettledNet: number;
    pending: number; processing: number; paid: number; failed: number;
    payouts: { _id: string; periodStart: string; periodEnd: string; grossSales: number; refundAdjustments: number; commission: number; commissionRate: number; deductions: number; netPayable: number; status: string; reference: string; invoiceNumber?: string }[];
  };
};

export function EarningsPanel() {
  const { data, error, loading } = useOrgLoad<Earnings>("/organizer/earnings");
  const { active } = useOrganizer();
  const [invoiceError, setInvoiceError] = useState("");
  const invoice = (id: string) => openInvoice(`/organizer/payouts/${id}/invoice`, { "x-organization-id": active?.organization.id || "" }).catch((err) => setInvoiceError(errorText(err)));
  const e = data?.earnings;
  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Earnings & payouts</h1>
      <p style={{ margin: 0, color: "var(--admin-text-secondary)", fontSize: 12.5, fontWeight: 600 }}>EpicShow collects payments and settles to you. Settlements are created and paid by EpicShow; you can see their status here but not change it.</p>
      {error && <Notice>{error}</Notice>}
      {invoiceError && <Notice>{invoiceError}</Notice>}
      {loading && !e ? <Spinner /> : e && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
            <Stat label="Gross sales (all time)" value={inr(e.grossSales)} hint={`${e.bookings} bookings · ${e.tickets} tickets`} />
            <Stat label="Not yet settled" value={inr(e.unsettledGross)} hint={`≈ ${inr(e.estimatedUnsettledNet)} after ${e.commissionRate}% commission`} />
            <Stat label="Pending settlement" value={inr(e.pending)} />
            <Stat label="Processing" value={inr(e.processing)} />
            <Stat label="Paid out" value={inr(e.paid)} />
            <Stat label="Failed" value={inr(e.failed)} />
          </div>
          <div style={{ ...card, overflowX: "auto" }}>
            {!e.payouts.length ? <Empty>No settlements yet.</Empty> : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr>{["Period", "Gross", "Refund adj.", "Commission", "Deductions", "Net payable", "Status", "Reference", "Invoice"].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>{e.payouts.map((p) => (
                  <tr key={p._id}><td style={td}>{fmtDate(p.periodStart, false)} – {fmtDate(p.periodEnd, false)}</td><td style={td}>{inr(p.grossSales)}</td><td style={td}>−{inr(p.refundAdjustments)}</td><td style={td}>−{inr(p.commission)} ({p.commissionRate}%)</td><td style={td}>−{inr(p.deductions)}</td><td style={{ ...td, fontWeight: 800 }}>{inr(p.netPayable)}</td><td style={td}><Badge status={p.status} /></td><td style={td}>{p.reference || "—"}</td><td style={td}><Btn onClick={() => invoice(p._id)}>{p.invoiceNumber || "Invoice"}</Btn></td></tr>
                ))}</tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
