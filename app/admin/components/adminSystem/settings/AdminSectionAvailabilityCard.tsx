"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clapperboard, Gamepad2, Loader2, Trophy, TrainFront, type LucideIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  DEFAULT_DISABLED_MESSAGE,
  SECTION_KEYS,
  SECTION_LABELS,
  type SectionKey,
  type SectionSetting,
} from "@/store/sectionStore";

const ICONS: Record<SectionKey, LucideIcon> = {
  movies: Clapperboard,
  sports: Trophy,
  trains: TrainFront,
  gaming: Gamepad2,
  events: CalendarDays,
};

const DESCRIPTIONS: Record<SectionKey, string> = {
  movies: "Seat selection, review and checkout for movie shows.",
  sports: "Stadium stand booking for live matches.",
  trains: "Passenger details, review and train ticket checkout.",
  gaming: "Esports and tournament pass checkout.",
  events: "Concert, comedy and festival ticket checkout.",
};

export default function AdminSectionAvailabilityCard() {
  const [sections, setSections] = useState<SectionSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<SectionKey | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<SectionKey, string>>>({});

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/admin/sections");
      const list: SectionSetting[] = Array.isArray(data?.sections) ? data.sections : [];
      setSections(list);
      setDrafts(
        list.reduce((acc, section) => {
          acc[section.key] = section.message ?? "";
          return acc;
        }, {} as Partial<Record<SectionKey, string>>)
      );
    } catch {
      toast.error("Could not load section settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (key: SectionKey, patch: { bookingEnabled?: boolean; message?: string }) => {
    setSavingKey(key);
    try {
      const data = await apiFetch(`/admin/sections/${key}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });

      const updated: SectionSetting | undefined = data?.section;
      if (updated) {
        setSections((prev) => prev.map((s) => (s.key === key ? updated : s)));
      }

      if (typeof patch.bookingEnabled === "boolean") {
        toast.success(
          `${SECTION_LABELS[key]} booking ${patch.bookingEnabled ? "enabled" : "disabled"}.`
        );
      } else {
        toast.success(`${SECTION_LABELS[key]} message saved.`);
      }
    } catch {
      toast.error(`Could not update ${SECTION_LABELS[key]}.`);
      void load();
    } finally {
      setSavingKey(null);
    }
  };

  const ordered = SECTION_KEYS.map(
    (key) =>
      sections.find((s) => s.key === key) ?? {
        key,
        label: SECTION_LABELS[key],
        bookingEnabled: true,
        message: "",
      }
  );

  const disabledCount = ordered.filter((s) => !s.bookingEnabled).length;

  return (
    <div
      style={{
        background: "var(--admin-surface)",
        border: "1px solid var(--admin-border)",
        borderRadius: 20,
      }}
      className="space-y-5 p-6 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 style={{ color: "var(--admin-text)" }} className="m-0 text-base font-black">
            Section Availability
          </h3>
          <p style={{ color: "var(--admin-text-secondary)" }} className="mt-1 text-xs font-medium">
            Turn booking on or off for each section. Disabled sections stay browsable, but seat
            selection and checkout are blocked for everyone.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ${
            disabledCount > 0
              ? "bg-amber-500/15 text-amber-500 dark:text-amber-400"
              : "bg-emerald-500/15 text-emerald-500"
          }`}
        >
          {disabledCount > 0 ? `${disabledCount} disabled` : "All live"}
        </span>
      </div>

      {loading ? (
        <div
          style={{ color: "var(--admin-text-secondary)" }}
          className="flex items-center gap-2 py-8 text-xs font-semibold"
        >
          <Loader2 size={15} className="animate-spin" />
          Loading sections…
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {ordered.map((section) => {
            const key = section.key;
            const Icon = ICONS[key];
            const busy = savingKey === key;
            const draft = drafts[key] ?? "";
            const messageChanged = (section.message ?? "") !== draft;

            return (
              <div
                key={key}
                style={{ border: "1px solid var(--admin-border)", borderRadius: 16 }}
                className="p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        section.bookingEnabled
                          ? "bg-indigo-500/12 text-indigo-500 dark:text-indigo-400"
                          : "bg-amber-500/15 text-amber-500 dark:text-amber-400"
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <p style={{ color: "var(--admin-text)" }} className="m-0 text-sm font-extrabold">
                        {SECTION_LABELS[key]}
                      </p>
                      <p
                        style={{ color: "var(--admin-text-secondary)" }}
                        className="mt-0.5 text-[11.5px] font-medium"
                      >
                        {DESCRIPTIONS[key]}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`hidden whitespace-nowrap text-[11px] font-black uppercase tracking-wider sm:inline ${
                        section.bookingEnabled ? "text-emerald-500" : "text-amber-500 dark:text-amber-400"
                      }`}
                    >
                      {section.bookingEnabled ? "Booking on" : "Booking off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={section.bookingEnabled}
                      aria-label={`${section.bookingEnabled ? "Disable" : "Enable"} ${SECTION_LABELS[key]} booking`}
                      disabled={busy}
                      onClick={() => save(key, { bookingEnabled: !section.bookingEnabled })}
                      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition disabled:opacity-60 ${
                        section.bookingEnabled ? "bg-emerald-500" : "bg-slate-400/60"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                          section.bookingEnabled ? "left-[22px]" : "left-0.5"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {!section.bookingEnabled && (
                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={draft}
                      maxLength={300}
                      placeholder={DEFAULT_DISABLED_MESSAGE}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                      style={{
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                        color: "var(--admin-text)",
                      }}
                      className="min-w-0 flex-1 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={busy || !messageChanged}
                      onClick={() => save(key, { message: draft })}
                      className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy ? "Saving…" : "Save message"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
