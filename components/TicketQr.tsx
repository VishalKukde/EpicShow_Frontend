"use client";

import { useEffect, useState } from "react";
import { fetchTicketQr } from "@/lib/ticketQr";
import styles from "./TicketQr.module.css";

type TicketQrProps = {
  bookingId: string;
  /** Positioning supplied by the page that shows the code. */
  className?: string;
};

// Renders nothing unless the server issues a code for this booking.
export default function TicketQr({ bookingId, className = "" }: TicketQrProps) {
  const [result, setResult] = useState<{ bookingId: string; qr: string | null } | null>(null);

  useEffect(() => {
    let active = true;

    fetchTicketQr(bookingId)
      .then((qr) => {
        if (active) setResult({ bookingId, qr });
      })
      .catch(() => {
        if (active) setResult(null);
      });

    return () => {
      active = false;
    };
  }, [bookingId]);

  if (result?.bookingId !== bookingId || !result.qr) return null;

  return (
    <figure className={`${styles.wrap} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a data URL has nothing to optimise */}
      <img src={result.qr} alt="Ticket entry QR code" className={styles.code} />
      <figcaption className={styles.caption}>Show at entry</figcaption>
    </figure>
  );
}
