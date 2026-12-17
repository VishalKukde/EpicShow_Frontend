"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Armchair,
  BadgeCheck,
  CalendarDays,
  Clock3,
  CreditCard,
  Check,
  Copy,
  Hash,
  MapPin,
  Ticket,
  ReceiptIndianRupee,
  RotateCcw,
  TrainFront,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "@/lib/toast";
import { cinemas } from "@/app/movies/[id]/components/Cinemas";
import { BOOKING_STATUS, SHOW_TYPE } from "@/constants/Constants";
import type { Booking } from "@/types/Booking";
import type { Payment } from "@/types/Payment";
import CloseButton from "../CloseButton";
import TicketQr from "@/components/TicketQr";
import TicketFooter from "./TicketFooter";
import styles from "./ticketModal.module.css";

type TicketModalViewProps = {
  id: string;
  booking: Booking;
  payment: Payment | null;
  show: { name: string; imageUrl?: string };
  closeHref: string;
  /** Booking category (movies | sports | events | gaming | trains …) — drives labels. */
  type?: string;
  /** Status to display when it differs from booking.status (trains mark past journeys expired). */
  displayStatus?: string;
  cancelEndpoint?: string;
  cancelMethod?: "PATCH" | "PUT";
};

const KICKER: Record<string, string> = {
  movies: "Movie ticket",
  sports: "Match pass",
  events: "Event pass",
  gaming: "Gaming pass",
  games: "Gaming pass",
  concerts: "Concert pass",
  trains: "Train ticket",
};

const STATUS_TONE: Record<string, string> = {
  upcoming: "tone-paid",
  paid: "tone-paid",
  pending: "tone-pending",
  failed: "tone-failed",
  cancelled: "tone-cancelled",
  expired: "tone-expired",
  refunded: "tone-refunded",
  refund_initiated: "tone-refund-initiated",
};

