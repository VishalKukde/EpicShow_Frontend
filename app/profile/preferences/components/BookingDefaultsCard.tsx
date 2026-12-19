import type { ReactNode } from "react";
import { useState } from "react";
import { Film, Trophy } from "lucide-react";
import type {
  FlightSeatPreference,
  MovieSeatZone,
  SeatPreferenceCategory,
  SeatPreferences,
  SportSeatPreference,
} from "./PreferenceTypes";
import { ComingSoonChip } from "./ComingSoonChip";

type BookingDefaultsCardProps = {
  dark: boolean;
  isPro: boolean;
  seatPreferences: SeatPreferences;
  setSeatPreferences: (
    category: SeatPreferenceCategory,
    value: SeatPreferences[SeatPreferenceCategory]
  ) => void;
  defaultTicketCount: number;
  setDefaultTicketCount: (count: number) => void;
  autoSelectSeats: boolean;
  onToggleAutoSelectSeats: () => void;
  instantConfirmOnly: boolean;
  onToggleInstantConfirmOnly: () => void;
};

type SeatPreferenceGroup<Value extends string> = {
  key: SeatPreferenceCategory;
  title: string;
  subtitle: string;
  icon: ReactNode;
  value: Value;
  options: Array<{ value: Value; label: string; description: string }>;
};

const movieSeatOptions: SeatPreferenceGroup<MovieSeatZone>["options"] = [
  { value: "front", label: "Front", description: "Closer screen view" },
  { value: "middle", label: "Middle", description: "Balanced center view" },
  { value: "back", label: "Back", description: "Wider relaxed view" },
];

const sportSeatOptions: SeatPreferenceGroup<SportSeatPreference>["options"] = [
  { value: "field_side", label: "Field side", description: "Closest to action" },
  { value: "center_view", label: "Center view", description: "Best full-ground angle" },
  { value: "covered_upper", label: "Covered upper", description: "Shade and wide view" },
];

// Kept for future use (flight seat preferences are not yet exposed in the UI).
export const flightSeatOptions: SeatPreferenceGroup<FlightSeatPreference>["options"] = [
  { value: "window", label: "Window", description: "View and wall side" },
  { value: "aisle", label: "Aisle", description: "Easy access" },
  { value: "extra_legroom", label: "Extra legroom", description: "More stretch space" },
];

export function BookingDefaultsCard({
  dark,
  isPro,
  seatPreferences,
  setSeatPreferences,
}: BookingDefaultsCardProps) {
  const seatPreferenceGroups = [
    {
      key: "movie",
      title: "Movie",
      subtitle: "Cinema rows",
      icon: <Film className="h-4 w-4" />,
      value: seatPreferences.movie,
      options: movieSeatOptions,
    },
    {
      key: "sport",
      title: "Sport",
      subtitle: "Stadium sections",
      icon: <Trophy className="h-4 w-4" />,
      value: seatPreferences.sport,
      options: sportSeatOptions,
    },
  ] satisfies Array<SeatPreferenceGroup<string>>;

  const [activeSeatCategory, setActiveSeatCategory] = useState<SeatPreferenceCategory>("movie");
  const activeSeatGroup =
    seatPreferenceGroups.find((group) => group.key === activeSeatCategory) ?? seatPreferenceGroups[0];

  return (
    <article
      className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
              dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
            }`}
          >
            {activeSeatGroup.icon}
          </span>
          <div className="min-w-0">
            <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Seat Preferences</h2>
            <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              Pre-select options to speed up booking flow.
            </p>
          </div>
        </div>
        <ComingSoonChip dark={dark} label={isPro ? "Pro" : "Pro only"} />
      </div>

      <div className="mt-4 space-y-3">
        <div className={`inline-flex rounded-2xl border p-1 ${dark ? "border-white/10" : "border-slate-200"}`}>
          {seatPreferenceGroups.map((group) => {
            const active = group.key === activeSeatCategory;

            return (
              <button
                key={group.key}
                type="button"
                onClick={() => setActiveSeatCategory(group.key)}
                disabled={!isPro}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : dark
                      ? "text-zinc-300 hover:bg-white/8"
                      : "text-slate-600 hover:bg-slate-100"
                } ${!isPro ? "cursor-not-allowed opacity-50" : ""}`}
                aria-pressed={active}
              >
                {group.icon}
                {group.title}
              </button>
            );
          })}
        </div>

        {activeSeatGroup ? (
          <div>
            <p className={`mb-2 text-[11px] font-semibold ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              {activeSeatGroup.title} - {activeSeatGroup.subtitle}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeSeatGroup.options.map((option) => {
                const selected = activeSeatGroup.value === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={!isPro}
                    onClick={() => setSeatPreferences(activeSeatGroup.key, option.value)}
                    className={`rounded-2xl border px-3 py-2.5 text-left transition ${
                      selected
                        ? dark
                          ? "border-indigo-400 bg-indigo-500/15"
                          : "border-indigo-400 bg-indigo-50"
                        : dark
                          ? "border-white/10 bg-black/20 hover:bg-white/5"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                    } ${!isPro ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                  >
                    <span
                      className={`block text-xs font-semibold ${
                        selected ? (dark ? "text-indigo-200" : "text-indigo-700") : dark ? "text-zinc-100" : "text-slate-900"
                      }`}
                    >
                      {option.label}
                    </span>
                    <span className={`mt-0.5 block text-[11px] leading-4 ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
