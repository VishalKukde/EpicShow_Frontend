"use client";

import { useEffect, useState, type CSSProperties } from "react";
import SlideGroup from "../shared/SlideGroup";
import Link from "next/link";
import { CalendarDays, ChevronDown, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { DashboardData } from "./types";
import AdminCalendarCard from "./AdminCalendarCard";
import StatStrip from "../shared/StatStrip";
import { ADMIN_PAGE_ROUTES } from "./constants";
import { compact, formatCurrency } from "./formatters";
import { BarList, ChartCard, Columns, Compare, Header, Trend, cardStyle } from "./analytics/charts";
import {
  CATEGORIES,
  MEASURES,
  formatMeasure,
  group,
  hourRows,
  isSold,
  topRows,
  trendRows,
  weekdayRows,
  type Fact,
  type Measure,
} from "./analytics/data";

type DashboardOverviewProps = {
  dashboard: DashboardData | null;
  loading: boolean;
};

type RecentOrder = {
  _id: string;
  userName?: string;
  totalAmount?: number;
  paymentStatus: string;
  createdDate?: string;
  bookingTitle?: string;
  bookingType?: string;
};

type OrderSummary = {
  data: RecentOrder[];
  stats: { refundInitiatedOrders?: number };
};

const STATUS_VARS: Record<string, string> = {
  Paid: "var(--status-paid)",
  Pending: "var(--status-pending)",
  Failed: "var(--status-failed)",
  Cancelled: "var(--status-cancelled)",
  Expired: "var(--status-expired)",
  Refunded: "var(--status-refunded)",
};

const orderTone = (status: string) =>
  `var(--status-${status === "success" ? "paid" : status === "refund_initiated" ? "refund-initiated" : status})`;

const rowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "9px 16px",
  borderTop: "1px solid var(--admin-border)",
  color: "var(--admin-text)",
  fontSize: 12,
  textDecoration: "none",
};

const ellipsis: CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

