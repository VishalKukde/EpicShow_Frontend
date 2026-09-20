"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import PageTransition from "../components/PageTransition";
import CategoryHero from "../components/CategoryHero";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Gaming } from "@/types/Gaming";
import GamingGrid from "./components/GamingGrid";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";

const isUpcomingFromTomorrow = (dateStr?: string) => {
  if (!dateStr) return false;
  const eventDate = new Date(dateStr);
  if (Number.isNaN(eventDate.getTime())) return false;

  const now = new Date();
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );

  return eventDate > endOfToday;
};

export default function GamingPage() {
  const sectionBooking = useSectionBooking("gaming");

  const [items, setItems] = useState<Gaming[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadGaming() {
      try {
        setLoading(true);
        const data = await apiFetch("/gaming");
        const list: Gaming[] = Array.isArray(data) ? data : [];
        const upcomingList = list.filter((item) => isUpcomingFromTomorrow(item.startDateTime));
        setItems(upcomingList);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadGaming();
  }, []);

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none">
        <CategoryHero title="Gaming" subtitle="Live tournaments and gaming experiences" />

        {!sectionBooking.enabled && (
          <div className="max-w-7xl mx-auto px-5 mb-6">
            <SectionBookingBanner message={sectionBooking.message} />
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-7xl mx-auto px-5 mb-6"
        >
          <button
            onClick={() => router.replace("/")}
            className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-100 hover:text-gray-900 transition-all duration-200 sm:px-4 sm:py-2"
          >
            <ArrowLeft size={16} />
            Back
          </button>
        </motion.div>


        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <GamingGrid loading={loading} items={items} />
        </motion.div>
      </div>
    </PageTransition>
  );
}
