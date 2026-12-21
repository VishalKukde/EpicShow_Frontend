"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CalendarDays, Clock3, MapPin, Ticket } from "lucide-react";
import { apiFetch } from "@/lib/api";
import DirectionsButton from "@/components/DirectionsButton";
import { TicketSkeletonCard } from "@/components/ui/Skeleton";

type Pass = { title: string; venue: string; date: string; time: string; seats: string[]; name: string; from: string; qr: string | null; reason: string | null };

/** What a friend sees when they open a seat they were sent. No account needed. */
export default function SeatPassPage() {
  const { token } = useParams<{ token: string }>();
  const [pass, setPass] = useState<Pass | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<Pass>(`/tickets/pass/${encodeURIComponent(token)}`, { notifyOnError: false, publicRequest: true })
      .then((data) => active && setPass(data))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : "Could not open this pass"));
    return () => { active = false; };
  }, [token]);

  if (error) {
    return (
      <main className="app-state">
        <Ticket className="h-10 w-10 opacity-40" />
        <h1 className="app-state-title">Pass unavailable</h1>
        <p className="app-state-text">{error}</p>
      </main>
    );
  }
  if (!pass) return <TicketSkeletonCard />;

  return (
    <main className="mx-auto max-w-sm px-4 pb-10 pt-24">
      <div className="overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl">
        <div className="px-5 py-4 text-white" style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}>
          <p className="text-xs text-white/75">{pass.from ? `${pass.from} sent you a seat` : "Your seat"}</p>
          <h1 className="text-xl font-bold">{pass.title}</h1>
        </div>
        <div className="space-y-2 px-5 py-4 text-sm">
          <p className="flex items-center gap-2"><CalendarDays size={15} /> {pass.date}</p>
          <p className="flex items-center gap-2"><Clock3 size={15} /> {pass.time}</p>
          <p className="flex items-center gap-2"><MapPin size={15} /> {pass.venue}</p>
          {pass.seats.length > 0 && <p className="flex items-center gap-2 font-bold"><Ticket size={15} /> {pass.seats.join(", ")}</p>}
        </div>
        <div className="border-t border-dashed border-slate-300 px-5 py-5 text-center">
          {pass.qr ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- a data URL has nothing to optimise */}
              <img src={pass.qr} alt="Entry QR code" className="mx-auto h-56 w-56" />
              <p className="mt-2 text-xs text-slate-500">Show this code at the entrance.</p>
            </>
          ) : (
            <p className="text-sm font-semibold text-rose-600">{pass.reason || "This code can no longer be used"}</p>
          )}
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        <DirectionsButton venue={pass.venue} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white" />
      </div>
    </main>
  );
}
