"use client";

import { DM_Sans, Instrument_Serif, Sora } from "next/font/google";
import LandingFooter from "./sections/LandingFooter";
import HomeTestimonials from "@/app/components/HomeTestimonials";
import FloatingAiDock from "./sections/FloatingAiDock";
import { useLandingMovies } from "../shared/useLandingMovies";
import CinematicHero from "./sections/CinematicHero";
import TicketMarquee from "./sections/TicketMarquee";
import NowShowing from "./sections/NowShowing";
import ComingSoon from "./sections/ComingSoon";
import ExperienceGallery from "./sections/ExperienceGallery";
import PerksSection from "./sections/PerksSection";
import ProBand from "./sections/ProBand";
import styles from "./landingV2.module.css";

const display = Sora({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-lx-display" });
const body = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-lx-body" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-lx-serif" });

export default function LandingV2() {
  const { nowShowing, upcoming, nowShowingLoading, upcomingLoading } = useLandingMovies({ latestLimit: 10 });

  return (
    <div className={`${styles.root} ${display.variable} ${body.variable} ${serif.variable} select-none`}>
      <div className="relative z-10 flex flex-col pb-[calc(env(safe-area-inset-bottom)+3rem)] sm:pb-0">
        <CinematicHero movies={nowShowing} loading={nowShowingLoading} />

        <TicketMarquee />

        <div className="mx-auto w-full max-w-7xl space-y-24 px-5 pb-24 pt-16 sm:space-y-28 sm:px-8 lg:space-y-32 lg:px-6 lg:pb-32">
          <NowShowing movies={nowShowing} loading={nowShowingLoading} />
          <ComingSoon movies={upcoming} loading={upcomingLoading} />
          <ExperienceGallery movies={nowShowing} upcomingCount={upcoming.length} />
          <PerksSection />
          <ProBand />
          <HomeTestimonials />
        </div>

        <LandingFooter />
      </div>
      <FloatingAiDock />
    </div>
  );
}