const formatDate = (value?: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const formatTime = (value?: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

const money = (value?: number | null) =>
  typeof value === "number" ? `₹${value.toFixed(2)}` : "—";

function Chip({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`${styles.chip} ${styles[tone] ?? styles["tone-expired"]}`}>{children}</span>;
}

function Row({
  icon: Icon,
  label,
  value,
  mono,
  stack,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  mono?: boolean;
  stack?: boolean;
}) {
  return (
    <div className={`${styles.row} ${stack ? styles.rowStack : ""}`}>
      <span className={styles.rowLabel}>
        {Icon && <Icon className={styles.rowIcon} />}
        {label}
      </span>
      <span className={`${styles.rowValue} ${mono ? styles.mono : ""}`}>{value ?? "—"}</span>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>
        <Icon className={styles.sectionIcon} />
        {title}
      </h3>
      <div className={styles.rows}>{children}</div>
    </section>
  );
}

export default function TicketModalView({
  id,
  booking,
  payment,
  show,
  closeHref,
  type,
  displayStatus,
  cancelEndpoint,
  cancelMethod,
}: TicketModalViewProps) {
  const isTrain = booking.showType === SHOW_TYPE.TRAIN || type === "trains";
  const isMovie = booking.showType === SHOW_TYPE.MOVIE || type === "movies";
  const status = String(displayStatus || booking.status || "");
  const statusLabel = status === BOOKING_STATUS.UPCOMING ? "Upcoming" : status.replace(/_/g, " ");
  const venue = isTrain
    ? booking.cinemaId || "—"
    : isMovie
      ? cinemas.find((c) => c.id === booking.cinemaId)?.name || booking.cinemaId || "Unknown cinema"
      : booking.cinemaId || "—";
  const venueLabel = isTrain ? "Route" : isMovie ? "Cinema" : "Venue";
  const timeLabel = isTrain ? "Departure" : isMovie ? "Show time" : "Start time";
  const seatLabel = booking.tickets?.length ? "Ticket codes" : "Seats";
  const kicker = KICKER[type ?? ""] ?? (isTrain ? "Train ticket" : isMovie ? "Movie ticket" : "Ticket");

  const seats = booking.seatIds ?? [];
  const paymentStatus = payment?.status ?? null;
  const refundActive = paymentStatus === "refund_initiated" || paymentStatus === "refunded";

  return (
    <div className={styles.card}>
      <CloseButton closeHref={closeHref} />

      <div className={styles.grid}>
        {/* ── Stub ─────────────────────────────── */}
        <aside className={styles.stub}>
          {show.imageUrl && (
            <Image src={show.imageUrl} alt="" fill sizes="320px" unoptimized={/^https?:/i.test(show.imageUrl)} className={styles.stubImg} priority />
          )}
          <span className={styles.stubShade} />

          <div className={styles.stubTop}>
            <Chip tone={STATUS_TONE[status.toLowerCase()] ?? "tone-expired"}>{statusLabel}</Chip>
            <span className={styles.stubKicker}>{kicker}</span>
          </div>

          {!["pending", "failed", "cancelled", "refunded"].includes(status) && !refundActive && (
            <TicketQr bookingId={id} className={styles.stubQr} />
          )}

          <div className={styles.stubBottom}>
            <h2 className={styles.stubTitle}>{show.name}</h2>
            <p className={styles.stubMeta}>
              {[formatDate(booking.date) ?? booking.date, booking.slot].filter(Boolean).join("  ·  ")}
            </p>
            <p className={styles.stubVenue}>
              <MapPin className={styles.rowIcon} />
              {venue}
            </p>

            {seats.length > 0 && (
              <div className={styles.seatWrap}>
                <span className={styles.seatLabel}>
                  {seats.length} {seats.length === 1 ? "seat" : "seats"}
                </span>
                <div className={styles.seats}>
                  {seats.map((seat) => (
                    <span key={seat} className={styles.seat}>
                      {seat}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <span className={styles.perforation} aria-hidden="true" />
        </aside>

        {/* ── Details ──────────────────────────── */}
        <div className={styles.body}>
          <div className={styles.bodyHead}>
            <div className={styles.bookingId}>
              <span className={styles.rowLabel}>
                <Hash className={styles.rowIcon} />
                Booking ID
              </span>
              <span className={`${styles.rowValue} ${styles.mono}`}>{id}</span>
            </div>
            <div className={styles.total}>
              <span className={styles.rowLabel}>Total</span>
              <span className={styles.totalValue}>{money(booking.amount)}</span>
            </div>
          </div>

          <div className={styles.sections}>
            <Section title={isTrain ? "Journey" : "Booking"} icon={BadgeCheck}>
              {isTrain ? (
                <>
                  <Row icon={Hash} label="PNR" value={<PnrValue pnr={booking.pnr} />} stack />
                  <Row icon={TrainFront} label="Train" value={booking.trainName ? `${booking.trainName}${booking.trainNumber ? ` #${booking.trainNumber}` : ""}` : "—"} />
                  <Row icon={CalendarDays} label="Journey date" value={formatDate(booking.date) ?? booking.date} />
                  <Row icon={Clock3} label="Departure" value={booking.slot} />
                  <Row icon={Clock3} label="Arrival" value={booking.arrivalTime || "—"} />
                  <Row icon={MapPin} label="Route" value={venue} />
                  <Row icon={Ticket} label="Seat status" value={formatSeatStatus(booking)} />
                  <Row icon={Armchair} label="Seats" value={seats.length ? seats.join(", ") : "—"} />
                </>
              ) : (
                <>
                  <Row icon={CalendarDays} label="Date" value={formatDate(booking.date) ?? booking.date} />
                  <Row icon={Clock3} label={timeLabel} value={booking.slot} />
                  <Row icon={MapPin} label={venueLabel} value={venue} />
                  {booking.tickets?.length ? (
                    <Row icon={Ticket} label="Tickets" value={booking.tickets.map((line) => `${line.quantity} × ${line.name}`).join(", ")} />
                  ) : null}
                  <Row icon={Armchair} label={seatLabel} value={seats.length ? seats.join(", ") : "—"} />
                  <Row icon={CalendarDays} label="Booked on" value={formatDate(booking.createdAt) ?? "—"} />
                  <Row icon={BadgeCheck} label="Status" value={<Chip tone={STATUS_TONE[status.toLowerCase()] ?? "tone-expired"}>{statusLabel}</Chip>} />
                </>
              )}
            </Section>

            <Section title="Payment" icon={CreditCard}>
              <Row icon={ReceiptIndianRupee} label="Amount paid" value={money(payment?.amount)} />
              <Row icon={CreditCard} label="Method" value={payment?.method ? payment.method.toUpperCase() : "—"} />
              <Row
                icon={BadgeCheck}
                label="Status"
                value={
                  paymentStatus ? (
                    <Chip tone={STATUS_TONE[paymentStatus] ?? "tone-expired"}>{paymentStatus.replace(/_/g, " ")}</Chip>
                  ) : (
                    "—"
                  )
                }
              />
              <Row icon={CalendarDays} label="Processed on" value={formatDate(payment?.createdAt) ?? "—"} />
              <Row icon={Clock3} label="Time" value={formatTime(payment?.createdAt) ?? "—"} />
              <Row icon={Hash} label="Payment ID" value={payment?.paymentId || "—"} mono stack />
            </Section>

            <Section title="Refund" icon={RotateCcw}>
              <Row icon={ReceiptIndianRupee} label="Refund amount" value={refundActive ? money(payment?.amount) : "—"} />
              <Row
                icon={BadgeCheck}
                label="Status"
                value={
                  refundActive ? (
                    <Chip tone={STATUS_TONE[paymentStatus as string] ?? "tone-expired"}>
                      {paymentStatus === "refund_initiated" ? "Refund initiated" : "Refunded"}
                    </Chip>
                  ) : (
                    "Not applicable"
                  )
                }
              />
              <Row
                icon={CalendarDays}
                label="Processed on"
                value={refundActive ? formatDate(payment?.createdAt) ?? "—" : "—"}
              />
              <p className={styles.note}>
                {refundActive
                  ? "Refunds are credited back to your EpicShow wallet."
                  : payment
                    ? "This payment has been securely processed."
                    : "No payment recorded for this booking."}
              </p>
            </Section>
          </div>

          <div className={styles.footer}>
            <TicketFooter
              showName={show.name}
              bookingId={id}
              bookingStatus={status}
              cancelEndpoint={cancelEndpoint}
              cancelMethod={cancelMethod}
              movieId={booking.itemId}
              cinemaId={booking.cinemaId}
              date={booking.date}
              slot={booking.slot}
              seatIds={booking.seatIds}
              amount={booking.amount}
              posterUrl={show.imageUrl}
              pdfRows={[
                [isTrain ? "Train" : "Show", show.name],
                ["PNR", isTrain ? booking.pnr : undefined],
                [venueLabel, venue],
                ["Date", formatDate(booking.date) ?? booking.date],
                [timeLabel, booking.slot],
                ["Seats", seats.join(", ")],
                ["Status", statusLabel],
                ["Amount", typeof booking.amount === "number" ? `Rs ${booking.amount.toFixed(2)}` : undefined],
                ["Booking ID", id],
                ["Payment ID", payment?.paymentId],
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** PNR with a copy button — trains only. */
function PnrValue({ pnr }: { pnr?: string }) {
  const [copied, setCopied] = useState(false);

  if (!pnr) return <>—</>;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pnr);
      setCopied(true);
      toast.success("PNR copied.");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Unable to copy PNR right now.");
    }
  };

  return (
    <span className={styles.pnr}>
      <span className={styles.mono}>{pnr}</span>
      <button type="button" onClick={copy} className={styles.copyBtn} aria-label="Copy PNR">
        {copied ? <Check className={styles.rowIcon} /> : <Copy className={styles.rowIcon} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

function formatSeatStatus(booking: Booking) {
  const status = booking.seatStatus
    ? booking.seatStatus.replace(/_/g, " ").replace(/w/g, (char) => char.toUpperCase())
    : "Confirmed";

  if (!booking.waitlistNumbers?.length) return status;
  return `${status} (${booking.waitlistNumbers.map((n) => `WL${n}`).join(", ")})`;
}
