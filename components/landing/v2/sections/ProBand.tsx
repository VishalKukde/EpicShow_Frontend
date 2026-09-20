"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, Crown } from "lucide-react";
import { proFeatures, proPrices } from "@/app/profile/subscription/data";
import { useAuth } from "@/context/AuthContext";
import styles from "../landingV2.module.css";

export default function ProBand() {
  const { user, loading } = useAuth();
  const monthly = proPrices.monthly;

  // Upsell only to guests and free members; wait for auth so Pro members never see a flash of it.
  if (loading || user?.membership === "pro") return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
      className={`${styles.proBand} px-6 py-10 sm:px-10 sm:py-14 lg:px-14`}
    >
      <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f59e0b]/35 bg-[#f59e0b]/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#fcd34d]">
            <Crown size={13} />
            EpicShow Pro
          </span>
          <h2 className={`${styles.display} mt-5 text-[2rem] font-bold leading-[1.05] sm:text-[2.8rem]`}>
            Upgrade to the <span className={`${styles.serif} ${styles.goldText}`}>front row</span>
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
            Book for the whole group, keep your favourite seats saved and make every booking feel first class.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href="/profile/subscription" className={styles.goldBtn}>
              Become a Pro member
              <ArrowRight size={16} />
            </Link>
            <p className="text-sm text-slate-400">
              From <span className="text-lg font-bold text-white">₹{monthly.amount}</span> {monthly.label}
            </p>
          </div>
        </div>

        <ul className="grid gap-3">
          {proFeatures.slice(0, 4).map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/4 px-4 py-3.5 text-sm text-slate-200 backdrop-blur-sm"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#fde68a] to-[#f59e0b] text-[#1c1305]">
                <Check size={14} strokeWidth={3} />
              </span>
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </motion.section>
  );
}
