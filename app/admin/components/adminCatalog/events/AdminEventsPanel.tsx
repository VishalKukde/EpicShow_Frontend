"use client";

import SectionAvailabilityControl from "../../shared/SectionAvailabilityControl";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Copy, Edit3, ExternalLink, Eye, EyeOff, Loader2, PlusCircle, Search, Trash2 } from "lucide-react";
import AdminDeleteConfirmModal from "../../shared/AdminDeleteConfirmModal";
import SlideGroup from "../../shared/SlideGroup";
import StatStrip from "../../shared/StatStrip";
import { formatCurrency } from "../../adminDashboard/formatters";
import { apiFetch } from "@/lib/api";
import { EVENT_CATEGORY_LABELS, eventImage, formatEventDate, formatEventTime, isPastEvent } from "@/app/events/data";
import EventEditorModal, { type AdminEvent } from "./EventEditorModal";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Drafts" },
  { key: "past", label: "Past" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

const matchesFilter = (event: AdminEvent, filter: FilterKey) => {
  if (filter === "all") return true;
  if (filter === "past") return isPastEvent(event);
  if (filter === "published") return event.status === "approved" && !isPastEvent(event);
  return event.status !== "approved";
};

const stateOf = (event: AdminEvent) => {
  if (event.status !== "approved") return { label: "Draft", color: "#94a3b8" };
  if (isPastEvent(event)) return { label: "Over", color: "#f59e0b" };
  if (event.bookingOpen === false) return { label: "Sales off", color: "#f59e0b" };
  if (event.availableSeats === 0) return { label: "Sold out", color: "#f43f5e" };
  return { label: "On sale", color: "#10b981" };
};

export default function AdminEventsPanel() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<{ event: AdminEvent | null; duplicate?: boolean } | null>(null);
  const [deleting, setDeleting] = useState<AdminEvent | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch("/admin/events", { notifyOnError: false });
      setEvents(Array.isArray(data?.events) ? data.events : []);
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "Failed to load events" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return events.filter(
      (event) =>
        matchesFilter(event, filter) &&
        (!term || [event.title, event.city, event.venue, event.category].some((v) => v?.toLowerCase().includes(term)))
    );
  }, [events, filter, search]);

  const togglePublish = async (event: AdminEvent) => {
    setBusyId(event._id);
    setNotice(null);
    const publish = event.status !== "approved";
    try {
      await apiFetch(`/admin/events/${event._id}`, {
        method: "PUT",
        notifyOnError: false,
        body: JSON.stringify({ ...event, status: publish ? "approved" : "draft" }),
      });
      setNotice({ ok: true, text: `${event.title} ${publish ? "published" : "moved to drafts"}.` });
      await load();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "Could not update the event" });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting._id);
    setNotice(null);
    try {
      await apiFetch(`/admin/events/${deleting._id}`, { method: "DELETE", notifyOnError: false });
      setNotice({ ok: true, text: `${deleting.title} deleted.` });
      await load();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "Could not delete the event" });
    } finally {
      setBusyId(null);
      setDeleting(null);
    }
  };

  const upcoming = events.filter((event) => event.status === "approved" && !isPastEvent(event)).length;
  const surface = { background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 14 };
  const muted = { color: "var(--admin-text-secondary)" };
  const iconButton = "grid h-8 w-8 cursor-pointer place-items-center rounded-lg disabled:cursor-not-allowed disabled:opacity-40";
  const iconStyle = { border: "1px solid var(--admin-border)", color: "var(--admin-text-secondary)" };

  return (
    <div className="space-y-3 pb-12">
      <div style={surface} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white">
            <CalendarDays size={17} />
          </div>
          <div className="min-w-0">
            <h2 style={{ color: "var(--admin-text)" }} className="m-0 text-[15px] font-black">
              Events
            </h2>
            <p style={muted} className="m-0 mt-0.5 text-xs font-semibold">
              Create events, set ticket types and prices, and publish them to the site.
            </p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-2">
          <SectionAvailabilityControl section="events" />
          <Link
            href="/admin/bookings/events"
            className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11.5px] font-bold"
            style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
          >
            View bookings
          </Link>
          <button
            type="button"
            onClick={() => setEditor({ event: null })}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11.5px] font-extrabold text-white"
          >
            <PlusCircle size={15} /> New event
          </button>
        </div>
      </div>

      <StatStrip
        items={[
          { label: "Events", value: loading ? "–" : String(events.length) },
          { label: "On the site", value: loading ? "–" : String(upcoming), color: "#38BDF8" },
          { label: "Tickets sold", value: loading ? "–" : String(events.reduce((n, e) => n + e.sold, 0)), color: "#818CF8" },
          { label: "Revenue", value: loading ? "–" : formatCurrency(events.reduce((n, e) => n + e.revenue, 0)), color: "#10B981" },
        ]}
      />

      {notice && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs font-bold ${notice.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500" : "border-rose-500/30 bg-rose-500/10 text-rose-500"}`}
        >
          {notice.text}
        </div>
      )}

      <div style={surface} className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4" style={{ borderBottom: "1px solid var(--admin-border)" }}>
          <SlideGroup
            className="flex items-center gap-1 p-1"
            style={{ background: "var(--admin-soft)", border: "1px solid var(--admin-border)", borderRadius: 14 }}
          >
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                data-active={filter === item.key}
                onClick={() => setFilter(item.key)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold ${filter === item.key ? "bg-indigo-600 text-white" : ""}`}
                style={filter === item.key ? undefined : muted}
              >
                {item.label} ({events.filter((event) => matchesFilter(event, item.key)).length})
              </button>
            ))}
          </SlideGroup>
          <label className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ border: "1px solid var(--admin-border)" }}>
            <Search size={14} style={muted} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, city, venue"
              className="w-48 bg-transparent text-xs outline-none"
              style={{ color: "var(--admin-text)" }}
            />
          </label>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="mx-auto animate-spin text-indigo-500" size={28} />
          </div>
        ) : visible.length === 0 ? (
          <p className="m-0 p-12 text-center text-xs font-bold" style={muted}>
            {events.length ? "No events match this filter." : "No events yet. Create the first one."}
          </p>
        ) : (
          <div className="admin-tab-in overflow-x-auto" key={filter}>
            <table className="w-full min-w-[760px] text-left text-xs" style={{ color: "var(--admin-text)", borderCollapse: "collapse" }}>
              <thead>
                <tr style={muted}>
                  {["Event", "When", "Tickets sold", "Revenue", "Status", ""].map((heading) => (
                    <th key={heading} className="px-3 py-2 font-bold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((event) => {
                  const state = stateOf(event);
                  const published = event.status === "approved";
                  const busy = busyId === event._id;
                  return (
                    <tr key={event._id} style={{ borderTop: "1px solid var(--admin-border)" }}>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={eventImage(event)} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                          <div className="min-w-0">
                            <p className="m-0 max-w-[240px] truncate text-[13px] font-extrabold">{event.title}</p>
                            <p className="m-0 max-w-[240px] truncate" style={muted}>
                              {EVENT_CATEGORY_LABELS[event.category] ?? event.category} • {event.venueLabel}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {formatEventDate(event.startDateTime)}
                        <span className="block" style={muted}>
                          {formatEventTime(event.startDateTime)}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-extrabold">{event.sold}</span>
                        <span style={muted}> / {event.totalSeats}</span>
                        <span className="mt-1 block h-1.5 w-24 overflow-hidden rounded-full" style={{ background: "var(--admin-soft)" }}>
                          <span
                            className="block h-full rounded-full bg-indigo-500"
                            style={{ width: `${event.totalSeats ? Math.min((event.sold / event.totalSeats) * 100, 100) : 0}%` }}
                          />
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-extrabold">{formatCurrency(event.revenue)}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-bold">
                          <span className="h-2 w-2 rounded-full" style={{ background: state.color }} />
                          {state.label}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className={iconButton} style={iconStyle} title="Edit" aria-label={`Edit ${event.title}`} onClick={() => setEditor({ event })}>
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className={iconButton}
                            style={iconStyle}
                            title={published ? "Unpublish" : "Publish"}
                            aria-label={`${published ? "Unpublish" : "Publish"} ${event.title}`}
                            disabled={busy}
                            onClick={() => togglePublish(event)}
                          >
                            {busy ? <Loader2 size={14} className="animate-spin" /> : published ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button type="button" className={iconButton} style={iconStyle} title="Duplicate" aria-label={`Duplicate ${event.title}`} onClick={() => setEditor({ event, duplicate: true })}>
                            <Copy size={14} />
                          </button>
                          {published && (
                            <a href={`/events/${event._id}`} target="_blank" rel="noreferrer" className={iconButton} style={iconStyle} title="Open page" aria-label={`Open ${event.title}`}>
                              <ExternalLink size={14} />
                            </a>
                          )}
                          <button type="button" className={`${iconButton} !text-rose-500`} style={iconStyle} title="Delete" aria-label={`Delete ${event.title}`} disabled={busy} onClick={() => setDeleting(event)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editor && (
        <EventEditorModal
          event={editor.event}
          duplicate={editor.duplicate}
          onClose={() => setEditor(null)}
          onSaved={(text) => {
            setEditor(null);
            setNotice({ ok: true, text });
            load();
          }}
        />
      )}

      <AdminDeleteConfirmModal
        isOpen={Boolean(deleting)}
        itemType="Event"
        itemName={deleting?.title ?? ""}
        isDeleting={Boolean(deleting) && busyId === deleting?._id}
        description="This permanently removes the event. Events with sold tickets cannot be deleted; unpublish them instead."
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
