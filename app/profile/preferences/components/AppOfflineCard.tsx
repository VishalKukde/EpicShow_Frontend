"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Ticket } from "lucide-react";
import { toast } from "@/lib/toast";
import { disablePush, enablePush, getPushState, sendTestPush, type PushState } from "@/lib/push";
import { countOfflineTickets, offlineTicketsEnabled, setOfflineTicketsEnabled, syncOfflineTickets, clearOfflineTickets } from "@/lib/offlineTickets";
import { ToggleRow } from "./ToggleRow";

export function AppOfflineCard({ dark }: { dark: boolean }) {
  const [push, setPush] = useState<PushState | "loading">("loading");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(true);
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    let active = true;
    getPushState().then((s) => active && setPush(s));
    countOfflineTickets().then((n) => active && setSaved(n));
    setOffline(offlineTicketsEnabled());
    return () => { active = false; };
  }, []);

  const togglePush = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (push === "on") {
        setPush(await disablePush());
        toast.success("Phone notifications turned off.");
      } else {
        const next = await enablePush();
        setPush(next);
        if (next === "on") toast.success("Phone notifications turned on.");
        else if (next === "denied") toast.error("Notifications are blocked in your browser settings.");
      }
    } catch (err) {
      // Say what actually went wrong (server not set up, signed out, the browser's push service refusing).
      const reason = err instanceof Error && err.message ? ` ${err.message}` : " Please try again.";
      toast.error(`Could not change notifications.${reason}`);
    } finally {
      setBusy(false);
    }
  }, [busy, push]);

  const toggleOffline = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (offline) {
        setOfflineTicketsEnabled(false);
        setOffline(false);
        await clearOfflineTickets();
        setSaved(0);
        toast.success("Saved tickets removed from this phone.");
      } else {
        setOfflineTicketsEnabled(true);
        setOffline(true);
        const n = await syncOfflineTickets();
        setSaved(n);
        toast.success(n ? `${n} ticket${n === 1 ? "" : "s"} saved for offline use.` : "No upcoming tickets to save yet.");
      }
    } catch {
      toast.error("Could not save your tickets right now.");
    } finally {
      setBusy(false);
    }
  }, [busy, offline]);

  const pushSubtitle =
    push === "unsupported"
      ? "Not available here. On iPhone, add EpicShow to your Home Screen first."
      : push === "denied"
        ? "Blocked in your browser settings. Allow notifications for this site to turn it on."
        : "Booking confirmations, refunds and show reminders, even when the app is closed.";

  return (
    <article className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}>
      <div>
        <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>App &amp; offline</h2>
        <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>Phone alerts and tickets that work without a signal.</p>
      </div>
      <div className={`mt-2 divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
        <ToggleRow
          dark={dark}
          title="Phone notifications"
          subtitle={pushSubtitle}
          checked={push === "on"}
          onToggle={() => (push === "unsupported" || push === "denied" || push === "loading" ? undefined : void togglePush())}
          icon={<BellRing className="h-4 w-4" />}
        />
        <ToggleRow
          dark={dark}
          title="Tickets offline"
          subtitle={offline ? `Your upcoming tickets are kept on this phone (${saved} saved). They are removed when you log out.` : "Turn on to open your ticket QR codes without a signal."}
          checked={offline}
          onToggle={() => void toggleOffline()}
          icon={<Ticket className="h-4 w-4" />}
        />
      </div>
      {push === "on" && (
        <button
          type="button"
          onClick={() => sendTestPush().then(() => toast.success("Test sent. It should arrive in a moment.")).catch(() => toast.error("Could not send a test."))}
          className={`mt-2 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${dark ? "border-white/10 text-zinc-300 hover:bg-white/5" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
        >
          Send a test notification
        </button>
      )}
    </article>
  );
}