const gridStyle = (min: number): CSSProperties => ({
  display: "grid",
  gap: 14,
  gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`,
  alignItems: "stretch",
});

const rangeQuery = (start: string, end: string) =>
  `?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`;

/** The dashboard opens on the current month, matching the calendar's default. */
function thisMonth() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return {
    label: `${start.toLocaleString("en-US", { month: "short" })} ${now.getFullYear()}`,
    query: rangeQuery(start.toISOString(), end.toISOString()),
  };
}

function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (key: T) => void }) {
  return (
    <SlideGroup style={{ ...cardStyle, display: "inline-flex", flexWrap: "wrap", gap: 2, padding: 3, borderRadius: 10 }}>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          data-active={value === option.key}
          aria-pressed={value === option.key}
          onClick={() => onChange(option.key)}
          style={{
            border: "none",
            borderRadius: 7,
            padding: "5px 11px",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            background: "transparent",
            color: value === option.key ? "#fff" : "var(--admin-text-secondary)",
          }}
        >
          {option.label}
        </button>
      ))}
    </SlideGroup>
  );
}

export default function DashboardOverview({ dashboard, loading }: DashboardOverviewProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterLabel, setFilterLabel] = useState(() => thisMonth().label);
  const [range, setRange] = useState(() => thisMonth().query);
  const [category, setCategory] = useState("all");
  const [measure, setMeasure] = useState<Measure>("revenue");
  const [result, setResult] = useState<{ range: string; facts: Fact[]; error: boolean } | null>(null);
  const [orders, setOrders] = useState<OrderSummary | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch(`/admin/dashboard/analytics${range}`, { notifyOnError: false })
      .then((payload: { data: Fact[] }) => {
        if (active) setResult({ range, facts: payload.data || [], error: false });
      })
      .catch(() => {
        if (active) setResult({ range, facts: [], error: true });
      });
    return () => {
      active = false;
    };
  }, [range]);

  useEffect(() => {
    let active = true;
    apiFetch("/admin/orders?page=1&limit=8", { notifyOnError: false })
      .then((payload: OrderSummary) => {
        if (active) setOrders(payload);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const busy = result?.range !== range;
  const facts = (result?.facts || []).filter((fact) => category === "all" || fact.category === category);
  const sold = facts.filter(isSold);

  const revenue = sold.reduce((sum, fact) => sum + fact.amount, 0);
  const tickets = sold.reduce((sum, fact) => sum + fact.tickets, 0);
  const cancelled = facts.filter((fact) => fact.status === "cancelled" || fact.status === "refunded").length;
  const show = (value: string) => (result ? value : "–");

  const format = (value: number) => formatMeasure(value, measure);
  const measureLabel = MEASURES.find((item) => item.key === measure)?.label ?? "";
  const venueTitle = category === "movies" ? "Theatre-wise" : category === "trains" ? "Route-wise" : category === "all" ? "Theatre & venue-wise" : "Venue-wise";

  const trend = trendRows(sold, measure);
  const venues = topRows(group(sold, "venue", measure));
  const titles = group(sold, "title", measure).slice(0, 8);
  const categories = group(sold, "category", measure);
  const methods = group(sold, "method", measure);
  const statuses = group(facts, "status", "bookings").map((row) => ({ ...row, color: STATUS_VARS[row.label] }));
  const weekdays = weekdayRows(sold, measure);
  const hours = hourRows(sold, measure);

  const refundsWaiting = orders?.stats?.refundInitiatedOrders ?? 0;

  return (
    <section style={{ display: "grid", gap: 14, paddingBottom: 28 }}>
      {/* One filter row drives every chart below. */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <Segmented options={[{ key: "all", label: "All" }, ...CATEGORIES]} value={category} onChange={setCategory} />
        <span style={{ flex: 1 }} />
        <Segmented options={MEASURES} value={measure} onChange={setMeasure} />
        <div style={{ position: "relative" }}>
          <button
            type="button"
            onClick={() => setFilterOpen((open) => !open)}
            aria-expanded={filterOpen}
            style={{ ...cardStyle, borderRadius: 10, display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 12px", color: "var(--admin-text)", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
          >
            <CalendarDays size={14} />
            {filterLabel}
            <ChevronDown size={13} />
          </button>
          {/* Kept mounted so the chosen date survives closing the panel. */}
          <div style={{ display: filterOpen ? "block" : "none", position: "absolute", top: "calc(100% + 6px)", right: 0, width: 340, zIndex: 30, filter: "drop-shadow(0 18px 40px rgba(0,0,0,.18))" }}>
            <AdminCalendarCard
              onFilterChange={(state) => {
                setFilterLabel(state.mode === "overall" ? "All time" : state.label);
                setRange(state.startDate && state.endDate ? rangeQuery(state.startDate, state.endDate) : "");
              }}
            />
          </div>
        </div>
      </div>

      <StatStrip
        items={[
          { label: "Revenue", value: show(formatCurrency(revenue)), color: "#10B981" },
          { label: "Paid bookings", value: show(compact.format(sold.length)) },
          { label: "Tickets sold", value: show(compact.format(tickets)), color: "#38BDF8" },
          { label: "Average booking", value: show(formatCurrency(sold.length ? Math.round(revenue / sold.length) : 0)), color: "#818CF8" },
          { label: "Cancellation rate", value: show(`${facts.length ? Math.round((cancelled / facts.length) * 100) : 0}%`), color: "#EC4899" },
          { label: "Total users (Pro)", value: loading ? "–" : `${compact.format(dashboard?.kpis?.totalUsers ?? 0)} (${compact.format(dashboard?.kpis?.proUsers ?? 0)})`, color: "#F59E0B" },
        ]}
      />

      {refundsWaiting > 0 && (
        <Link
          href={ADMIN_PAGE_ROUTES.refunds}
          style={{ ...cardStyle, ...rowStyle, borderTop: "1px solid var(--admin-border)", borderLeft: "3px solid #F59E0B", fontWeight: 700 }}
        >
          <span style={{ flex: 1 }}>
            {refundsWaiting} refund{refundsWaiting === 1 ? "" : "s"} waiting for your approval
          </span>
          Review
          <ChevronRight size={14} />
        </Link>
      )}

      {result?.error && (
        <div style={{ ...cardStyle, padding: 16, color: "var(--status-failed)", fontSize: 12, fontWeight: 700 }}>
          Could not load chart data. Check that the backend is running the latest code, then reload.
        </div>
      )}

      <div style={{ display: "grid", gap: 14, opacity: busy ? 0.55 : 1, transition: "opacity .2s" }}>
        <ChartCard title={`${measureLabel} over time`} hint="Paid bookings" rows={trend} format={format}>
          <Trend rows={trend} format={format} />
        </ChartCard>

        <div style={gridStyle(380)}>
          <ChartCard title={`${venueTitle} ${measureLabel.toLowerCase()}`} rows={venues} format={format}>
            <BarList rows={venues} format={format} />
          </ChartCard>
          <ChartCard title={`Top titles by ${measureLabel.toLowerCase()}`} rows={titles} format={format}>
            <BarList rows={titles} format={format} />
          </ChartCard>
        </div>

        <div style={gridStyle(280)}>
          <ChartCard title={`${measureLabel} by category`} rows={categories} format={format}>
            <BarList rows={categories} format={format} />
          </ChartCard>
          <ChartCard title="Booking status" hint="All bookings" rows={statuses} format={(value) => compact.format(value)}>
            <BarList rows={statuses} format={(value) => compact.format(value)} />
          </ChartCard>
          <ChartCard title={`${measureLabel} by payment method`} rows={methods} format={format}>
            <BarList rows={methods} format={format} />
          </ChartCard>
        </div>

        <div style={gridStyle(380)}>
          <ChartCard title={`${measureLabel} by day of week`} hint="Day the booking was made" rows={weekdays} format={format}>
            <Columns rows={weekdays} format={format} />
          </ChartCard>
          <ChartCard title={`${measureLabel} by hour`} hint="Time the booking was made (IST)" rows={hours} format={format}>
            <Columns rows={hours} format={format} labelEvery={4} />
          </ChartCard>
        </div>

        <Compare facts={facts} measure={measure} format={formatMeasure} />
      </div>

      {!!orders?.data?.length && (
        <div style={{ ...cardStyle, overflow: "hidden" }}>
          <div style={{ padding: "11px 16px" }}>
            <Header title="Recent orders" hint="Latest across all categories">
              <Link href={ADMIN_PAGE_ROUTES.orders} style={{ color: "var(--admin-primary)", fontSize: 12, fontWeight: 700 }}>
                View all
              </Link>
            </Header>
          </div>
          {orders.data.map((order) => (
            <div key={order._id} style={rowStyle}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", ...ellipsis }}>{order.bookingTitle || order.bookingType || "Booking"}</strong>
                <span style={{ display: "block", color: "var(--admin-text-secondary)", fontSize: 11, ...ellipsis }}>
                  {order.userName || "Guest"}
                  {order.createdDate && ` · ${new Date(order.createdDate).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}`}
                </span>
              </span>
              <span style={{ color: orderTone(order.paymentStatus), fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                {order.paymentStatus.replace(/_/g, " ")}
              </span>
              <strong style={{ minWidth: 70, textAlign: "right" }}>{formatCurrency(order.totalAmount || 0)}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
