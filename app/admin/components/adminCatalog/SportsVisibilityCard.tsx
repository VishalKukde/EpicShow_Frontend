"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Eye, EyeOff, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useSectionStore, type SectionSetting } from "@/store/sectionStore";

type SportsSection = SectionSetting & { waitingForLaunch?: number };

/**
 * Hide Sports behind the "IPL 2027 coming soon" page, or make it live.
 * Going live emails and notifies everyone who tapped "Notify me".
 */
export default function SportsVisibilityCard() {
  const [section, setSection] = useState<SportsSection | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmHide, setConfirmHide] = useState(false);
  const applyToStore = useSectionStore((s) => s.setSection);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch("/admin/sections");
      const sports: SportsSection | undefined = data?.sections?.find((s: SectionSetting) => s.key === "sports");
      setSection(sports ?? null);
      setLoadFailed(!sports);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setLive = async (live: boolean) => {
    setSaving(true);
    try {
      const data = await apiFetch(`/admin/sections/sports`, {
        method: "PATCH",
        body: JSON.stringify({ live }),
      });
      const updated: SectionSetting | undefined = data?.section;
      if (updated) {
        setSection((prev) => ({ ...prev, ...updated }));
        applyToStore(updated);
      }
      setConfirmHide(false);
      const waiting = section?.waitingForLaunch ?? 0;
      toast.success(
        live
          ? waiting > 0
            ? `Sports is live. Notifying ${waiting} ${waiting === 1 ? "person" : "people"}.`
            : "Sports is live."
          : "Sports is hidden. Customers now see the coming soon page.",
      );
      if (live) void load();
    } catch {
      toast.error("Could not update Sports.");
    } finally {
      setSaving(false);
    }
  };

  if (!section) {
    return (
      <div
        style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 18 }}
        className="flex items-center gap-2 p-4 text-xs font-semibold"
      >
        {loadFailed ? (
          <>
            <span style={{ color: "var(--admin-text-secondary)" }}>Couldn&rsquo;t load the Sports visibility setting.</span>
            <button type="button" onClick={() => void load()} className="cursor-pointer font-bold text-indigo-500 underline">
              Try again
            </button>
          </>
        ) : (
          <Loader2 size={15} className="animate-spin text-indigo-500" />
        )}
      </div>
    );
  }

  const live = section.live !== false;
  const waiting = section.waitingForLaunch ?? 0;

  return (
    <div
      style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 18 }}
      className="flex flex-wrap items-center justify-between gap-4 p-4"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            live ? "bg-emerald-500/15 text-emerald-500" : "bg-indigo-500/15 text-indigo-500 dark:text-indigo-400"
          }`}
        >
          {live ? <Eye size={18} /> : <EyeOff size={18} />}
        </span>
        <div className="min-w-0">
          <p style={{ color: "var(--admin-text)" }} className="m-0 flex flex-wrap items-center gap-2 text-sm font-extrabold">
            Sports on the website
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                live ? "bg-emerald-500/15 text-emerald-500" : "bg-indigo-500/15 text-indigo-500 dark:text-indigo-400"
              }`}
            >
              {live ? "Live" : "Hidden"}
            </span>
          </p>
          <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 mt-1 text-xs font-medium">
            {live
              ? "Customers can see matches and book tickets. Hide it to show an “IPL 2027 coming soon” page instead."
              : "Customers see an “IPL 2027 coming soon” page with a Notify me button. Booking is blocked."}
          </p>
          {!live && (
            <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 mt-1.5 flex items-center gap-1.5 text-xs font-bold">
              <BellRing size={13} className="text-indigo-500" />
              {waiting} {waiting === 1 ? "person is" : "people are"} waiting. They are notified when you go live.
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {live && confirmHide ? (
          <>
            <span style={{ color: "var(--admin-text-secondary)" }} className="text-xs font-bold">
              Hide Sports from everyone?
            </span>
            <button
              type="button"
              onClick={() => setConfirmHide(false)}
              disabled={saving}
              className="cursor-pointer rounded-xl px-3 py-2 text-xs font-bold text-slate-400 hover:bg-slate-500/10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setLive(false)}
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-700 px-4 py-2 text-xs font-black text-white transition hover:bg-slate-600 disabled:opacity-60"
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              Yes, hide
            </button>
          </>
        ) : live ? (
          <button
            type="button"
            onClick={() => setConfirmHide(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-black transition hover:bg-slate-500/10"
            style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          >
            <EyeOff size={14} />
            Hide from users
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setLive(true)}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />}
            Make live
          </button>
        )}
      </div>
    </div>
  );
}
