import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import styles from "./cinemas.module.css";
import { toLocalDateString } from "@/lib/localDate";

type ICinemaProps = {
  setSelectedDate: (date: string | null) => void;
  setSelectedCinema: (cinema: string | null) => void;
  setSelectedCinemaId: (id: string | null) => void;
  setSelectedSlot: (slot: string | null) => void;
  selectedDate: string | null;
  selectedCinema: string | null;
  selectedSlot: string | null;
  selectedCinemaId: string | null;
};

export const cinemas = [
  {
    id: "1921",
    name: "PVR Cinemas",
    slots: ["10:00 AM", "01:30 PM", "05:00 PM", "09:00 PM"],
  },
  {
    id: "1922",
    name: "INOX",
    slots: ["11:00 AM", "02:30 PM", "06:00 PM", "10:15 PM"],
  },
  {
    id: "1923",
    name: "Cinepolis",
    slots: ["09:45 AM", "01:00 PM", "04:30 PM", "08:45 PM"],
  },
];
const timeOfDay = (slot: string) => {
  const [time, period] = slot.split(" ");
  const hour = (Number.parseInt(time, 10) % 12) + (period === "PM" ? 12 : 0);
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return hour < 21 ? "Evening" : "Night";
};

const Cinemas = ({
  setSelectedDate,
  setSelectedCinema,
  setSelectedSlot,
  setSelectedCinemaId,
  selectedDate,
  selectedCinema,
  selectedSlot,
  selectedCinemaId,
}: ICinemaProps) => {

  const [now, setNow] = useState(() => new Date());

  /* Generate next 7 days */
  const dates = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return {
        weekday: i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }),
        day: d.getDate(),
        month: d.toLocaleDateString("en-US", { month: "short" }),
        value: toLocalDateString(d),
      };
    });
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const parseSlotToDate = (dateStr: string, slot: string) => {
    const [time, periodRaw] = slot.trim().split(" ");
    if (!time || !periodRaw) return null;
    const [hhRaw, mmRaw] = time.split(":");
    const hoursRaw = Number.parseInt(hhRaw, 10);
    const minutes = Number.parseInt(mmRaw ?? "0", 10);
    if (!Number.isFinite(hoursRaw) || !Number.isFinite(minutes)) return null;

    const period = periodRaw.toUpperCase();
    let hours = hoursRaw % 12;
    if (period === "PM") hours += 12;

    const [y, m, d] = dateStr.split("-").map((n) => Number.parseInt(n, 10));
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
    return new Date(y, m - 1, d, hours, minutes, 0, 0);
  };

  const isSlotDisabled = (dateStr: string, slot: string) => {
    const todayISO = toLocalDateString();
    if (dateStr < todayISO) return true;
    if (dateStr > todayISO) return false;

    const slotTime = parseSlotToDate(dateStr, slot);
    if (!slotTime) return false;
    const cutoff = new Date(now.getTime() + 15 * 60 * 1000);
    return slotTime.getTime() <= cutoff.getTime();
  };

  useEffect(() => {
    if (!selectedDate || !selectedSlot || !selectedCinema || !selectedCinemaId) return;
    if (isSlotDisabled(selectedDate, selectedSlot)) {
      setSelectedSlot(null);
    }
  }, [now, selectedDate, selectedSlot, selectedCinema, selectedCinemaId, setSelectedSlot]);

  return (
    <div className={`${styles.lux} space-y-5`}>
      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
        <div className={styles.step}>
          <span className={styles.stepNumber}>1</span>
          <h2 className={styles.stepTitle}>Choose your date</h2>
        </div>

        <div className={`${styles.dates} no-scrollbar`}>
          {dates.map((d) => {
            const isSelected = selectedDate === d.value;
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedDate(d.value);
                  setSelectedCinema(null);
                  setSelectedCinemaId(null);
                  setSelectedSlot(null);
                }}
                className={`${styles.date} ${isSelected ? styles.selected : ""}`}
              >
                <span className="text-xs font-semibold uppercase tracking-wider opacity-75">{d.weekday}</span>
                <span className="text-xl font-bold leading-tight">{d.day}</span>
                <span className="text-xs opacity-75">{d.month}</span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* 🎥 CINEMA + SLOTS */}
      {selectedDate && (
        <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <div className={styles.step}>
            <span className={styles.stepNumber}>2</span>
            <h2 className={styles.stepTitle}>Pick a cinema and showtime</h2>
          </div>

          <div className="space-y-2.5">
            {cinemas.map((cinema) => {
              const openCount = cinema.slots.filter((slot) => !isSlotDisabled(selectedDate, slot)).length;
              const isActive = selectedCinemaId === cinema.id && Boolean(selectedSlot);

              return (
                <div key={cinema.id} className={`${styles.cinema} ${isActive ? styles.cinemaActive : ""}`}>
                  <div className="flex items-center gap-3">
                    <span className={styles.monogram}>{cinema.name.charAt(0)}</span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold">{cinema.name}</h3>
                      <p className={`text-xs ${styles.muted}`}>
                        {openCount > 0
                          ? `${openCount} ${openCount === 1 ? "show" : "shows"} available`
                          : "No shows left. Try another date."}
                      </p>
                    </div>
                  </div>

                  <div className={styles.slots}>
                    {cinema.slots.map((slot) => {
                      const disabled = isSlotDisabled(selectedDate, slot);
                      const isSelected =
                        selectedSlot === slot &&
                        selectedCinema === cinema.name &&
                        selectedCinemaId === cinema.id;

                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={disabled}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedCinemaId(cinema.id);
                            setSelectedCinema(cinema.name);
                            setSelectedSlot(slot);
                          }}
                          className={`${styles.slot} ${isSelected ? styles.selected : ""}`}
                        >
                          <span className="text-sm font-bold">{slot}</span>
                          <span className="text-[11px] opacity-70">{disabled ? "Closed" : timeOfDay(slot)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}
    </div>
  );
};

export default Cinemas;
