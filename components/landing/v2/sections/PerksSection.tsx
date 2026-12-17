"use client";

import { motion } from "framer-motion";
import { Armchair, ShieldCheck, Wallet, Ticket } from "lucide-react";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

const PERKS = [
  {
    Icon: Armchair,
    title: "Pick your exact seat",
    body: "Live seat maps with real-time locking — the seat you choose is held for you while you check out.",
  },
  {
    Icon: ShieldCheck,
    title: "Secure checkout",
    body: "Razorpay-secured payments, plus your EpicShow wallet for one-tap bookings.",
  },
  {
    Icon: Ticket,
    title: "Instant e-tickets",
    body: "Your ticket lands in your profile the moment the booking is confirmed.",
  },
  {
    Icon: Wallet,
    title: "Effortless refunds",
    body: "Refunds for cancelled bookings go to your wallet as soon as they are approved.",
  },
];

export default function PerksSection() {
  return (
    <section>
      <SectionHeading
        eyebrow="The EpicShow experience"
        title={
          <>
            Booking, <span className={`${styles.serif} ${styles.gradientText}`}>refined</span>
          </>
        }
        subtitle="Everything between choosing a film and settling into your seat, designed to feel effortless."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {PERKS.map(({ Icon, title, body }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
            className={`${styles.panel} relative overflow-hidden p-6`}
          >
            <span
              className={`${styles.display} pointer-events-none absolute -right-2 -top-4 text-7xl font-extrabold ${styles.outlineText}`}
              style={{ opacity: 0.35 }}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={styles.perkIcon}>
              <Icon size={22} />
            </span>
            <h3 className="mt-6 text-lg font-bold" style={{ color: "var(--lx-text)" }}>
              {title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--lx-muted)" }}>
              {body}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
