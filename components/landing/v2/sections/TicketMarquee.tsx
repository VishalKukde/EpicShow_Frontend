"use client";

import { Sparkle, Ticket } from "lucide-react";
import styles from "../landingV2.module.css";

const TOP_ROW = [
  "Lights. Camera. Book.",
  "Admit one",
  "Pick your perfect seat",
  "First-day first show",
  "Instant QR e-tickets",
];

const BOTTOM_ROW = [
  "Live seat maps",
  "Secure checkout",
  "Popcorn-ready in seconds",
  "Wallet refunds",
  "Your seat is waiting",
];

function Row({ captions, reverse }: { captions: string[]; reverse?: boolean }) {
  const Separator = reverse ? Ticket : Sparkle;
  const items = captions.map((caption, i) => (
    <span key={caption} className="flex items-center gap-10">
      <span
        className={`${styles.display} whitespace-nowrap text-4xl font-extrabold uppercase sm:text-6xl ${
          i % 2 === 0 ? styles.outlineText : ""
        }`}
        style={i % 2 === 0 ? undefined : { color: "var(--lx-text)" }}
      >
        {caption}
      </span>
      <Separator size={22} className="shrink-0" color="#818cf8" fill={reverse ? "none" : "#818cf8"} />
    </span>
  ));

  return (
    <div className={`${styles.marquee} ${reverse ? styles.marqueeReverse : ""}`} aria-hidden="true">
      <div className={styles.marqueeTrack}>{items}</div>
      <div className={styles.marqueeTrack}>{items}</div>
    </div>
  );
}

export default function TicketMarquee() {
  return (
    <section className="mt-14 space-y-4 py-4 opacity-90 sm:mt-20 sm:space-y-6">
      <Row captions={TOP_ROW} />
      <Row captions={BOTTOM_ROW} reverse />
    </section>
  );
}
