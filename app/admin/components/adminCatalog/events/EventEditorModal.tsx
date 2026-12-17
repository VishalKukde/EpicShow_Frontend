"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import UnderlineTabs from "../../shared/UnderlineTabs";
import { apiFetch } from "@/lib/api";
import { EVENT_CATEGORY_LABELS, EVENT_FALLBACK_IMAGE } from "@/app/events/data";
import type { Event, EventFaq } from "@/types/Event";

export type AdminEvent = Event & { sold: number; revenue: number; bookingCount: number };

type TierDraft = {
  key: string;
  name: string;
  description: string;
  price: string;
  totalSeats: string;
  sold: number;
};

type Draft = {
  title: string;
  description: string;
  category: string;
  status: "draft" | "approved";
  organizerName: string;
  language: string;
  ageLimit: string;
  startDateTime: string;
  endDateTime: string;
  venue: string;
  city: string;
  address: string;
  bannerImage: string;
  galleryImages: string;
  lineup: string;
  highlights: string;
  rules: string;
  faqs: EventFaq[];
  isFeatured: boolean;
  bookingOpen: boolean;
  tiers: TierDraft[];
};

const TABS = [
  { key: "basics", label: "Basics" },
  { key: "venue", label: "Date & venue" },
  { key: "tickets", label: "Tickets" },
  { key: "content", label: "Page content" },
  { key: "media", label: "Images" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const EMPTY_TIER: TierDraft = { key: "", name: "", description: "", price: "", totalSeats: "", sold: 0 };

/** ISO time as the value a datetime-local input expects, in the browser's zone. */
const toLocalInput = (iso?: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const toDraft = (event: AdminEvent | null, duplicate: boolean): Draft => ({
  title: event ? (duplicate ? `${event.title} (copy)` : event.title) : "",
  description: event?.description ?? "",
  category: event?.category ?? "concert",
  status: !event || duplicate || event.status !== "approved" ? "draft" : "approved",
  organizerName: event?.organizerName ?? "",
  language: event?.language ?? "",
  ageLimit: event?.ageLimit ?? "",
  startDateTime: duplicate ? "" : toLocalInput(event?.startDateTime),
  endDateTime: duplicate ? "" : toLocalInput(event?.endDateTime),
  venue: event?.venue ?? "",
  city: event?.city ?? "",
  address: event?.address ?? "",
  bannerImage: event?.bannerImage ?? "",
  galleryImages: (event?.galleryImages ?? []).join("\n"),
  lineup: (event?.lineup ?? []).join("\n"),
  highlights: (event?.highlights ?? []).join("\n"),
  rules: (event?.rules ?? []).join("\n"),
  faqs: event?.faqs ?? [],
  isFeatured: event?.isFeatured ?? false,
  bookingOpen: event?.bookingOpen !== false,
  tiers: event
    ? event.ticketTypes.map((tier) => ({
        key: duplicate ? "" : tier.key,
        name: tier.name,
        description: tier.description ?? "",
        price: String(tier.price),
        totalSeats: String(tier.totalSeats),
        sold: duplicate ? 0 : tier.totalSeats - tier.availableSeats,
      }))
    : [{ ...EMPTY_TIER, name: "General" }],
});

const inputStyle: CSSProperties = {
  width: "100%",
  background: "var(--admin-soft)",
  border: "1px solid var(--admin-border)",
  borderRadius: 12,
  padding: "10px 12px",
  color: "var(--admin-text)",
  fontSize: 13,
  outline: "none",
};

function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-bold" style={{ color: "var(--admin-text-secondary)" }}>
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-[11px]" style={{ color: "var(--admin-text-muted)" }}>
          {hint}
        </span>
      )}
    </label>
  );
}

