import { Movie } from "@/types/Movie";
import type { AppliedCoupon } from "@/types/Offer";
import { Seat } from "@/types/Seat";
import type { FoodLine } from "@/types/Food";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BookingType = "movie" | "sport" | "event" | "gaming";

type BookingState = {
  bookingId: string | null;

  // what user is booking
  type: BookingType | null;

  // full object for UI (movie/event/sport data)
  item: Movie | null;

  // show details
  venueId: string | null;
  venue: string | null;
  date: string | null;
  slot: string | null;

  // coupon
  appliedCoupon: AppliedCoupon | null;
  redeemReward: boolean;

  // optional food & drinks for this booking (display copy; the server re-prices)
  food: FoodLine[];
  // null = not checked yet. false = this theatre has no menu, so the food step is skipped both ways.
  foodAvailable: boolean | null;

  // seats + pricing
  seats: Seat[];
  totalPrice: number;
  expireAt: string | null;

  // ===== actions =====
  setBookingId: (id: string) => void;
  setItem: (type: BookingType, item: Movie | null) => void;
  setShow: (venueId: string, venue: string, date: string, slot: string) => void;
  setSeats: (seats: Seat[], price: number) => void;
  setExpireAt: (time: string | null) => void;
  setFood: (food: FoodLine[]) => void;
  setFoodAvailable: (available: boolean | null) => void;

  applyCoupon: (coupon: AppliedCoupon) => void;
  removeCoupon: () => void;
  setRedeemReward: (enabled: boolean) => void;

  resetBooking: () => void;
};

export const useBookingStore = create<BookingState>()(
  persist(
    (set) => ({
      bookingId: null,
      type: null,
      item: null,
      venueId: null,
      venue: null,
      date: null,
      slot: null,
      seats: [],
      food: [],
      foodAvailable: null,
      totalPrice: 0,
      appliedCoupon: null,
      redeemReward: false,
      expireAt: null,

      setBookingId: (id) => set({ bookingId: id }),
      setItem: (type, item) =>
        set({
          type,
          item,
        }),

      setShow: (venueId, venue, date, slot) =>
        set((state) => ({
          venueId,
          venue,
          date,
          slot,
          // A food menu belongs to one theatre.
          food: state.venueId === venueId ? state.food : [],
          foodAvailable: state.venueId === venueId ? state.foodAvailable : null,
        })),

      setSeats: (seats, price) =>
        set({
          seats,
          totalPrice: price,
          appliedCoupon: null, // reset coupon if seats change
        }),

      setExpireAt: (time) => set({
        expireAt: time
      }),

      setFood: (food) => set({ food }),
      setFoodAvailable: (foodAvailable) => set({ foodAvailable }),

      applyCoupon: (coupon) =>
        set({
          appliedCoupon: coupon,
        }),

      removeCoupon: () =>
        set({
          appliedCoupon: null,
        }),

      setRedeemReward: (enabled) =>
        set({
          redeemReward: enabled,
        }),


      resetBooking: () =>
        set({
          bookingId: null,
          type: null,
          item: null,
          venueId: null,
          venue: "",
          date: "",
          slot: "",
          seats: [],
          food: [],
          foodAvailable: null,
          totalPrice: 0,
          appliedCoupon: null,
          redeemReward: false,
          expireAt: null
        }),
    }),
    {
      name: "booking-store", // stored in localStorage
    }
  )
);
