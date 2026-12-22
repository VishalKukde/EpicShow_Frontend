"use client";

import { DetailSkeleton } from "@/components/ui/Skeleton";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Calendar, Clock, Gamepad2, MapPin, ScrollText, Users } from "lucide-react";
import PageTransition from "@/app/components/PageTransition";
import { apiFetch } from "@/lib/api";
import { toLocalDateString } from "@/lib/localDate";
import { useGamingBookingStore } from "@/store/gamingBookingStore";
import { pageControls } from "@/store/voiceBookingStore";
import type { Gaming } from "@/types/Gaming";
import { toast } from "@/lib/toast";
import {
  SECTION_DISABLED_TITLE,
  SectionBookingBanner,
  useSectionBooking,
} from "@/components/section/SectionBookingGate";
import { CATEGORY_PANEL } from "@/app/components/category/CategoryCard";
import { CategoryBackButton } from "@/app/components/category/CategoryControls";
import {
  CategoryLabel,
  CategorySection,
  CategoryTerms,
  type TermsGroup,
} from "@/app/components/category/CategorySection";
import { EVENT_COMPLETED_MESSAGE, isEventCompleted } from "../data";
import NotifyMeButton from "@/components/alerts/NotifyMeButton";

const TERMS: TermsGroup[] = [
  {
    heading: "Entry",
    points: [
      "Doors open 60 minutes before the scheduled start time.",
      "Carry a valid government photo ID matching the name on the booking.",
      "Each pass admits one player; spectator passes are sold separately.",
      "Personal peripherals are allowed only where the organiser permits them.",
    ],
  },
  {
    heading: "Passes & refunds",
    points: [
      "Passes once booked cannot be cancelled, exchanged or transferred.",
      "Your pass is confirmed instantly and delivered to the app.",
      "If an event is cancelled or rescheduled, refunds follow the organiser's policy.",
    ],
  },
  {
    heading: "At the venue",
    points: [
      "Schedules may shift with tournament progress or broadcast needs.",
      "The organiser reserves the right to refuse entry or run security checks.",
    ],
  },
];

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

