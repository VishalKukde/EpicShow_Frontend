"use client";

import { useEffect,useMemo,useState,type ComponentType } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight, CalendarDays, CircleCheckBig, Crown, Sparkles, Ticket, Wallet,
} from "lucide-react";
import { formatDateUI } from "@/lib/helper";
import { useBookingStats } from "@/hooks/useBookingStats";
import { useLatestBookings } from "@/hooks/useLatestBooking";
import { cinemas } from "@/app/movies/[id]/components/Cinemas";
import { useThemeStore } from "@/store/themeStore";

export default function ProfileOverview() {
  const { user } = useAuth();
  const router = useRouter();
  const { stats, loading } = useBookingStats();
  const { data } = useLatestBookings();
  const [now, setNow] = useState(() => new Date());
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";

  const isPro = String(user?.membership ?? "").toLowerCase() === "pro";

  const cinemaMap = useMemo(() => {
    const map = new Map();
    cinemas.forEach((c) => map.set(String(c.id), c.name));
    return map;
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const upcomingBookings = useMemo(() => {
    return data
      .map((entry) => {
        const showDateTime = parseBookingDateTime(entry.booking.date, entry.booking.slot);
        return { ...entry, showDateTime };
      })
      .filter((entry) => entry.showDateTime.getTime() > now.getTime())
      .sort((a, b) => a.showDateTime.getTime() - b.showDateTime.getTime());
  }, [data, now]);

  const card = dark
    ? "border-white/10 bg-gradient-to-b from-zinc-900 to-zinc-950"
    : "border-slate-200 bg-white";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const wallet = Number(user?.walletBalance ?? 0);
  const points = Math.round(user?.rewardPoints ?? 0).toLocaleString("en-IN");


  return (
    <div className="space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0 select-none">
      {/* Key numbers + wallet */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <StatTile title="Total bookings" value={String(stats?.totalBookings ?? 0)} note="All-time bookings" icon={Ticket} loading={loading} card={card} muted={muted} strong={strong} dark={dark} />
        </div>
        <div className="lg:col-span-3">
          <StatTile title="Active tickets" value={String(stats?.upcomingPaidBookings ?? 0)} note="Upcoming shows" icon={CircleCheckBig} loading={loading} card={card} muted={muted} strong={strong} dark={dark} />
        </div>
        <article
          className={`relative overflow-hidden rounded-3xl border p-5 sm:col-span-2 lg:col-span-6 ${
            dark
              ? "border-indigo-400/15 bg-gradient-to-br from-indigo-950 to-zinc-900 text-zinc-50"
              : "border-slate-800/10 bg-gradient-to-br from-slate-800 to-indigo-950 text-white"
          }`}
        >
          <div aria-hidden className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-indigo-400/10 blur-3xl" />
          <div className="relative flex h-full flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/10">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-200/70">Wallet balance</p>
                {loading ? (
                  <div className="mt-1.5 h-8 w-36 animate-pulse rounded-lg bg-white/15" />
                ) : (
                  <p className="mt-0.5 text-3xl font-semibold tracking-tight">
                    ₹{wallet.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/10">
                <Sparkles className="h-3.5 w-3.5" />
                {points} reward points
              </span>
              <button
                onClick={() => router.push("/profile/wallet")}
                style={{ background: "#ffffff", color: "#3730a3" }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-2 text-xs font-bold transition hover:opacity-90"
              >
                Open wallet <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Upcoming shows */}
        <div className={`rounded-3xl border p-5 lg:col-span-8 ${card}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className={`text-base font-semibold ${strong}`}>Upcoming shows</h2>
              <p className={`text-xs ${muted}`}>Your next confirmed bookings</p>
            </div>
            <button
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                dark ? "text-indigo-300 hover:bg-white/5" : "text-indigo-700 hover:bg-indigo-50"
              }`}
              onClick={() => router.push("/profile/bookings/movies")}
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {upcomingBookings.length === 0 && (
              <div className={`flex flex-col items-center gap-2 rounded-2xl border border-dashed px-4 py-10 text-center ${dark ? "border-white/10" : "border-slate-200"}`}>
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${dark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
                  <CalendarDays className="h-5 w-5" />
                </span>
                <p className={`text-sm font-semibold ${strong}`}>No upcoming shows</p>
                <p className={`text-xs ${muted}`}>Book a movie or event and it will appear here.</p>
                <button
                  onClick={() => router.push("/movies")}
                  className="mt-1 cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  Browse movies
                </button>
              </div>
            )}

            {upcomingBookings.map((d) => {
              const place = cinemaMap.get(String(d.booking.cinemaId)) || (d.item as { venueLabel?: string } | null)?.venueLabel;
              const when = d.showDateTime;
              return (
                <article
                  key={`${d.booking._id}-${d.booking.slot}`}
                  className={`flex items-center gap-4 rounded-2xl border p-3.5 transition ${
                    dark ? "border-white/8 bg-white/[0.03] hover:bg-white/[0.05]" : "border-slate-200 bg-slate-50/60 hover:bg-white"
                  }`}
                >
                  <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-center leading-none ${dark ? "bg-indigo-500/15 text-indigo-200" : "bg-indigo-50 text-indigo-700"}`}>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider">{when.toLocaleString("en-IN", { month: "short" })}</p>
                      <p className="mt-0.5 text-xl font-bold">{when.getDate()}</p>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${strong}`}>{d.item?.name}</p>
                    {place && <p className={`mt-0.5 truncate text-xs ${muted}`}>{place}</p>}
                    <p className={`mt-1 text-xs ${muted}`}>{d.booking.slot}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${dark ? "bg-indigo-500/15 text-indigo-200" : "bg-indigo-100 text-indigo-700"}`}>
                    {formatCountdown(d.showDateTime, now)}
                  </span>
                </article>
              );
            })}
          </div>
        </div>

        {/* Account + premium */}
        <div className="space-y-4 lg:col-span-4">
          <div className={`rounded-3xl border p-5 ${card} ${isPro ? "pro-gold-card" : ""}`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-base font-semibold ${strong}`}>Account</h3>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                isPro ? "bg-amber-400/15 text-amber-500" : dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
              }`}>
                {isPro && <Crown className="h-3 w-3" />}
                {user?.membership ? user.membership : "free"}
              </span>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <Row label="Name" value={user?.name || "Not set"} muted={muted} strong={strong} dark={dark} />
              <Row label="Email" value={user?.email || "Not set"} muted={muted} strong={strong} dark={dark} />
              <Row label="Last login" value={user?.lastLogin ? formatDateUI(user.lastLogin) : "Not set"} muted={muted} strong={strong} dark={dark} />
            </dl>
          </div>

          {!isPro && (
            <div className={`relative overflow-hidden rounded-3xl border p-5 ${dark ? "border-indigo-400/20 bg-gradient-to-br from-indigo-500/15 to-violet-500/10" : "border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50"}`}>
              <Crown className={`h-5 w-5 ${dark ? "text-indigo-300" : "text-indigo-600"}`} />
              <h3 className={`mt-2 text-base font-semibold ${dark ? "text-indigo-100" : "text-indigo-900"}`}>Go Pro</h3>
              <p className={`mt-1 text-xs leading-relaxed ${dark ? "text-zinc-400" : "text-indigo-700/80"}`}>
                Early access bookings, priority support and exclusive offers.
              </p>
              <button
                onClick={() => router.push("/profile/subscription")}
                className="mt-4 cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Upgrade now
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatTile({
  title, value, note, icon: Icon, loading, card, muted, strong, dark,
}: {
  title: string; value: string; note: string; icon: ComponentType<{ className?: string }>;
  loading: boolean; card: string; muted: string; strong: string; dark: boolean;
}) {
  return (
    <article className={`h-full rounded-3xl border p-5 ${card}`}>
      <div className="flex items-start justify-between">
        <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${muted}`}>{title}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${dark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      {loading ? (
        <div className={`mt-3 h-8 w-20 animate-pulse rounded-md ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
      ) : (
        <p className={`mt-3 text-3xl font-semibold tracking-tight ${strong}`}>{value}</p>
      )}
      <p className={`mt-1 text-xs ${muted}`}>{note}</p>
    </article>
  );
}

function Row({ label, value, muted, strong, dark }: { label: string; value: string; muted: string; strong: string; dark: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 border-b pb-2.5 last:border-b-0 last:pb-0 ${dark ? "border-white/8" : "border-slate-100"}`}>
      <dt className={`text-xs ${muted}`}>{label}</dt>
      <dd className={`min-w-0 truncate text-right text-sm font-medium ${strong}`}>{value}</dd>
    </div>
  );
}

function parseBookingDateTime(date: string, slot: string) {
  const [time, meridiem] = slot.split(" ");
  const [hh, mm] = time.split(":").map(Number);

  let hour = hh;
  if (meridiem === "PM" && hour !== 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;

  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, hour, mm, 0, 0);
}

function formatCountdown(target: Date, now: Date) {
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return "Started";

  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  if (days > 0) {
    return `${days}d ${hours}h left`;
  }
  if (hours > 0) {
    return `${hours}h ${mins}m left`;
  }
  return `${Math.max(mins, 1)}m left`;
}
