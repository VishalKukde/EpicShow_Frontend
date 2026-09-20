"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import styles from "../landingV2.module.css";

type SectionHeadingProps = {
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  action?: { label: string; href: string };
  /** Custom content for the right side of the heading row (used instead of `action`). */
  aside?: ReactNode;
  /** Smaller gap below the heading. */
  compact?: boolean;
};

export default function SectionHeading({ eyebrow, title, subtitle, action, aside, compact }: SectionHeadingProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
      className={`${compact ? "mb-3 sm:mb-4" : "mb-8 sm:mb-10"} flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between`}
    >
      <div className="max-w-2xl">
        <div className="mb-3 flex items-center gap-3">
          <span className="h-px w-8 bg-linear-to-r from-[#6366f1] to-[#38bdf8]" />
          <span className={styles.eyebrow}>{eyebrow}</span>
        </div>
        <h2
          className={`${styles.display} text-[2rem] font-bold leading-[1.05] sm:text-[2.6rem] lg:text-[3rem]`}
          style={{ color: "var(--lx-text)" }}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--lx-muted)" }}>
            {subtitle}
          </p>
        )}
      </div>

      {aside}

      {!aside && action && (
        <Link href={action.href} className={`${styles.btnGhost} self-start sm:self-auto`}>
          {action.label}
          <ArrowUpRight size={16} />
        </Link>
      )}
    </motion.div>
  );
}
