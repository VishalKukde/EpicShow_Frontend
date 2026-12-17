import type { Event, EventTicketLine } from "@/types/Event";
import type { AppliedCoupon } from "@/types/Offer";
import { create } from "zustand";
import { persist } from "zustand/middleware";

type BookingState = {
  item: Event | null;
  tickets: EventTicketLine[];
  totalPrice: number;
  appliedCoupon: AppliedCoupon | null;
  redeemReward: boolean;

  /** Stores the chosen tickets for an event and drops any old coupon. */
  setSelection: (item: Event, tickets: EventTicketLine[]) => void;
  applyCoupon: (coupon: AppliedCoupon) => void;
  removeCoupon: () => void;
  setRedeemReward: (enabled: boolean) => void;
  resetBooking: () => void;
};

const EMPTY = {
  item: null,
  tickets: [],
  totalPrice: 0,
  appliedCoupon: null,
  redeemReward: false,
};

export const useEventBookingStore = create<BookingState>()(
  persist(
    (set) => ({
      ...EMPTY,

      setSelection: (item, tickets) =>
        set({
          item,
          tickets,
          totalPrice: tickets.reduce((sum, line) => sum + line.price * line.quantity, 0),
          appliedCoupon: null,
        }),

      applyCoupon: (coupon) => set({ appliedCoupon: coupon }),
      removeCoupon: () => set({ appliedCoupon: null }),
      setRedeemReward: (enabled) => set({ redeemReward: enabled }),
      resetBooking: () => set(EMPTY),
    }),
    // Versioned name: the old seat-based selection does not fit this shape.
    { name: "event-booking-v2" }
  )
);
