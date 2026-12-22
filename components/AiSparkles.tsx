"use client";

import { motion, useReducedMotion } from "framer-motion";

const loop = (delay: number) => ({ duration: 2.4, delay, repeat: Infinity, ease: "easeInOut" as const });

/** The three-star sparkle, with each star twinkling in turn. */
export default function AiSparkles({ className }: { className?: string }) {
  const still = useReducedMotion();

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={className} aria-hidden>
      {/* Big star: swells and tips to one side and back. */}
      <motion.path
        d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"
        animate={still ? undefined : { scale: [1, 0.78, 1.1, 1, 1], rotate: [0, -18, 14, 0, 0] }}
        transition={loop(0)}
      />
      {/* Small plus: blinks and turns. */}
      <motion.g
        animate={still ? undefined : { scale: [1, 0.2, 1.35, 1, 1], rotate: [0, 0, 90, 90, 90], opacity: [1, 0.25, 1, 1, 1] }}
        transition={loop(0.35)}
      >
        <path d="M20 2v4" />
        <path d="M22 4h-4" />
      </motion.g>
      {/* Dot: pops last. */}
      <motion.circle
        cx="4"
        cy="20"
        r="2"
        animate={still ? undefined : { scale: [1, 0.3, 1.45, 1, 1], opacity: [1, 0.35, 1, 1, 1] }}
        transition={loop(0.7)}
      />
    </svg>
  );
}