export default function EventEditorModal({
  event,
  duplicate = false,
  onClose,
  onSaved,
}: {
  /** null creates a new event. */
  event: AdminEvent | null;
  duplicate?: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const editing = Boolean(event) && !duplicate;
  const [draft, setDraft] = useState<Draft>(() => toDraft(event, duplicate));
  const [tab, setTab] = useState<TabKey>("basics");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const setTier = (index: number, patch: Partial<TierDraft>) =>
    set("tiers", draft.tiers.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)));

  const setFaq = (index: number, patch: Partial<EventFaq>) =>
    set("faqs", draft.faqs.map((faq, i) => (i === index ? { ...faq, ...patch } : faq)));

  const text = (key: keyof Draft & string, props: { placeholder?: string; type?: string; maxLength?: number } = {}) => (
    <input
      {...props}
      style={inputStyle}
      value={draft[key] as string}
      onChange={(e) => set(key, e.target.value as never)}
    />
  );

  const area = (key: keyof Draft & string, rows: number, placeholder?: string) => (
    <textarea
      rows={rows}
      placeholder={placeholder}
      style={{ ...inputStyle, resize: "vertical" }}
      value={draft[key] as string}
      onChange={(e) => set(key, e.target.value as never)}
    />
  );

  // Catches the common gaps before the request, and opens the tab that has them.
  const findProblem = (): [TabKey, string] | null => {
    if (!draft.title.trim()) return ["basics", "Title is required"];
    if (!draft.description.trim()) return ["basics", "Description is required"];
    if (!draft.startDateTime || !draft.endDateTime) return ["venue", "Start and end date are required"];
    if (!draft.venue.trim() || !draft.city.trim() || !draft.address.trim()) {
      return ["venue", "Venue, city and address are required"];
    }
    if (!draft.tiers.length) return ["tickets", "Add at least one ticket type"];
    if (draft.tiers.some((tier) => !tier.name.trim() || !tier.price || !tier.totalSeats)) {
      return ["tickets", "Every ticket type needs a name, price and quantity"];
    }
    return null;
  };

  const handleSave = async () => {
    setError(null);
    const problem = findProblem();
    if (problem) {
      setTab(problem[0]);
      setError(problem[1]);
      return;
    }

    setSaving(true);
    try {
      const { tiers, galleryImages, lineup, highlights, rules, startDateTime, endDateTime, ...rest } = draft;
      const saved = (await apiFetch(editing ? `/admin/events/${event!._id}` : "/admin/events", {
        method: editing ? "PUT" : "POST",
        notifyOnError: false,
        body: JSON.stringify({
          ...rest,
          startDateTime: new Date(startDateTime).toISOString(),
          endDateTime: new Date(endDateTime).toISOString(),
          galleryImages: toLines(galleryImages),
          lineup: toLines(lineup),
          highlights: toLines(highlights),
          rules: toLines(rules),
          ticketTypes: tiers.map((tier) => ({
            key: tier.key,
            name: tier.name,
            description: tier.description,
            price: Number(tier.price),
            totalSeats: Number(tier.totalSeats),
          })),
        }),
      })) as { movedBookings?: number };

      const moved = saved.movedBookings
        ? ` ${saved.movedBookings} booking(s) were moved to the new date or venue.`
        : "";
      onSaved(`${draft.title} ${editing ? "saved" : "created"}.${moved}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the event");
      setSaving(false);
    }
  };

  const toggle = (key: "isFeatured" | "bookingOpen", label: string, hint: string) => (
    <label
      className="flex cursor-pointer items-start gap-3 rounded-xl p-3"
      style={{ border: "1px solid var(--admin-border)" }}
    >
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 accent-indigo-600"
        checked={draft[key]}
        onChange={(e) => set(key, e.target.checked)}
      />
      <span>
        <span className="block text-xs font-bold" style={{ color: "var(--admin-text)" }}>
          {label}
        </span>
        <span className="block text-[11px]" style={{ color: "var(--admin-text-muted)" }}>
          {hint}
        </span>
      </span>
    </label>
  );

  return createPortal(
    <div className="admin-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit event" : "Create event"}
        className="admin-modal flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden"
        style={{ color: "var(--admin-text, var(--text-primary))" }}
      >
        <div className="admin-modal-head flex items-start justify-between gap-3 px-6 py-4">
          <div>
            <h3 className="m-0 text-base font-black">{editing ? "Edit event" : "New event"}</h3>
            <p className="m-0 mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              {editing ? event!.title : "Draft events stay hidden until you publish them."}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="cursor-pointer rounded-lg p-2">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pt-3">
          <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
        </div>

        <div key={tab} className="admin-tab-in min-h-[300px] flex-1 overflow-y-auto px-6 py-5">
          {tab === "basics" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Event title" wide>
                {text("title", { maxLength: 120, placeholder: "Sunburn Arena Night" })}
              </Field>
              <Field label="Category">
                <select style={inputStyle} value={draft.category} onChange={(e) => set("category", e.target.value)}>
                  {Object.entries(EVENT_CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Visibility">
                <select style={inputStyle} value={draft.status} onChange={(e) => set("status", e.target.value as Draft["status"])}>
                  <option value="draft">Draft (hidden from users)</option>
                  <option value="approved">Published</option>
                </select>
              </Field>
              <Field label="Description" wide>
                {area("description", 5, "What is the event about?")}
              </Field>
              <Field label="Organizer">{text("organizerName")}</Field>
              <Field label="Language">{text("language", { placeholder: "Hindi, English" })}</Field>
              <Field label="Age limit">{text("ageLimit", { placeholder: "All ages / 18+" })}</Field>
              <div className="space-y-2 sm:col-span-2">
                {toggle("isFeatured", "Featured", "Listed first and tagged on the events page.")}
                {toggle("bookingOpen", "Booking open", "Turn off to stop sales while keeping the event visible.")}
              </div>
            </div>
          )}

          {tab === "venue" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Starts" hint="Booking closes at this time.">
                {text("startDateTime", { type: "datetime-local" })}
              </Field>
              <Field label="Ends">{text("endDateTime", { type: "datetime-local" })}</Field>
              <Field label="Venue">{text("venue", { placeholder: "Jio World Convention Centre" })}</Field>
              <Field label="City">{text("city", { placeholder: "Mumbai" })}</Field>
              <Field label="Full address" wide>
                {area("address", 2)}
              </Field>
              {editing && (event!.bookingCount ?? 0) > 0 && (
                <p className="text-xs font-semibold text-amber-500 sm:col-span-2">
                  {event!.bookingCount} paid booking(s) exist. Changing the date or venue updates those tickets too.
                </p>
              )}
            </div>
          )}

          {tab === "tickets" && (
            <div className="space-y-3">
              {draft.tiers.map((tier, index) => (
                <div key={index} className="admin-modal-section rounded-2xl p-4" style={{ border: "1px solid var(--admin-border)" }}>
                  <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
                    <Field label="Ticket name">
                      <input style={inputStyle} value={tier.name} maxLength={40} placeholder="VIP" onChange={(e) => setTier(index, { name: e.target.value })} />
                    </Field>
                    <Field label="Price (₹)">
                      <input style={inputStyle} type="number" min={1} value={tier.price} onChange={(e) => setTier(index, { price: e.target.value })} />
                    </Field>
                    <Field label="Quantity">
                      <input style={inputStyle} type="number" min={Math.max(tier.sold, 1)} value={tier.totalSeats} onChange={(e) => setTier(index, { totalSeats: e.target.value })} />
                    </Field>
                    <button
                      type="button"
                      aria-label={`Remove ${tier.name || "ticket type"}`}
                      title={tier.sold ? "Tickets were sold, so this type cannot be removed" : "Remove"}
                      disabled={tier.sold > 0 || draft.tiers.length === 1}
                      onClick={() => set("tiers", draft.tiers.filter((_, i) => i !== index))}
                      className="mt-6 h-10 w-10 cursor-pointer rounded-xl text-rose-500 disabled:cursor-not-allowed disabled:opacity-30"
                      style={{ border: "1px solid var(--admin-border)" }}
                    >
                      <Trash2 size={15} className="mx-auto" />
                    </button>
                  </div>
                  <div className="mt-3">
                    <Field label="What it includes (optional)" hint={tier.sold ? `${tier.sold} sold` : undefined}>
                      <input style={inputStyle} value={tier.description} maxLength={200} placeholder="Front zone, fast entry" onChange={(e) => setTier(index, { description: e.target.value })} />
                    </Field>
                  </div>
                </div>
              ))}
              <button
                type="button"
                disabled={draft.tiers.length >= 10}
                onClick={() => set("tiers", [...draft.tiers, { ...EMPTY_TIER }])}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-indigo-500 disabled:opacity-40"
                style={{ border: "1px dashed var(--admin-border)" }}
              >
                <Plus size={14} /> Add ticket type
              </button>
            </div>
          )}

          {tab === "content" && (
            <div className="grid gap-4">
              <Field label="Line-up / speakers" hint="One per line.">
                {area("lineup", 3)}
              </Field>
              <Field label="Highlights" hint="One per line.">
                {area("highlights", 3)}
              </Field>
              <Field label="Rules" hint="One per line.">
                {area("rules", 3)}
              </Field>
              <div className="space-y-2">
                <span className="block text-xs font-bold" style={{ color: "var(--admin-text-secondary)" }}>
                  Questions and answers
                </span>
                {draft.faqs.map((faq, index) => (
                  <div key={index} className="flex gap-2">
                    <div className="flex-1 space-y-2">
                      <input style={inputStyle} placeholder="Question" value={faq.question} onChange={(e) => setFaq(index, { question: e.target.value })} />
                      <input style={inputStyle} placeholder="Answer" value={faq.answer} onChange={(e) => setFaq(index, { answer: e.target.value })} />
                    </div>
                    <button type="button" aria-label="Remove question" className="cursor-pointer px-2 text-rose-500" onClick={() => set("faqs", draft.faqs.filter((_, i) => i !== index))}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => set("faqs", [...draft.faqs, { question: "", answer: "" }])}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-indigo-500"
                  style={{ border: "1px dashed var(--admin-border)" }}
                >
                  <Plus size={14} /> Add question
                </button>
              </div>
            </div>
          )}

          {tab === "media" && (
            <div className="grid gap-4">
              <Field label="Banner image" hint="An https:// link, or a path such as /assets/category/Concert.png. Portrait images suit the list cards.">
                {text("bannerImage", { placeholder: EVENT_FALLBACK_IMAGE })}
              </Field>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={draft.bannerImage}
                src={draft.bannerImage || EVENT_FALLBACK_IMAGE}
                alt="Banner preview"
                className="h-44 w-full rounded-2xl object-cover"
                style={{ border: "1px solid var(--admin-border)" }}
                onError={(e) => (e.currentTarget.style.opacity = "0.15")}
              />
              <Field label="Gallery images" hint="One link or path per line, up to 12.">
                {area("galleryImages", 4)}
              </Field>
            </div>
          )}
        </div>

        <div className="admin-modal-foot flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <p role="alert" className="m-0 text-xs font-bold text-rose-500">
            {error}
          </p>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold"
              style={{ border: "1px solid var(--border)" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {editing ? "Save changes" : "Create event"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
