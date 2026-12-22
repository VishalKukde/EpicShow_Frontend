"use client";

import { dmSans, instrumentSerif, sora } from "@/lib/fonts";
import LandingFooter from "./sections/LandingFooter";
import HomeTestimonials from "@/app/components/HomeTestimonials";
import { useLandingMovies } from "../shared/useLandingMovies";
import type { LandingInitialData } from "../shared/landingMovies";
import CinematicHero from "./sections/CinematicHero";
import NowShowing from "./sections/NowShowing";
import ComingSoon from "./sections/ComingSoon";
import ExperienceGallery from "./sections/ExperienceGallery";
import PerksSection from "./sections/PerksSection";
import ProBand from "./sections/ProBand";
import styles from "./landingV2.module.css";

const display = sora;
const body = dmSans;
const serif = instrumentSerif;

export default function LandingV2({ initial }: { initial?: LandingInitialData }) {
  const { nowShowing, upcoming, nowShowingLoading, upcomingLoading } = useLandingMovies({ latestLimit: 12, initial });

  return (
    <div className={`${styles.root} ${display.variable} ${body.variable} ${serif.variable} select-none`}>
      <div className="relative z-10 flex flex-col pb-[calc(env(safe-area-inset-bottom)+3rem)] sm:pb-0">
        <CinematicHero movies={nowShowing} loading={nowShowingLoading} />

        <div className="mx-auto w-full max-w-7xl space-y-24 px-5 pb-24 pt-20 sm:pt-28 sm:space-y-28 sm:px-8 lg:space-y-32 lg:px-6 lg:pb-32">
          <NowShowing movies={nowShowing.slice(0, 10)} loading={nowShowingLoading} />
          <ExperienceGallery movies={nowShowing.slice(0, 10)} upcomingCount={upcoming.length} />
          <ComingSoon movies={upcoming} loading={upcomingLoading} />
          <PerksSection />
          <ProBand />
          <HomeTestimonials />
        </div>

        <LandingFooter />
      </div>
    </div>
  );
}
