"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Database,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Pencil,
  Search,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { hasMatchStarted } from "@/app/sports/data";
import type { SportEvent } from "./AdminAddSportPanel";
import SportsVisibilityCard from "./SportsVisibilityCard";

type Filter = "UPCOMING" | "COMPLETED" | "HIDDEN" | "ALL";

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const addDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** "07:30 PM" -> "19:30" for <input type="time"> */
const to24 = (value?: string) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((value || "").trim());
  if (!m) return "19:30";
  let h = Number(m[1]) % 12;
  if (/pm/i.test(m[3] || "")) h += 12;
  if (!m[3]) h = Number(m[1]);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};

/** "19:30" -> "07:30 PM" (the format the booking pages expect) */
const to12 = (value: string) => {
  const [hh, mm] = value.split(":").map(Number);
  const suffix = hh >= 12 ? "PM" : "AM";
  const h = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${suffix}`;
};

const prettyDate = (date: string) => {
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? date
    : new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(d);
};

const statusOf = (date: string, time?: string) => {
  if (date === todayIso() && !hasMatchStarted(date, time)) return { label: "Today", tone: "bg-sky-500/15 text-sky-500 border-sky-500/30" };
  return hasMatchStarted(date, time)
    ? { label: "Completed", tone: "bg-slate-500/15 text-slate-400 border-slate-500/30" }
    : { label: "Upcoming", tone: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" };
};

const INPUT_STYLE = {
  background: "var(--admin-soft)",
  border: "1px solid var(--admin-border)",
  color: "var(--admin-text)",
};
const INPUT_CLASS = "w-full rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:border-indigo-500";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span style={{ color: "var(--admin-text-secondary)" }} className="mb-1 block text-[11px] font-bold uppercase tracking-wider">
        {label}
      </span>
      {children}
    </label>
  );
}

type EditorForm = {
  league: string;
  matchNo: string;
  teamA: string;
  teamB: string;
  date: string;
  time: string; // 24h for the input
  venue: string;
  city: string;
  description: string;
  imageUrl: string;
  standard: string;
  premium: string;
  vip: string;
};

const toForm = (item: SportEvent): EditorForm => ({
  league: item.league || "",
  matchNo: item.matchNo || "",
  teamA: item.teamA || "",
  teamB: item.teamB || "",
  date: item.date || "",
  time: to24(item.time),
  venue: item.venue || "",
  city: item.city || "",
  description: item.description || "",
  imageUrl: item.imageUrl || "",
  standard: String(item.prices?.standard ?? 350),
  premium: String(item.prices?.premium ?? 500),
  vip: String(item.prices?.vip ?? 750),
});

function EditorModal({
  item,
  onClose,
  onSaved,
}: {
  item: SportEvent;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState<EditorForm>(() => toForm(item));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<EditorForm>) => setForm((prev) => ({ ...prev, ...patch }));

  const preview = form.date ? statusOf(form.date, form.time) : null;
  const dateChanged = form.date !== item.date || to12(form.time) !== (item.time || "");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ bookingsUpdated?: number }>(`/sports/${item._id}`, {
        method: "PUT",
        body: JSON.stringify({
          league: form.league,
          matchNo: form.matchNo,
          teamA: form.teamA,
          teamB: form.teamB,
          date: form.date,
          time: to12(form.time),
          venue: form.venue,
          city: form.city,
          description: form.description,
          imageUrl: form.imageUrl,
          prices: { standard: Number(form.standard), premium: Number(form.premium), vip: Number(form.vip) },
        }),
      });
      const synced = res?.bookingsUpdated ? ` ${res.bookingsUpdated} existing ticket(s) were updated too.` : "";
      onSaved(`"${form.teamA} vs ${form.teamB}" saved. It now shows as ${statusOf(form.date, form.time).label}.${synced}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save match");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={save}
        style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b px-6 py-4" style={{ borderColor: "var(--admin-border)" }}>
          <div>
            <h3 style={{ color: "var(--admin-text)" }} className="m-0 text-base font-black">
              Edit match
            </h3>
            <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 text-xs font-semibold">
              {item.teamA} vs {item.teamB}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-500/10">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          {/* Schedule: the main lever for upcoming vs completed */}
          <section
            style={{ background: "var(--admin-soft)", border: "1px solid var(--admin-border)" }}
            className="rounded-2xl p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p style={{ color: "var(--admin-text)" }} className="m-0 flex items-center gap-2 text-sm font-black">
                <CalendarClock size={16} className="text-indigo-500" /> Schedule
              </p>
              {preview && (
                <span className={`rounded-full border px-3 py-1 text-[11px] font-black ${preview.tone}`}>
                  Will show as {preview.label}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Match date">
                <input type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} />
              </Field>
              <Field label="Kick-off time">
                <input type="time" required value={form.time} onChange={(e) => set({ time: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} />
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span style={{ color: "var(--admin-text-secondary)" }} className="text-[11px] font-bold">
                Quick set:
              </span>
              {[
                { label: "Tomorrow", days: 1 },
                { label: "In 1 week", days: 7 },
                { label: "In 1 month", days: 30 },
                { label: "In 3 months", days: 90 },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => set({ date: addDays(chip.days) })}
                  className="cursor-pointer rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-bold text-indigo-500 transition hover:bg-indigo-500/20"
                >
                  {chip.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => set({ date: addDays(-1) })}
                className="cursor-pointer rounded-full border border-slate-500/30 bg-slate-500/10 px-3 py-1 text-[11px] font-bold text-slate-400 transition hover:bg-slate-500/20"
              >
                Yesterday (mark completed)
              </button>
            </div>
            {dateChanged && (
              <p className="m-0 mt-3 text-[11px] font-semibold text-indigo-500">
                The date or time changed. Tickets already sold for this match will be updated to the new schedule.
              </p>
            )}
          </section>

          <section className="space-y-3">
            <p style={{ color: "var(--admin-text)" }} className="m-0 text-sm font-black">Match details</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Team A"><input required value={form.teamA} onChange={(e) => set({ teamA: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="Team B"><input required value={form.teamB} onChange={(e) => set({ teamB: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="League"><input required value={form.league} onChange={(e) => set({ league: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="Match number"><input value={form.matchNo} onChange={(e) => set({ matchNo: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="Venue"><input required value={form.venue} onChange={(e) => set({ venue: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="City"><input required value={form.city} onChange={(e) => set({ city: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
            </div>
            <Field label="Description">
              <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} style={INPUT_STYLE} className={`${INPUT_CLASS} resize-none`} />
            </Field>
            <Field label="Banner image (link or /assets path)">
              <input value={form.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} />
            </Field>
          </section>

          <section className="space-y-3">
            <p style={{ color: "var(--admin-text)" }} className="m-0 text-sm font-black">Ticket prices (₹ per seat)</p>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Standard"><input type="number" min={0} required value={form.standard} onChange={(e) => set({ standard: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="Premium"><input type="number" min={0} required value={form.premium} onChange={(e) => set({ premium: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
              <Field label="VIP"><input type="number" min={0} required value={form.vip} onChange={(e) => set({ vip: e.target.value })} style={INPUT_STYLE} className={INPUT_CLASS} /></Field>
            </div>
            <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 text-[11px] font-semibold">
              New prices apply to future bookings only. Tickets already sold keep what was paid.
            </p>
          </section>

          {error && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs font-black text-rose-500">{error}</div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t px-6 py-4" style={{ borderColor: "var(--admin-border)" }}>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-slate-400 hover:bg-slate-500/10">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-black text-white shadow-md transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SportMatchManager({
  sports,
  loading,
  onReload,
  onDelete,
  onNotice,
}: {
  sports: SportEvent[];
  loading: boolean;
  onReload: () => void;
  onDelete: (id: string, name: string) => void;
  onNotice: (message: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("UPCOMING");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<SportEvent | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const setHidden = async (item: SportEvent, hidden: boolean) => {
    setTogglingId(item._id);
    try {
      await apiFetch(`/sports/${item._id}`, { method: "PUT", body: JSON.stringify({ hidden }) });
      onNotice(
        hidden
          ? `"${item.teamA} vs ${item.teamB}" is hidden. Customers can't see or book it. Tickets already sold are unaffected.`
          : `"${item.teamA} vs ${item.teamB}" is visible to customers again.`,
      );
      onReload();
    } catch {
      // apiFetch has already shown the error.
    } finally {
      setTogglingId(null);
    }
  };

  const counts = useMemo(() => {
    const upcoming = sports.filter((s) => !hasMatchStarted(s.date, s.time)).length;
    return {
      UPCOMING: upcoming,
      COMPLETED: sports.length - upcoming,
      HIDDEN: sports.filter((s) => s.hidden).length,
      ALL: sports.length,
    };
  }, [sports]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const key = (s: SportEvent) => `${s.date} ${s.time ?? ""}`;
    return sports
      .filter((s) => {
        const done = hasMatchStarted(s.date, s.time);
        if (filter === "UPCOMING" && done) return false;
        if (filter === "COMPLETED" && !done) return false;
        if (filter === "HIDDEN" && !s.hidden) return false;
        if (!q) return true;
        return [s.teamA, s.teamB, s.league, s.venue, s.city, s.matchNo].some((v) => (v || "").toLowerCase().includes(q));
      })
      .sort((a, b) => (filter === "COMPLETED" ? key(b).localeCompare(key(a)) : key(a).localeCompare(key(b))));
  }, [sports, filter, query]);

  const tabs: { key: Filter; label: string }[] = [
    { key: "UPCOMING", label: "Upcoming" },
    { key: "COMPLETED", label: "Completed" },
    { key: "HIDDEN", label: "Hidden" },
    { key: "ALL", label: "All" },
  ];

  return (
    <div className="space-y-5">
      <SportsVisibilityCard />

      {/* Toolbar */}
      <div
        style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 18 }}
        className="flex flex-wrap items-center justify-between gap-3 p-3"
      >
        <div style={{ background: "var(--admin-soft)", border: "1px solid var(--admin-border)" }} className="flex items-center gap-1 rounded-xl p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                filter === tab.key ? "bg-indigo-600 text-white shadow" : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              {tab.label}
              <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${filter === tab.key ? "bg-white/20" : "bg-slate-500/15"}`}>
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-1 items-center justify-end gap-2">
          <div
            style={{ background: "var(--admin-soft)", border: "1px solid var(--admin-border)" }}
            className="flex min-w-[200px] max-w-xs flex-1 items-center gap-2 rounded-xl px-3 py-2"
          >
            <Search size={14} className="text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search team, venue, city…"
              style={{ color: "var(--admin-text)" }}
              className="w-full bg-transparent text-xs font-semibold outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onReload}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-indigo-500 transition hover:bg-indigo-500/10 dark:border-slate-800 dark:text-indigo-400"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
            Refresh
          </button>
        </div>
      </div>

      {loading && sports.length === 0 ? (
        <div style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 20 }} className="p-12 text-center">
          <Loader2 className="mx-auto animate-spin text-indigo-500" size={30} />
        </div>
      ) : visible.length === 0 ? (
        <div style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 20 }} className="space-y-2 p-12 text-center">
          <Trophy className="mx-auto text-indigo-500" size={30} />
          <h3 style={{ color: "var(--admin-text)" }} className="m-0 text-base font-black">
            {query ? "No matches found" : filter === "UPCOMING" ? "No upcoming matches" : filter === "HIDDEN" ? "No hidden matches" : "Nothing here yet"}
          </h3>
          <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 text-xs font-semibold">
            {filter === "UPCOMING"
              ? "Edit a completed match and give it a future date to put it back on sale."
              : filter === "HIDDEN"
                ? "Use the eye button on a match to keep it off the customer list."
                : "Try another filter, or add a new match."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const status = statusOf(item.date, item.time);
            const done = hasMatchStarted(item.date, item.time);
            const title = `${item.teamA} vs ${item.teamB}`;
            return (
              <div
                key={item._id}
                style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 20 }}
                className={`flex flex-col justify-between gap-4 p-5 shadow-lg transition hover:border-indigo-500/40 ${done || item.hidden ? "opacity-90" : ""}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-indigo-500">
                      {item.league}
                      {item.matchNo ? ` · ${item.matchNo}` : ""}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {item.hidden && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-500/30 bg-slate-500/15 px-2.5 py-0.5 text-[10px] font-black text-slate-400">
                          <EyeOff size={11} /> Hidden
                        </span>
                      )}
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${status.tone}`}>{status.label}</span>
                    </span>
                  </div>

                  <h3 style={{ color: "var(--admin-text)" }} className="m-0 text-base font-black leading-tight">
                    {item.teamA} <span className="text-xs text-indigo-500">VS</span> {item.teamB}
                  </h3>

                  <div className="space-y-1.5 text-xs font-medium text-slate-400">
                    <p className="m-0 flex items-center gap-1.5">
                      <CalendarClock size={14} className="text-indigo-500" />
                      <span>{prettyDate(item.date)}</span>
                      {item.time && (
                        <>
                          <Clock size={13} className="ml-1 text-slate-400" />
                          <span>{item.time}</span>
                        </>
                      )}
                    </p>
                    <p className="m-0 flex items-center gap-1.5">
                      <MapPin size={14} className="text-indigo-400" />
                      <span className="truncate">{item.venue}, {item.city}</span>
                    </p>
                  </div>

                  {item.prices && (
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] font-mono dark:border-slate-800">
                      <span style={{ color: "var(--admin-text-secondary)" }}>Ticket rates</span>
                      <span className="font-bold text-indigo-500 dark:text-indigo-400">
                        ₹{item.prices.standard ?? 0} – ₹{item.prices.vip ?? 0}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition active:scale-95 ${
                      done ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-indigo-600 text-white hover:bg-indigo-500"
                    }`}
                  >
                    {done ? <CalendarPlus size={15} /> : <Pencil size={15} />}
                    {done ? "Reschedule" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHidden(item, !item.hidden)}
                    disabled={togglingId === item._id}
                    aria-label={item.hidden ? `Show ${title} to customers` : `Hide ${title} from customers`}
                    title={item.hidden ? "Show to customers" : "Hide from customers"}
                    className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border transition disabled:opacity-60 ${
                      item.hidden
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-600 hover:text-white"
                        : "border-slate-500/30 bg-slate-500/10 text-slate-400 hover:bg-slate-600 hover:text-white"
                    }`}
                  >
                    {togglingId === item._id ? <Loader2 size={15} className="animate-spin" /> : item.hidden ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item._id, title)}
                    aria-label={`Delete ${title}`}
                    title="Delete match"
                    className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 transition hover:bg-rose-600 hover:text-white"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <EditorModal
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            onNotice(message);
            onReload();
          }}
        />
      )}
    </div>
  );
}
