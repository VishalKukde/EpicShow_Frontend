"use client";

import BookingConfirmed from "@/components/BookingConfirmed";
import DirectionsButton from "@/components/DirectionsButton";
import SeatPassButton from "@/components/SeatPassButton";
import Image from "next/image";
import Link from "next/link";
import CopyButton from "../../components/CopyButton";
import DownloadTicketButton from "../../components/DownloadTicketButton";
import { Check, CircleAlert, Home, RotateCcw, X } from "lucide-react";
import AutoRedirect from "../../components/AutoRedirect";
import ResetStores from "../../components/ResetStore";
import type { Booking } from "@/types/Booking";
import type { Payment } from "@/types/Payment";
import type { Movie } from "@/types/Movie";
import type { FoodOrder } from "@/types/Food";
import FoodOrderButton from "@/components/food/FoodOrderButton";
import TicketShareButton from "@/components/TicketShareButton";
import TicketQr from "@/components/TicketQr";
import qrStyles from "@/components/TicketQr.module.css";
import { cinemas } from "../../../../components/Cinemas";
import luxStyles from "../../../../components/cinemas.module.css";
import styles from "../../../review/review.module.css";

interface TicketClientProps {
    id: string;
    status: string;
    bookingId: string;
    booking: Booking | null;
    payment: Payment | null;
    movie: Movie | null;
    foodOrder?: FoodOrder | null;
}

const STATES = {
    success: { color: "#16a34a", Icon: Check, title: "Booking confirmed", subtitle: "Your tickets are booked. Show this pass at the cinema." },
    failed: { color: "#dc2626", Icon: X, title: "Payment failed", subtitle: "The payment did not go through. Please try again." },
    cancelled: { color: "#d97706", Icon: CircleAlert, title: "Booking cancelled", subtitle: "This booking request was cancelled." },
};

export default function TicketClient({ id, status, booking, payment, movie, foodOrder }: TicketClientProps) {
    const state = STATES[status as keyof typeof STATES] ?? STATES.failed;
    const succeeded = status === "success";
    const venue = cinemas.find((cinema) => cinema.id === booking?.cinemaId)?.name ?? booking?.cinemaId ?? "Cinema";
    const showDate = booking?.date
        ? new Date(`${booking.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
        : "-";

    return (
        <>
            <ResetStores />
            {succeeded && booking && payment?.status === "success" && <BookingConfirmed bookingId={booking._id} />}
            <div className={`${luxStyles.lux} flex min-h-screen w-full select-none flex-col items-center justify-center bg-background px-4 py-4`}>
                <main className="w-full max-w-xl">
                    <AutoRedirect seconds={20} />

                    <section className={styles.card}>
                        <div className="text-center" style={{ "--status": state.color } as React.CSSProperties}>
                            <span className={styles.badge}>
                                <state.Icon size={26} strokeWidth={3} />
                            </span>
                            <h1 className="mt-2 text-xl font-bold">{state.title}</h1>
                            <p className={`text-sm ${luxStyles.muted}`}>{state.subtitle}</p>
                        </div>

                        <div className={styles.tear} />

                        {movie && (
                            <div className="flex items-center gap-4">
                                <div className={styles.poster}>
                                    <Image src={movie.imageUrl || "/dummy.webp"} alt={movie.name} fill sizes="72px" className="object-cover" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2 className="truncate text-lg font-bold">{movie.name}</h2>
                                    <p className={`truncate text-xs ${luxStyles.muted}`}>
                                        {[movie.language, Array.isArray(movie.genre) ? movie.genre.join(", ") : movie.genre].filter(Boolean).join(" · ")}
                                    </p>
                                    {booking && (
                                        <>
                                            <p className="mt-1.5 truncate text-sm font-semibold">{venue}</p>
                                            <p className={`text-sm ${luxStyles.muted}`}>
                                                {showDate} · {booking.slot}
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {booking && (
                            <>
                                <div className={styles.tear} />
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={styles.label}>Seats</span>
                                        {booking.seatIds?.map((seat) => (
                                            <span key={seat} className={styles.seat}>
                                                {seat}
                                            </span>
                                        ))}
                                    </div>
                                    <p className="text-2xl font-bold">₹{booking.amount}</p>
                                </div>
                                {succeeded && <TicketQr bookingId={booking._id} className={qrStyles.block} />}
                            </>
                        )}

                        {succeeded && foodOrder && (
                            <>
                                <div className={styles.tear} />
                                <FoodOrderButton order={foodOrder} />
                            </>
                        )}

                        {(booking || payment) && (
                            <>
                                <div className={styles.tear} />
                                <div className={styles.details}>
                                    {booking && <Detail label="Booking ID" value={booking._id} copy={booking._id} />}
                                    {payment && (
                                        <>
                                            <Detail label="Payment ID" value={payment.paymentId} copy={payment.paymentId} />
                                            <Detail label="Method" value={formatMethod(payment.method)} />
                                            <Detail label="Status" value={capitalize(payment.status)} />
                                            <Detail
                                                label="Paid on"
                                                value={new Date(payment.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                                            />
                                        </>
                                    )}
                                </div>
                            </>
                        )}
                    </section>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
                        {!succeeded && (
                            <Link href={`/movies/${id}`} className={luxStyles.cta}>
                                <RotateCcw size={16} />
                                Try again
                            </Link>
                        )}
                        {succeeded && booking && (
                            <>
                                <DirectionsButton venue={venue} className={styles.ghost} />
                                <SeatPassButton bookingId={booking._id} seatCount={booking.seatIds?.length ?? 0} className={styles.ghost} />
                            </>
                        )}
                        <DownloadTicketButton booking={booking} payment={payment} title={movie?.name} venue={venue} />
                        {booking && (
                            <TicketShareButton
                                movieTitle={movie?.name}
                                movieId={id}
                                bookingId={booking._id}
                                cinemaId={booking.cinemaId}
                                date={booking.date}
                                slot={booking.slot}
                                seatIds={booking.seatIds}
                                amount={booking.amount}
                                status={booking.status}
                                posterUrl={movie?.imageUrl}
                            />
                        )}
                        <Link href="/" className={styles.ghost}>
                            <Home size={15} />
                            Go home
                        </Link>
                    </div>
                </main>
            </div>
        </>
    );
}

/* ---------- Sub-components & Helpers ---------- */

const Detail = ({ label, value, copy }: { label: string; value: string; copy?: string }) => (
    <div className={styles.detail}>
        <span className={luxStyles.muted}>{label}</span>
        <span className="flex min-w-0 items-center font-semibold">
            <span className="truncate">{value}</span>
            {copy && <CopyButton value={copy} />}
        </span>
    </div>
);

const formatMethod = (method?: string) => {
    if (!method) return "—";

    const map: Record<string, string> = {
        upi: "Instant UPI",
        card: "Credit / Debit Card",
        netbanking: "Net Banking",
        wallet: "Epic Wallet",
    };

    return map[method] || method;
};

const capitalize = (value?: string) =>
    value ? value.charAt(0).toUpperCase() + value.slice(1) : "—";
