"use client";

// Small building blocks shared by the Admin and Organizer marketplace screens.
// They read the admin theme variables, so both workspaces look the same.
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import { apiFetch } from "@/lib/api";

export const inr = (value?: number | null) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

export const fmtDate = (value?: string | Date | null, withTime = true) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", ...(withTime && { timeStyle: "short" }) }).format(new Date(value))
    : "—";

export const errorText = (error: unknown, fallback = "Something went wrong") => (error instanceof Error ? error.message : fallback);

type Tone = "green" | "amber" | "red" | "blue" | "grey";

const TONES: Record<Tone, { fg: string; bg: string }> = {
  green: { fg: "var(--status-paid)", bg: "var(--status-paid-bg)" },
  amber: { fg: "var(--status-pending)", bg: "var(--status-pending-bg)" },
  red: { fg: "var(--status-failed)", bg: "var(--status-failed-bg)" },
  blue: { fg: "var(--admin-primary)", bg: "var(--admin-primary-soft)" },
  grey: { fg: "var(--admin-text-secondary)", bg: "var(--admin-soft)" },
};

const STATUS_TONE: Record<string, Tone> = {
  published: "green",
  active: "green",
  verified: "green",
  paid: "green",
  completed: "grey",
  scheduled: "blue",
  approved: "green",
  submitted: "amber",
  under_review: "amber",
  pending: "amber",
  processing: "blue",
  changes_requested: "amber",
  rejected: "red",
  failed: "red",
  suspended: "red",
  deactivated: "red",
  cancelled: "red",
  disabled: "red",
  draft: "grey",
  archived: "grey",
  unsubmitted: "grey",
};

export const label = (value?: string) => String(value || "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export function Badge({ children, tone, status }: { children?: ReactNode; tone?: Tone; status?: string }) {
  const t = TONES[tone || STATUS_TONE[status || ""] || "grey"];
  return (
    <span style={{ color: t.fg, background: t.bg, borderRadius: 999, padding: "2px 9px", fontSize: 10.5, fontWeight: 800, whiteSpace: "nowrap", textTransform: "capitalize" }}>
      {children ?? label(status)}
    </span>
  );
}

export const card: CSSProperties = { background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 16 };
export const input: CSSProperties = {
  width: "100%",
  background: "var(--admin-surface)",
  border: "1px solid var(--admin-border)",
  borderRadius: 10,
  color: "var(--admin-text)",
  fontSize: 13,
  fontWeight: 600,
  padding: "8px 11px",
  outline: "none",
};
export const th: CSSProperties = { textAlign: "left", padding: "9px 12px", fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", color: "var(--admin-text-secondary)", borderBottom: "1px solid var(--admin-border)", whiteSpace: "nowrap" };
export const td: CSSProperties = { padding: "10px 12px", fontSize: 12.5, color: "var(--admin-text)", borderBottom: "1px solid var(--admin-border)", verticalAlign: "middle" };

export function Btn({ variant = "ghost", busy, children, style, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "success"; busy?: boolean }) {
  const palette: Record<string, CSSProperties> = {
    primary: { background: "var(--admin-primary-strong)", color: "#fff", border: "1px solid transparent" },
    success: { background: "var(--status-paid)", color: "#fff", border: "1px solid transparent" },
    danger: { background: "var(--status-failed-bg)", color: "var(--status-failed)", border: "1px solid var(--status-failed-border)" },
    ghost: { background: "var(--admin-surface)", color: "var(--admin-text)", border: "1px solid var(--admin-border)" },
  };
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      style={{ ...palette[variant], borderRadius: 10, padding: "7px 13px", fontSize: 12, fontWeight: 800, cursor: rest.disabled || busy ? "not-allowed" : "pointer", opacity: rest.disabled || busy ? 0.55 : 1, whiteSpace: "nowrap", ...style }}
    >
      {busy ? "Working…" : children}
    </button>
  );
}

export function Field({ label: text, hint, children, span }: { label: string; hint?: string; children: ReactNode; span?: boolean }) {
  return (
    <label style={{ display: "grid", gap: 4, gridColumn: span ? "1 / -1" : undefined, minWidth: 0 }}>
      <span style={{ fontSize: 11, fontWeight: 800, color: "var(--admin-text-secondary)" }}>{text}</span>
      {children}
      {hint && <span style={{ fontSize: 10.5, color: "var(--admin-text-muted)", fontWeight: 600 }}>{hint}</span>}
    </label>
  );
}

