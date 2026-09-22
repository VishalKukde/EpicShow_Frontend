"use client";

import { Train } from "@/types/Train";
import Link from "next/link";
import { ArrowRight, Clock3, IndianRupee, Star, TrainFront, Users } from "lucide-react";
import { CategoryCardShell } from "@/app/components/category/CategoryCard";

interface TrainCardProps {
  train: Train;
  selectedDate: string;
}

export default function TrainCard({ train, selectedDate }: TrainCardProps) {
  const waitlisted = train.availableSeats <= 0;

  return (
    <Link href={`/trains/${train._id}?date=${selectedDate}`} className="group block h-full select-none">
      <CategoryCardShell className="flex flex-col justify-between p-5">
        {/* Header Block: Train Type, Rating, Train Name & Number */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300">
                <TrainFront size={13} className="text-indigo-600 dark:text-indigo-400" />
                {train.trainType}
              </span>
              <span className="text-xs font-mono font-bold tracking-wider text-gray-400 dark:text-zinc-500">
                #{train.trainNumber}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              {train.rating}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <h3 className="line-clamp-1 text-base font-extrabold text-gray-900 transition-colors group-hover:text-indigo-600 dark:text-gray-50 dark:group-hover:text-indigo-400">
              {train.trainName}
            </h3>

            <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${waitlisted
              ? "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50"
              : "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50"
              }`}>
              <Users size={12} />
              {waitlisted ? `WL ${Number(train.waitlistCount || 0) + 1}` : `${train.availableSeats} Available`}
            </span>
          </div>

          {/* Departure → Duration → Arrival Timeline */}
          <div className="rounded-[20px] border border-gray-100 bg-gray-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/50">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                  Departure
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-gray-900 dark:text-gray-100">
                  {train.fromStation}
                </p>
                <p className="mt-0.5 text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                  {train.departureTime}
                </p>
              </div>

              <div className="flex min-w-20 flex-col items-center">
                <div className="flex w-full items-center gap-1 text-indigo-600 dark:text-indigo-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  <span className="h-px flex-1 bg-current/40" />
                  <ArrowRight size={14} />
                  <span className="h-px flex-1 bg-current/40" />
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </div>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-gray-500 dark:text-zinc-400">
                  <Clock3 size={11} />
                  {train.duration}
                </span>
              </div>

              <div className="min-w-0 text-right">
                <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                  Arrival
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-gray-900 dark:text-gray-100">
                  {train.toStation}
                </p>
                <p className="mt-0.5 text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                  {train.arrivalTime}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer: Fare & Book Action */}
        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5 dark:border-zinc-800">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
              Fare starting at
            </p>
            <p className="mt-0.5 flex items-center text-xl font-black text-gray-900 dark:text-white">
              <IndianRupee size={16} />
              {train.price.toLocaleString()}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors group-hover:bg-indigo-700">
            Book Ticket
            <ArrowRight size={14} />
          </span>
        </div>
      </CategoryCardShell>
    </Link>
  );
}
