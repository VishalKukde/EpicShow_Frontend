import { BookingStatus, ShowType } from "@/constants/Constants";
import { Movie } from "./Movie";

// export type BookingStatus = "pending" | "paid" | "failed" | "cancelled" | "refunded" | "expired";
// export type ShowType = "movie";

export interface Booking {
  _id: string;

  userId: string;

  cinemaId: string;
  itemId: string; // movieId reference

  date: string;   // ISO date string (YYYY-MM-DD)
  slot: string;   // e.g. "01:30 PM"

  seatIds: string[];
  /** Event bookings: what was bought per ticket type. */
  tickets?: { key: string; name: string; price: number; quantity: number }[];

  amount: number;
  coupon?: string | null;

  status: BookingStatus;

  paymentId?: string; // only exists when paid

  showType: ShowType;

  pnr?: string;
  trainName?: string;
  trainNumber?: string;
  arrivalTime?: string;
  seatStatus?: "pending" | "confirmed" | "waitlisted" | "partial_waitlisted";
  confirmedSeatCount?: number;
  waitlistNumbers?: number[];

  showTime?: string;
  showTimePassed?: boolean;
  canReview?: boolean;
  reviewSubmitted?: boolean;
  reviewId?: string | null;

  createdAt: string;  // ISO string from backend
}


export interface BookingStats {
  totalBookings: number;
  upcomingPaidBookings: number;
}

export interface LatestBooking {
  booking: Booking;
  item: Movie | null;
}
