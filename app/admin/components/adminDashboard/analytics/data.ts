import { resolveCinemaName } from "@/lib/ticketShare";
import { compact, formatCurrency } from "../formatters";

/** One booking, as returned by /admin/dashboard/analytics. */
export type Fact = {
    category: string;
    status: string;
    venue: string;
    title: string;
    method: string;
    amount: number;
    tickets: number;
    createdAt: string | null;
};

export type Row = { label: string; value: number; color?: string };

export type Measure = "revenue" | "bookings" | "tickets";

export const MEASURES: { key: Measure; label: string }[] = [
    { key: "revenue", label: "Revenue" },
    { key: "bookings", label: "Bookings" },
    { key: "tickets", label: "Tickets" },
];

export const CATEGORIES = [
    { key: "movies", label: "Movies" },
    { key: "sports", label: "Sports" },
    { key: "events", label: "Events" },
    { key: "gaming", label: "Gaming" },
];

export const isSold = (fact: Fact) => fact.status === "paid" || fact.status === "confirmed";

export const measureOf = (fact: Fact, measure: Measure) =>
    measure === "revenue" ? fact.amount : measure === "tickets" ? fact.tickets : 1;

export const formatMeasure = (value: number, measure: Measure) =>
    measure === "revenue" ? formatCurrency(value) : compact.format(value);

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

/** Booking time shifted to IST, so the getUTC* readers return Indian clock values. */
const istTime = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60 * 1000);

type Dimension = {
    key: string;
    label: string;
    get: (fact: Fact) => string;
    /** Natural order; dimensions without one are ranked by value. */
    order?: string[];
};

export const DIMENSIONS: Dimension[] = [
    { key: "venue", label: "Theatre / venue", get: (f) => (f.category === "movies" ? resolveCinemaName(f.venue) : f.venue) },
    { key: "title", label: "Title", get: (f) => f.title },
    { key: "category", label: "Category", get: (f) => capitalize(f.category), order: CATEGORIES.map((c) => c.label) },
    { key: "method", label: "Payment method", get: (f) => capitalize(f.method || "not recorded") },
    { key: "status", label: "Status", get: (f) => capitalize(f.status === "confirmed" ? "paid" : f.status) },
    { key: "weekday", label: "Day of week", get: (f) => (f.createdAt ? WEEKDAYS[(istTime(f.createdAt).getUTCDay() + 6) % 7] : "Unknown"), order: WEEKDAYS },
    { key: "hour", label: "Hour of day", get: (f) => (f.createdAt ? HOURS[istTime(f.createdAt).getUTCHours()] : "Unknown"), order: HOURS },
    { key: "month", label: "Month", get: (f) => (f.createdAt ? MONTHS[istTime(f.createdAt).getUTCMonth()] : "Unknown"), order: MONTHS },
];

export const dimension = (key: string) => DIMENSIONS.find((item) => item.key === key) ?? DIMENSIONS[0];

export function group(facts: Fact[], key: string, measure: Measure): Row[] {
    const { get, order } = dimension(key);
    const totals = new Map<string, number>();
    for (const fact of facts) totals.set(get(fact), (totals.get(get(fact)) ?? 0) + measureOf(fact, measure));
    const rows = [...totals].map(([label, value]) => ({ label, value }));
    return order
        ? rows.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label))
        : rows.sort((a, b) => b.value - a.value);
}

/** Every slot of an ordered dimension, zeros included, so columns keep their positions. */
export function fill(rows: Row[], labels: string[]): Row[] {
    return labels.map((label) => ({ label, value: rows.find((row) => row.label === label)?.value ?? 0 }));
}

export const weekdayRows = (facts: Fact[], measure: Measure) => fill(group(facts, "weekday", measure), WEEKDAYS);
export const hourRows = (facts: Fact[], measure: Measure) => fill(group(facts, "hour", measure), HOURS);

/** Keeps the largest rows and folds the rest into "Other". */
export function topRows(rows: Row[], limit = 8): Row[] {
    if (rows.length <= limit) return rows;
    const rest = rows.slice(limit - 1).reduce((sum, row) => sum + row.value, 0);
    return [...rows.slice(0, limit - 1), { label: "Other", value: rest }];
}

/** Totals over time: by day for spans up to two months, otherwise by month. */
export function trendRows(facts: Fact[], measure: Measure): Row[] {
    const dated = facts.filter((f) => f.createdAt);
    if (!dated.length) return [];
    const times = dated.map((f) => istTime(f.createdAt as string).getTime());
    const first = new Date(Math.min(...times));
    const last = new Date(Math.max(...times));
    const daily = last.getTime() - first.getTime() <= 62 * 86400000;
    const labelOf = (date: Date) =>
        daily
            ? `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`
            : `${MONTHS[date.getUTCMonth()]} ${String(date.getUTCFullYear()).slice(2)}`;

    const totals = new Map<string, number>();
    const cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), daily ? first.getUTCDate() : 1));
    while (cursor <= last) {
        totals.set(labelOf(cursor), 0);
        if (daily) cursor.setUTCDate(cursor.getUTCDate() + 1);
        else cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    dated.forEach((fact, index) => {
        const label = labelOf(new Date(times[index]));
        totals.set(label, (totals.get(label) ?? 0) + measureOf(fact, measure));
    });
    return [...totals].map(([label, value]) => ({ label, value }));
}