export default function GamingDetailPage() {
  const sectionBooking = useSectionBooking("gaming");

  const router = useRouter();
  const { id } = useParams();
  const [item, setItem] = useState<Gaming | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(true);
  const [showTerms, setShowTerms] = useState(false);

  const setItemStore = useGamingBookingStore((s) => s.setItem);
  const setShow = useGamingBookingStore((s) => s.setShow);
  const setSeats = useGamingBookingStore((s) => s.setSeats);

  useEffect(() => {
    async function loadGaming() {
      try {
        const data = await apiFetch(`/gaming/${id}`);
        setItem(data);
      } catch {
        setError("Failed to load gaming details");
      } finally {
        setLoading(false);
      }
    }

    if (id) loadGaming();
  }, [id]);

  const eventDate = useMemo(
    () => (item?.startDateTime ? toLocalDateString(new Date(item.startDateTime)) : null),
    [item?.startDateTime]
  );
  const eventTime = useMemo(
    () => (item?.startDateTime ? formatTime(item.startDateTime) : null),
    [item?.startDateTime]
  );
  const venueLabel = useMemo(() => {
    if (!item) return null;
    if (item.venue && item.city) return `${item.venue}, ${item.city}`;
    return item.venue || item.city || null;
  }, [item]);

  // The assistant's "continue" does what the Proceed button does.
  const bookRef = useRef<() => string>(() => "");
  useEffect(() => {
    pageControls.pass = { book: () => bookRef.current() };
    return () => {
      pageControls.pass = undefined;
    };
  }, []);

  if (loading) {
    return <DetailSkeleton />;
  }

  if (error || !item) {
    return (
      <div className="bg-background flex min-h-screen flex-col items-center justify-center gap-4 px-5">
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          {error ?? "Gaming event not found"}
        </p>
        <button
          type="button"
          onClick={() => router.push("/gaming")}
          className="cursor-pointer rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-indigo-700"
        >
          Back to Gaming
        </button>
      </div>
    );
  }

  const rawImageUrl = item.imageUrl?.trim() || "";
  const normalizedImageUrl = rawImageUrl.startsWith("/public/")
    ? rawImageUrl.replace("/public", "")
    : rawImageUrl;
  const imageSrc = normalizedImageUrl || "/assets/category/Gaming.png";

  const venueId = item.venueId || "2921";
  const completed = isEventCompleted(item.startDateTime);
  const passesLeft = item.seatsLeft ?? item.availableSeats ?? 0;
  const soldOut = passesLeft <= 0;
  const detailsReady = Boolean(eventDate && eventTime && venueLabel);
  const canBook = sectionBooking.enabled && !completed && !soldOut && detailsReady;

  const ctaLabel = completed
    ? "Booking closed"
    : soldOut
      ? "Sold out"
      : sectionBooking.enabled
        ? "Proceed"
        : "Booking opens soon";

  const handleBooking = () => {
    if (completed) {
      toast.warning(EVENT_COMPLETED_MESSAGE, "Booking closed");
      return;
    }

    if (!sectionBooking.enabled) {
      toast.warning(sectionBooking.message, SECTION_DISABLED_TITLE);
      return;
    }

    if (soldOut) {
      toast.warning("This event is sold out.");
      return;
    }

    if (!eventDate || !eventTime || !venueLabel) {
      toast.warning("Gaming details are missing.");
      return;
    }

    setItemStore("gaming", { ...item, name: item.title });
    setShow(venueId, venueLabel, eventDate, eventTime);
    setSeats([], Number(item.price || 0));
    router.push(`/gaming/${id}/review`);
  };

  bookRef.current = () => {
    handleBooking();
    return canBook ? "Here is your pass. Check it, then say “continue” to go to payment." : `${ctaLabel}. This can't be booked right now.`;
  };

  const ctaClasses = `inline-flex items-center justify-center rounded-xl px-6 py-2.5 text-xs font-bold transition-all ${
    canBook
      ? "cursor-pointer bg-indigo-600 text-white shadow-md hover:bg-indigo-700"
      : "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-zinc-800 dark:text-zinc-500"
  }`;

  const meta = [
    {
      icon: <Calendar className="h-3.5 w-3.5" />,
      label: "Date",
      value: item.startDateTime ? formatDate(item.startDateTime) : "-",
    },
    {
      icon: <Clock className="h-3.5 w-3.5" />,
      label: "Time",
      value: item.startDateTime ? formatTime(item.startDateTime) : "-",
    },
    {
      icon: <MapPin className="h-3.5 w-3.5" />,
      label: "Venue",
      value: venueLabel ?? "-",
    },
    {
      icon: <Users className="h-3.5 w-3.5" />,
      label: "Availability",
      value: soldOut ? "Sold out" : `${passesLeft} seats left`,
    },
  ];

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-28 pt-24 sm:pb-16">
        <div className="mx-auto max-w-4xl space-y-4 px-5">
          <CategoryBackButton onClick={() => router.push("/gaming")} />

          {/* ───── Event header ───── */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className={`${CATEGORY_PANEL} overflow-hidden`}
          >
            {/* Poster banner */}
            <div className="relative h-44 w-full overflow-hidden sm:h-56">
              <Image src={imageSrc} alt={item.title} fill className="object-cover" priority />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
                  <Gamepad2 className="h-3 w-3" />
                  {item.showType || "Tournament"}
                </span>
              </div>

              <span
                className={`absolute right-4 top-4 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm ${
                  completed
                    ? "border-white/30 bg-white/10 text-white"
                    : "border-emerald-300/50 bg-emerald-500/25 text-emerald-50"
                }`}
              >
                {completed ? "Completed" : "Upcoming"}
              </span>

              <div className="absolute inset-x-4 bottom-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/75">
                  {item.organizer}
                </p>
                <h1 className="mt-1 line-clamp-2 text-xl font-black leading-tight sm:text-2xl">
                  {item.title}
                </h1>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {/* Meta strip */}
              <div className="grid gap-px overflow-hidden rounded-2xl border border-gray-100 bg-gray-100 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-800">
                {meta.map((cell) => (
                  <div key={cell.label} className="bg-white px-4 py-3 dark:bg-zinc-900">
                    <div className="flex items-center gap-1.5 text-gray-400 dark:text-zinc-500">
                      {cell.icon}
                      <CategoryLabel>{cell.label}</CategoryLabel>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-gray-900 dark:text-gray-50">
                      {cell.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Booking bar */}
            <div className="flex items-center justify-between gap-4 border-t border-gray-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
              <div className="min-w-0">
                <CategoryLabel>Passes from</CategoryLabel>
                <p className="text-lg font-black text-gray-900 dark:text-gray-50">
                  ₹{Number(item.price || 0).toLocaleString()}
                </p>
              </div>

              <button
                type="button"
                onClick={handleBooking}
                disabled={!canBook}
                title={
                  completed
                    ? EVENT_COMPLETED_MESSAGE
                    : sectionBooking.enabled
                      ? undefined
                      : SECTION_DISABLED_TITLE
                }
                className={`hidden sm:inline-flex ${ctaClasses}`}
              >
                {ctaLabel}
              </button>
            </div>
          </motion.section>

          {completed && (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {EVENT_COMPLETED_MESSAGE}
            </div>
          )}

          {!sectionBooking.enabled && <SectionBookingBanner message={sectionBooking.message} />}

          {soldOut && !completed && (
            <NotifyMeButton type="soldout" category="gaming" itemId={String(id)} />
          )}

          {/* ───── About ───── */}
          <CategorySection
            icon={<Gamepad2 className="h-4 w-4" />}
            title="About the experience"
            caption={`Hosted by ${item.organizer}`}
            open={showAbout}
            onToggle={() => setShowAbout((prev) => !prev)}
          >
            <p className="text-sm leading-relaxed text-gray-600 dark:text-zinc-400">
              {item.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {["Instant confirmation", "Mobile ticket access", "Secure checkout"].map((perk) => (
                <span
                  key={perk}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[11px] font-semibold text-gray-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {perk}
                </span>
              ))}
            </div>
          </CategorySection>

          {/* ───── Terms & conditions ───── */}
          <CategorySection
            icon={<ScrollText className="h-4 w-4" />}
            title="Terms & Conditions"
            caption="Entry rules, refunds and venue policy"
            open={showTerms}
            onToggle={() => setShowTerms((prev) => !prev)}
          >
            <CategoryTerms groups={TERMS} />
          </CategorySection>
        </div>

        {/* Mobile booking bar */}
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-gray-100 bg-white/95 px-5 py-3 backdrop-blur sm:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
          <button type="button" onClick={handleBooking} disabled={!canBook} className={`w-full ${ctaClasses}`}>
            {ctaLabel}
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
