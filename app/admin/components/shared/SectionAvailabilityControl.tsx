"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Eye, EyeOff, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { SECTION_LABELS, useSectionStore, type SectionKey, type SectionSetting } from "@/store/sectionStore";
import SectionConfirmModal from "./SectionConfirmModal";

/**
 * Header control for Movies, Gaming and Events: shows whether the section is visible on the website
 * and lets an admin hide it behind a "coming soon" page or make it live, after a confirmation.
 */
export default function SectionAvailabilityControl({ section }: { section: Exclude<SectionKey, "sports"> }) {
  const label = SECTION_LABELS[section];
  const [live, setLive] = useState<boolean | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const applyToStore = useSectionStore((s) => s.setSection);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch("/admin/sections");
      const found: (SectionSetting & { waitingForLaunch?: number }) | undefined = data?.sections?.find((s: SectionSetting) => s.key === section);
      setLive(found ? found.live !== false : null);
      setWaiting(found?.waitingForLaunch ?? 0);
      setFailed(!found);
    } catch {
      setFailed(true);
    }
  }, [section]);

  useEffect(() => {
    void load();
  }, [load]);

  const apply = async () => {
    if (live === null) return;
    const next = !live;
    setSaving(true);
    try {
      const data = await apiFetch(`/admin/sections/${section}`, { method: "PATCH", body: JSON.stringify({ live: next }) });
      if (data?.section) applyToStore(data.section);
      setLive(next);
      setConfirming(false);
      toast.success(
        next
          ? waiting > 0 ? `${label} is live. Notifying ${waiting} ${waiting === 1 ? "person" : "people"}.` : `${label} is live.`
          : `${label} is hidden. Customers now see the coming soon page.`,
      );
      if (next) void load();
    } catch {
      toast.error(`Could not update ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  if (live === null) {
    return (
      <div className="ml-auto flex items-center gap-2 text-xs font-semibold">
        {failed ? (
          <button type="button" onClick={() => void load()} className="cursor-pointer font-bold text-indigo-500 underline">
            Retry website status
          </button>
        ) : (
          <Loader2 size={15} className="animate-spin text-indigo-500" />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <span
          title={live ? `Customers can see ${label.toLowerCase()} and book tickets.` : `Customers see a ${label} coming soon page. Booking is blocked.`}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
            live ? "bg-emerald-500/15 text-emerald-500" : "bg-indigo-500/15 text-indigo-500 dark:text-indigo-400"
          }`}
        >
          {live ? <Eye size={12} /> : <EyeOff size={12} />}
          Website: {live ? "Live" : "Hidden"}
          {!live && waiting > 0 && (
            <span className="inline-flex items-center gap-1 normal-case tracking-normal">
              <BellRing size={11} /> {waiting}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={saving}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-black transition disabled:opacity-60 ${
            live ? "border hover:bg-slate-500/10" : "bg-indigo-600 text-white hover:bg-indigo-500"
          }`}
          style={live ? { borderColor: "var(--admin-border)", color: "var(--admin-text)" } : undefined}
        >
          {live ? <EyeOff size={13} /> : <Eye size={13} />}
          {live ? "Hide from users" : "Make live"}
        </button>
      </div>
      {confirming && (
        <SectionConfirmModal
          title={live ? `Hide ${label} from customers?` : `Make ${label} live?`}
          body={
            live
              ? `Customers will see a “${label} Soon” page with a Notify me button instead of ${label.toLowerCase()}, and booking will be blocked. Tickets already booked are not affected.`
              : waiting > 0
                ? `${label} will appear on the website again and booking opens straight away. ${waiting} ${waiting === 1 ? "person" : "people"} waiting will be notified.`
                : `${label} will appear on the website again and booking opens straight away.`
          }
          confirmLabel={live ? "Yes, hide" : "Yes, make live"}
          tone={live ? "warning" : "primary"}
          busy={saving}
          onConfirm={apply}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
