"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Ticket, TriangleAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Preview = {
  title: string;
  category: string;
  date: string;
  time: string;
  seats: string;
  amount: number;
  status: string;
  cancellable: boolean;
  reason: string;
};

type Step = "idle" | "confirm" | "busy" | "done";

const money = (value: number) => `₹${Number(value).toLocaleString("en-IN")}`;

/** A booking in the chat that can be cancelled, after a second, explicit confirmation. */
export default function CancelBookingCard({ bookingId }: { bookingId: string }) {
  // Loaded live, so an old chat shows the booking as it is now.
  const [booking, setBooking] = useState<Preview | null>(null);
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    apiFetch(`/user-ai/bookings/${bookingId}/cancel-preview`, { method: "GET", notifyOnError: false })
      .then((res) => {
        if (active) setBooking(res.data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load this booking");
      });
    return () => {
      active = false;
    };
  }, [bookingId, attempt]);

  useEffect(() => {
    if (step !== "idle") ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [step]);

  const cancel = async () => {
    setStep("busy");
    setError("");
    try {
      await apiFetch(`/cancel/${bookingId}`, { method: "PATCH", notifyOnError: false });
      setStep("done");
    } catch (err) {
      setError((err as Error).message || "Could not cancel this booking");
      setStep("idle");
      // The booking may have changed meanwhile; show where it stands now.
      setAttempt((n) => n + 1);
    }
  };

  const shell = "my-2 rounded-2xl border border-slate-500/20 bg-slate-500/5 p-3.5";

  if (!booking) {
    return (
      <div className={`${shell} text-xs font-medium text-slate-500`}>
        {error ? error : <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading booking...</span>}
      </div>
    );
  }

  const cancelled = step === "done" || booking.status === "cancelled";
  const button = "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-95 disabled:cursor-default disabled:opacity-60";

  return (
    <div ref={ref} className={shell}>
      <div className="flex items-start gap-2.5">
        <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{booking.title}</p>
          <p className="mt-0.5 text-xs text-slate-500">{[booking.date, booking.time, booking.seats].filter(Boolean).join(" · ")}</p>
        </div>
        <p className="shrink-0 text-sm font-bold">{money(booking.amount)}</p>
      </div>

      {cancelled ? (
        <p role="status" className="mt-3 flex items-start gap-2 text-xs font-semibold text-emerald-600">
          <CheckCircle2 className="mt-px h-4 w-4 shrink-0" />
          {step === "done"
            ? `Booking cancelled. ${money(booking.amount)} will be added to your wallet once EpicShow approves the refund.`
            : booking.reason}
        </p>
      ) : !booking.cancellable ? (
        <p className="mt-3 text-xs font-medium text-slate-500">{booking.reason}</p>
      ) : step === "idle" ? (
        <button type="button" onClick={() => setStep("confirm")} className={`${button} mt-3 border border-rose-500/40 text-rose-500 hover:bg-rose-500/10`}>
          Cancel booking
        </button>
      ) : (
        <div className="mt-3 border-t border-slate-500/15 pt-3">
          <p className="flex items-start gap-2 text-xs font-medium">
            <TriangleAlert className="mt-px h-4 w-4 shrink-0 text-amber-500" />
            Cancel this booking? Your seats are released and this cannot be undone. {money(booking.amount)} goes to your EpicShow wallet after approval.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={cancel} disabled={step === "busy"} className={`${button} bg-rose-600 text-white hover:bg-rose-500`}>
              {step === "busy" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Yes, cancel it
            </button>
            <button type="button" onClick={() => setStep("idle")} disabled={step === "busy"} className={`${button} border border-slate-500/30 hover:bg-slate-500/10`}>
              Keep booking
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
}