export function Notice({ tone = "red", children }: { tone?: Tone; children: ReactNode }) {
  const t = TONES[tone];
  return (
    <div role={tone === "red" ? "alert" : "status"} style={{ background: t.bg, color: t.fg, borderRadius: 12, padding: "10px 14px", fontSize: 12.5, fontWeight: 700 }}>
      {children}
    </div>
  );
}

export function Spinner({ text = "Loading…" }: { text?: string }) {
  return <p style={{ padding: 36, textAlign: "center", color: "var(--admin-text-secondary)", fontSize: 13, fontWeight: 600 }}>{text}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p style={{ padding: 36, textAlign: "center", color: "var(--admin-text-secondary)", fontSize: 13, fontWeight: 600 }}>{children}</p>;
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="admin-modal-backdrop" style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(2,6,23,.65)", display: "grid", placeItems: "center", padding: 16 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} style={{ ...card, width: "100%", maxWidth: wide ? 880 : 520, maxHeight: "92vh", overflowY: "auto", padding: 20, boxShadow: "0 25px 60px rgba(0,0,0,.4)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "var(--admin-text)" }}>{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose} style={{ background: "none", border: "none", color: "var(--admin-text-secondary)", cursor: "pointer" }}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, padding: 10 }}>
      <Btn disabled={page <= 1} onClick={() => onPage(page - 1)}>Prev</Btn>
      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text-secondary)" }}>Page {page} of {pages}</span>
      <Btn disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Btn>
    </div>
  );
}

export function Stat({ label: text, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div style={{ ...card, padding: "12px 14px", minWidth: 0 }}>
      <div style={{ fontSize: 10.5, fontWeight: 800, color: "var(--admin-text-secondary)", textTransform: "uppercase" }}>{text}</div>
      <div style={{ fontSize: 22, fontWeight: 900, color: "var(--admin-text)", letterSpacing: "-.02em", marginTop: 2 }}>{value}</div>
      {hint && <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--admin-text-muted)" }}>{hint}</div>}
    </div>
  );
}

/** Loads a path with the shared API client; reload() refetches, extra deps refetch automatically. */
export function useLoad<T>(path: string | null, fetcher?: (path: string, options?: { notifyOnError?: boolean }) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(path));

  const load = useCallback(() => {
    if (!path) return;
    setLoading(true);
    (fetcher ? fetcher(path, { notifyOnError: false }) : apiFetch<T>(path, { notifyOnError: false }))
      .then((payload) => {
        setData(payload);
        setError("");
      })
      .catch((err) => setError(errorText(err, "Failed to load")))
      .finally(() => setLoading(false));
  }, [path, fetcher]);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return { data, error, loading, reload: load };
}

/** Tiny sparkline-style bar trend built from real daily points. */
export function TrendBars({ points, value }: { points: { date: string; revenue?: number; bookings?: number }[]; value: "revenue" | "bookings" }) {
  if (!points.length) return <Empty>No sales in this period yet.</Empty>;
  const max = Math.max(...points.map((p) => p[value] || 0), 1);
  const fmt = (v: number) => (value === "revenue" ? inr(v) : String(v));
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 600, color: "var(--admin-text-muted)", marginBottom: 6 }}>
        <span>Peak {fmt(max)}</span>
        <span>{points[0].date} → {points[points.length - 1].date}</span>
      </div>
      <div className="ov-bars" style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 150, borderBottom: "1px solid var(--admin-border)", backgroundImage: "linear-gradient(var(--admin-border) 1px, transparent 1px)", backgroundSize: "100% 50%", backgroundPosition: "top" }} role="img" aria-label={`${value} per day`}>
        {points.map((p) => (
          <div key={p.date} className="ov-bar" title={`${p.date}: ${fmt(p[value] || 0)}`} style={{ flex: 1, minWidth: 4, height: `${Math.max(((p[value] || 0) / max) * 100, 3)}%`, background: "linear-gradient(180deg, var(--admin-primary), var(--admin-secondary))", borderRadius: "5px 5px 2px 2px" }} />
        ))}
      </div>
    </div>
  );

}
