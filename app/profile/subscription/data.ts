import type { PlatformSettings } from "@/store/platformStore";
import type { BillingCycle } from "./types";

export const proPrices: Record<BillingCycle, { amount: number; label: string; months: number }> = {
  monthly: { amount: 299, label: "per month", months: 1 },
  quarterly: { amount: 799, label: "every 3 months", months: 3 },
  yearly: { amount: 2799, label: "per year", months: 12 },
};

export const formatRupees = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const formatPlanDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value))
    : "Not available";

/** Short list used by the landing page. */
export const proFeatures = [
  "Up to 5 seats per booking",
  "Dark mode and light mode switching",
  "Saved seat preferences for booking",
  "Preferred payment method configuration",
  "Premium profile preference controls",
];

export type PlanBenefit = {
  key: "seats" | "hold" | "rewards" | "theme" | "seatPreference" | "payment";
  title: string;
  detail: string;
  /** `false` means the plan does not include it. */
  free: string | false;
  pro: string;
};

const minutes = (seconds: number) => `${Math.round(seconds / 60)} min`;

/**
 * What each plan really gives. Seats, hold time and points come from Portal
 * Settings, so this page stays right when an admin changes them.
 */
export const getPlanBenefits = ({ ticketLimits, seatHoldSeconds, rewards }: PlatformSettings): PlanBenefit[] => [
  {
    key: "seats",
    title: "Seats per booking",
    detail: "Bring the whole group in one booking",
    free: `Up to ${ticketLimits.free}`,
    pro: `Up to ${ticketLimits.pro}`,
  },
  {
    key: "hold",
    title: "Seat hold time",
    detail: "Your seats stay reserved while you pay",
    free: minutes(seatHoldSeconds.free),
    pro: minutes(seatHoldSeconds.pro),
  },
  {
    key: "rewards",
    title: "Reward points",
    detail: "Earned on eligible paid bookings",
    free: "Standard",
    pro: rewards.proMultiplier > 1 ? `${rewards.proMultiplier}x points` : "Standard",
  },
  {
    key: "theme",
    title: "Dark mode",
    detail: "Switch between light and dark any time",
    free: false,
    pro: "Included",
  },
  {
    key: "seatPreference",
    title: "Seat preference",
    detail: "Your favourite zone highlighted on the seat map",
    free: false,
    pro: "Included",
  },
  {
    key: "payment",
    title: "Preferred payment method",
    detail: "Saved, so checkout is quicker",
    free: false,
    pro: "Included",
  },
];
