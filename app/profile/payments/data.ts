import { BadgeCheck, Banknote } from "lucide-react";
import type { PaymentStat, SavedMethod } from "./types";

export function buildPaymentStats({
  totalSpent,
  successfulBookings,
}: {
  totalSpent: number;
  successfulBookings: number;
}): PaymentStat[] {
  return [
    {
      title: "Total Spent",
      value: `₹${Number(totalSpent || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      note: "Across all successful bookings",
      icon: Banknote,
    },
    {
      title: "Successful Bookings",
      value: String(successfulBookings || 0),
      note: "Bookings paid successfully",
      icon: BadgeCheck,
    },
  ];
}

// Method types only: the app does not store any card or UPI details.
export const paymentMethods: SavedMethod[] = [
  { method: "upi", label: "UPI" },
  { method: "card", label: "Card" },
  { method: "wallet", label: "Wallet" },
];
