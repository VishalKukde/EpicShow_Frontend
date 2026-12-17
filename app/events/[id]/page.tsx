"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Languages,
  MapPin,
  ShieldAlert,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import PageTransition from "@/app/components/PageTransition";
import { CategoryBackButton } from "@/app/components/category/CategoryControls";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import { apiFetch } from "@/lib/api";
import { useThemeStore } from "@/store/themeStore";
import type { Event } from "@/types/Event";
import {
  EVENT_CATEGORY_LABELS,
  eventImage,
  formatEventDate,
  formatEventTime,
  isPastEvent,
  isRemoteImage,
} from "../data";

export default function EventDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const dark = useThemeStore((s) => s.mode === "dark");
  const sectionBooking = useSectionBooking("events");

  useEffect(() => {
    apiFetch(`/events/${id}`)
      .then(setEvent)
      .catch(() => setEvent(null))
      .finally(() => setLoading(false));
  }, [id]);

  const panel = `rounded-3xl border p-5 sm:p-6 ${dark ? "border-zinc-800 bg-zinc-900/90" : "border-slate-200 bg-white"}`;
  const strong = dark ? "text-zinc-100" : "text-slate-900";
  const soft = dark ? "text-zinc-400" : "text-slate-600";

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 pt-24">
        <div className={`h-72 animate-pulse rounded-3xl ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
        <div className={`h-40 animate-pulse rounded-3xl ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className={soft}>Event not found</p>
        <CategoryBackButton onClick={() => router.push("/events")} />
      </div>
    );
  }

  const image = eventImage(event);
  const soldOut = event.availableSeats === 0;
  const canBook = event.bookable && !soldOut && sectionBooking.enabled;
  const buttonLabel = !sectionBooking.enabled
    ? "Booking unavailable"
    : isPastEvent(event)
      ? "Event over"
      : !event.bookable
        ? "Booking closed"
        : soldOut
          ? "Sold out"
          : "Book tickets";

  const facts = [
    { icon: Calendar, label: "Date", value: formatEventDate(event.startDateTime) },
    {
      icon: Clock,
      label: "Time",
      value: `${formatEventTime(event.startDateTime)} – ${formatEventTime(event.endDateTime)}`,
    },
    { icon: MapPin, label: "Venue", value: event.venueLabel },
    { icon: Users, label: "Age", value: event.ageLimit },
    { icon: Languages, label: "Language", value: event.language },
    { icon: UserRound, label: "Organizer", value: event.organizerName },
  ].filter((fact) => fact.value);

  const listSection = (title: string, items: string[] | undefined, icon: ReactNode) =>
    items?.length ? (
      <section className={panel}>
        <h2 className={`text-lg font-semibold ${strong}`}>{title}</h2>
        <ul className={`mt-3 space-y-2 text-sm ${soft}`}>
          {items.map((item, index) => (
            <li key={index} className="flex gap-2">
              <span className="mt-0.5 shrink-0 text-indigo-500">{icon}</span>
              {item}
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <PageTransition>
      <div className="select-none px-4 pb-16 pt-24">
        <div className="mx-auto max-w-6xl space-y-5">
          <CategoryBackButton onClick={() => router.push("/events")} />

          {!sectionBooking.enabled && <SectionBookingBanner message={sectionBooking.message} />}

          <div className="relative h-72 overflow-hidden rounded-3xl bg-zinc-900 sm:h-96">
            <Image
              src={image}
              alt={event.title}
              fill
              priority
              unoptimized={isRemoteImage(image)}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute inset-x-5 bottom-5 text-white sm:inset-x-8 sm:bottom-7">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] backdrop-blur">
                {EVENT_CATEGORY_LABELS[event.category] ?? "Event"}
              </span>
              <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">{event.title}</h1>
              <p className="mt-1 text-sm text-white/80">
                {formatEventDate(event.startDateTime)} • {event.venueLabel}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-5">
              <section className={panel}>
                <h2 className={`text-lg font-semibold ${strong}`}>About the event</h2>
                <p className={`mt-3 whitespace-pre-line text-sm leading-relaxed ${soft}`}>
                  {event.description}
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {facts.map(({ icon: Icon, label, value }) => (
                    <div
                      key={label}
                      className={`rounded-2xl border p-3 ${dark ? "border-zinc-800 bg-zinc-950/70" : "border-slate-200 bg-slate-50"}`}
                    >
                      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-500">
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </p>
                      <p className={`mt-1 text-sm font-medium ${strong}`}>{value}</p>
                    </div>
                  ))}
                </div>
              </section>

              {event.lineup?.length ? (
                <section className={panel}>
                  <h2 className={`text-lg font-semibold ${strong}`}>Line-up</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {event.lineup.map((name, index) => (
                      <span
                        key={index}
                        className={`rounded-full border px-3 py-1.5 text-sm ${dark ? "border-zinc-700 text-zinc-200" : "border-slate-200 text-slate-700"}`}
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {listSection("Highlights", event.highlights, <CheckCircle2 className="h-4 w-4" />)}

              {event.galleryImages?.length ? (
                <section className={panel}>
                  <h2 className={`text-lg font-semibold ${strong}`}>Gallery</h2>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {event.galleryImages.map((src, index) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={index}
                        src={src}
                        alt={`${event.title} ${index + 1}`}
                        loading="lazy"
                        className="h-32 w-full rounded-2xl object-cover"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    ))}
                  </div>
                </section>
              ) : null}

              {event.faqs?.length ? (
                <section className={panel}>
                  <h2 className={`text-lg font-semibold ${strong}`}>Questions</h2>
                  <div className="mt-3 space-y-2">
                    {event.faqs.map((faq, index) => (
                      <details
                        key={index}
                        className={`rounded-2xl border px-4 py-3 ${dark ? "border-zinc-800" : "border-slate-200"}`}
                      >
                        <summary className={`cursor-pointer text-sm font-semibold ${strong}`}>
                          {faq.question}
                        </summary>
                        <p className={`mt-2 text-sm ${soft}`}>{faq.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              ) : null}

              {listSection("Rules", event.rules, <ShieldAlert className="h-4 w-4" />)}

              <section className={panel}>
                <h2 className={`flex items-center gap-2 text-lg font-semibold ${strong}`}>
                  <Info className="h-4 w-4 text-indigo-500" /> Getting there
                </h2>
                <p className={`mt-2 text-sm ${soft}`}>
                  {event.venue}, {event.address}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue}, ${event.address}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-sm font-semibold text-indigo-500 hover:underline"
                >
                  Open in Maps
                </a>
              </section>
            </div>

            <aside className={`${panel} h-fit lg:sticky lg:top-24`}>
              <h2 className={`flex items-center gap-2 text-lg font-semibold ${strong}`}>
                <Ticket className="h-4 w-4 text-indigo-500" /> Tickets
              </h2>
              <ul className="mt-3 space-y-2">
                {event.ticketTypes.map((tier) => (
                  <li
                    key={tier.key}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${dark ? "border-zinc-800" : "border-slate-200"}`}
                  >
                    <div>
                      <p className={`text-sm font-semibold ${strong}`}>{tier.name}</p>
                      <p className={`text-xs ${tier.availableSeats === 0 ? "text-rose-500" : soft}`}>
                        {tier.availableSeats === 0 ? "Sold out" : `${tier.availableSeats} left`}
                      </p>
                    </div>
                    <p className={`text-sm font-bold ${strong}`}>₹{tier.price.toLocaleString("en-IN")}</p>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={!canBook}
                onClick={() => router.push(`/events/${event._id}/tickets`)}
                className="mt-4 w-full cursor-pointer rounded-2xl bg-indigo-600 py-3.5 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {buttonLabel}
              </button>
            </aside>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
