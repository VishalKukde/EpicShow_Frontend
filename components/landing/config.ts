/**
 * Landing page switcher.
 *
 * To change which landing page is shown on "/":
 *   1. Set ACTIVE_LANDING_VERSION below, or
 *   2. Set NEXT_PUBLIC_LANDING_VERSION in .env (e.g. NEXT_PUBLIC_LANDING_VERSION=v1) — this wins over (1).
 *
 * To add a new design: create components/landing/v3/LandingV3.tsx,
 * add "v3" to LANDING_VERSIONS and register it in components/landing/index.tsx.
 */
export const LANDING_VERSIONS = ["v1", "v2"] as const;

export type LandingVersion = (typeof LANDING_VERSIONS)[number];

export const ACTIVE_LANDING_VERSION: LandingVersion = "v2";

const isLandingVersion = (value: unknown): value is LandingVersion =>
  typeof value === "string" && (LANDING_VERSIONS as readonly string[]).includes(value);

export const resolveLandingVersion = (): LandingVersion => {
  const fromEnv = process.env.NEXT_PUBLIC_LANDING_VERSION;
  return isLandingVersion(fromEnv) ? fromEnv : ACTIVE_LANDING_VERSION;
};
