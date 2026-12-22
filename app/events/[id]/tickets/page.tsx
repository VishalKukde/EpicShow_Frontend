"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import CheckoutNavbar from "@/components/checkout/CheckoutNavbar";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { useEventBookingStore } from "@/store/eventBookingStore";
import { useVoiceTicketControls } from "@/hooks/useVoiceTicketControls";
import { useThemeStore } from "@/store/themeStore";
import type { Event } from "@/types/Event";
import { formatEventDate, formatEventTime } from "../../data";

export default function EventTicketsPage() {
  const router = useRouter();
  const { id } = useParams();
  const { user } = useAuth();
  const dark = useThemeStore((s) => s.mode === "dark");
  const sectionBooking = useSectionBooking("events");

  const [event, setEvent] = useState<Event | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch(`/events/${id}`)
      .then((data: Event) => {
        // A late reply from a superseded load would undo a newer choice.
        if (!active) return;
        if (!data.bookable) {
          router.replace(`/events/${id}`);
          return;
        }
        setEvent(data);
        // Coming back from review keeps what was already chosen.
        const saved = useEventBookingStore.getState();
        if (saved.item?._id === data._id) {
          setQuantities(Object.fromEntries(saved.tickets.map((line) => [line.key, line.quantity])));
        }
      })
      .catch(() => {
        if (active) router.replace("/events");
      });
    return () => {
      active = false;
    };
  }, [id, router]);

  const lines = (event?.ticketTypes ?? [])
    .map((tier) => ({
      key: tier.key,
      name: tier.name,
      price: tier.price,
      quantity: Math.min(quantities[tier.key] ?? 0, tier.availableSeats),
    }))
    .filter((line) => line.quantity > 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

  const change = (key: string, delta: number, max: number) => {
    setError(null);
    setQuantities((prev) => ({
      ...prev,
      [key]: Math.min(Math.max((prev[key] ?? 0) + delta, 0), max),
    }));
  };

  const handleContinue = async () => {
    if (!event) return;
    setError(null);
    setChecking(true);
    try {
      // Signed-in users hear about plan limits and sold-out tiers right here.
      if (user?.id) {
        await apiFetch("/events/payment/prepare", {
          method: "POST",
          body: JSON.stringify({
            eventId: event._id,
            tickets: lines.map(({ key, quantity }) => ({ key, quantity })),
          }),
        });
      }
      useEventBookingStore.getState().setSelection(event, lines);
      router.push(`/events/${event._id}/review`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check these tickets");
      setChecking(false);
    }
  };

  useVoiceTicketControls(event, quantities, setQuantities, () => void handleContinue());

  const strong = dark ? "text-zinc-100" : "text-slate-900";
  const soft = dark ? "text-zinc-400" : "text-slate-500";
  const card = dark ? "border-zinc-700 bg-zinc-900" : "border-slate-200 bg-white";
  const stepper = `grid h-9 w-9 cursor-pointer place-items-center rounded-full border disabled:cursor-not-allowed disabled:opacity-35 ${
    dark ? "border-zinc-700 text-zinc-100 hover:bg-zinc-800" : "border-slate-300 text-slate-800 hover:bg-slate-100"
  }`;

  return (
    <div className={`min-h-screen px-4 pb-32 pt-26 ${dark ? "bg-zinc-950" : "bg-gradient-to-b from-slate-50 to-white"}`}>
      <CheckoutNavbar backUrl={`/events/${id}`} title="Choose Tickets" badgeText={event?.title ?? "Event"} />

      <div className="mx-auto w-full max-w-2xl space-y-3">
        {!sectionBooking.enabled && <SectionBookingBanner message={sectionBooking.message} />}

        {!event ? (
          <div className={`h-40 animate-pulse rounded-3xl ${dark ? "bg-zinc-900" : "bg-slate-200"}`} />
        ) : (
          <>
            <div className={`rounded-3xl border p-5 ${card}`}>
              <h1 className={`text-xl font-semibold ${strong}`}>{event.title}</h1>
              <p className={`mt-1 text-sm ${soft}`}>
                {formatEventDate(event.startDateTime)} • {formatEventTime(event.startDateTime)} •{" "}
                {event.venueLabel}
              </p>
            </div>

            {event.ticketTypes.map((tier) => {
              const quantity = Math.min(quantities[tier.key] ?? 0, tier.availableSeats);
              return (
                <div
                  key={tier.key}
                  className={`flex items-center justify-between gap-4 rounded-3xl border p-5 ${card} ${quantity > 0 ? "ring-2 ring-indigo-500" : ""}`}
                >
                  <div className="min-w-0">
                    <p className={`font-semibold ${strong}`}>{tier.name}</p>
                    {tier.description && <p className={`mt-0.5 text-xs ${soft}`}>{tier.description}</p>}
                    <p className={`mt-1 text-sm font-bold ${strong}`}>₹{tier.price.toLocaleString("en-IN")}</p>
                    <p className={`text-xs ${tier.availableSeats <= 10 ? "text-amber-500" : soft}`}>
                      {tier.availableSeats === 0 ? "Sold out" : `${tier.availableSeats} left`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      className={stepper}
                      aria-label={`Remove one ${tier.name}`}
                      disabled={quantity === 0}
                      onClick={() => change(tier.key, -1, tier.availableSeats)}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className={`w-6 text-center font-semibold tabular-nums ${strong}`}>{quantity}</span>
                    <button
                      type="button"
                      className={stepper}
                      aria-label={`Add one ${tier.name}`}
                      disabled={quantity >= tier.availableSeats}
                      onClick={() => change(tier.key, 1, tier.availableSeats)}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {error && (
              <div
                role="alert"
                className={`rounded-2xl border px-4 py-3 text-sm ${dark ? "border-red-700 bg-red-500/15 text-red-300" : "border-red-300 bg-red-100/70 text-red-700"}`}
              >
                {error}
              </div>
            )}
          </>
        )}
      </div>

      <div
        data-bottom-bar
        className={`fixed inset-x-0 bottom-0 z-40 border-t px-4 py-4 backdrop-blur ${dark ? "border-zinc-800 bg-zinc-950/90" : "border-slate-200 bg-white/90"}`}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div>
            <p className={`text-xs ${soft}`}>
              {count ? `${count} ticket${count > 1 ? "s" : ""}` : "No tickets selected"}
            </p>
            <p className={`text-xl font-bold ${strong}`}>₹{total.toLocaleString("en-IN")}</p>
          </div>
          <button
            type="button"
            onClick={handleContinue}
            disabled={!count || checking || !sectionBooking.enabled}
            className="cursor-pointer rounded-2xl bg-indigo-600 px-8 py-3 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checking ? "Checking..." : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
