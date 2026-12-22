"use client";

import { motion, useReducedMotion } from "framer-motion";
import AiSparkles from "@/components/AiSparkles";
import { useAskEpicAiStore } from "@/store/askEpicAiStore";

/** The raised centre button of the mobile bottom bar. */
export default function AiNavButton({ dark }: { dark: boolean }) {
  const barOpen = useAskEpicAiStore((state) => state.barOpen);
  const openBar = useAskEpicAiStore((state) => state.openBar);
  const closeBar = useAskEpicAiStore((state) => state.closeBar);
  const still = useReducedMotion();

  return (
    <button type="button" data-ai-toggle onClick={barOpen ? closeBar : openBar} aria-expanded={barOpen} aria-label="Ask AI" className="flex min-w-0 cursor-pointer justify-center">
      <motion.span whileTap={{ scale: 0.9 }} className="flex flex-col items-center gap-1">
        <span className="relative -mt-6 block h-[52px] w-[52px]">
          {/* Soft halo that breathes. */}
          <motion.span
            aria-hidden
            className="absolute -inset-1 rounded-full bg-violet-500/40 blur-md"
            animate={still ? undefined : { opacity: [0.35, 0.85, 0.35], scale: [0.92, 1.12, 0.92] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          />
          <span
            className="relative grid h-full w-full place-items-center overflow-hidden rounded-full"
            style={{ outline: `4px solid ${dark ? "#0b0b10" : "#ffffff"}` }}
          >
            {/* Turning colour ring. */}
            <motion.span
              aria-hidden
              className="absolute -inset-3"
              style={{ background: "conic-gradient(from 0deg,#38bdf8,#6366f1,#a855f7,#ec4899,#38bdf8)" }}
              animate={still ? undefined : { rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            />
            <span className="absolute inset-[2.5px] rounded-full" style={{ background: "linear-gradient(140deg,#4f46e5,#6d28d9)" }} />
            <motion.span className="relative text-white" animate={{ scale: barOpen ? 1.15 : 1 }}>
              <AiSparkles className="h-6 w-6" />
            </motion.span>
          </span>
        </span>
        <span className="text-[10px] font-bold" style={{ color: barOpen ? (dark ? "#c7d2fe" : "#4338ca") : dark ? "#8b8b98" : "#64748b" }}>Ask AI</span>
      </motion.span>
    </button>
  );
}
