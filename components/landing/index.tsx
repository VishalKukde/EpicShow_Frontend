"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { resolveLandingVersion, type LandingVersion } from "./config";
import type { LandingInitialData } from "./shared/landingMovies";

// Each version is code-split, so only the active landing page is downloaded.
const LANDINGS: Record<LandingVersion, ComponentType<{ initial?: LandingInitialData }>> = {
  v1: dynamic(() => import("./v1/LandingV1")),
  v2: dynamic(() => import("./v2/LandingV2")),
};

export default function ActiveLanding({ version, initial }: { version?: LandingVersion; initial?: LandingInitialData }) {
  const Landing = LANDINGS[version ?? resolveLandingVersion()];
  return <Landing initial={initial} />;
}
