"use client";

import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useAskEpicAiStore } from "@/store/askEpicAiStore";

// Loaded the first time the overlay is opened, not with every page.
const AskEpicAiPanel = dynamic(() => import("@/components/ask-epic-ai/AskEpicAiPanel"), {
  ssr: false,
});

export default function AskEpicAiOverlay() {
  const isOpen = useAskEpicAiStore((state) => state.isOpen);
  const close = useAskEpicAiStore((state) => state.close);
  const mobileHistoryMarker = useRef(false);

  const requestClose = useCallback(() => {
    if (mobileHistoryMarker.current) {
      window.history.back();
      return;
    }
    close();
  }, [close]);

  useEffect(() => {
    if (!isOpen) return;

    const { body, documentElement } = document;
    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = documentElement.style.overflow;

    body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";

    const syncViewportHeight = () => {
      const nextHeight = window.visualViewport?.height ?? window.innerHeight;
      const nextTop = window.visualViewport?.offsetTop ?? 0;
      documentElement.style.setProperty("--ask-epic-ai-vh", `${Math.round(nextHeight)}px`);
      documentElement.style.setProperty("--ask-epic-ai-top", `${Math.round(nextTop)}px`);
    };
    syncViewportHeight();

    const isMobile = window.matchMedia("(max-width: 1023px)").matches;
    if (isMobile) {
      const state = window.history.state ?? {};
      window.history.pushState({ ...state, __askEpicAiModal: true }, "");
      mobileHistoryMarker.current = true;
    } else {
      mobileHistoryMarker.current = false;
    }

    const onPopState = () => {
      mobileHistoryMarker.current = false;
      close();
    };

    const onEscClose = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        requestClose();
      }
    };

    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onEscClose);
    window.addEventListener("resize", syncViewportHeight);
    window.visualViewport?.addEventListener("resize", syncViewportHeight);
    window.visualViewport?.addEventListener("scroll", syncViewportHeight);

    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onEscClose);
      window.removeEventListener("resize", syncViewportHeight);
      window.visualViewport?.removeEventListener("resize", syncViewportHeight);
      window.visualViewport?.removeEventListener("scroll", syncViewportHeight);
      body.style.overflow = previousBodyOverflow;
      documentElement.style.overflow = previousHtmlOverflow;
      documentElement.style.removeProperty("--ask-epic-ai-vh");
      documentElement.style.removeProperty("--ask-epic-ai-top");
      mobileHistoryMarker.current = false;
    };
  }, [isOpen, close, requestClose]);

  // The chat grows out of the thin field: first only that strip shows, then it unrolls upwards.
  // The open shape reaches past the edges so the panel's shadow is not cut off.
  const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  const field = wide ? "inset(93% 6% 0% 6% round 24px)" : "inset(83% 4% 10% 4% round 24px)";
  const full = wide ? "inset(-15% -15% -15% -15% round 24px)" : "inset(0% 0% 0% 0% round 0px)";
  const smooth = [0.22, 1, 0.36, 1] as const;

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-x-0 z-[110]"
          style={{ height: "var(--ask-epic-ai-vh, 100dvh)", top: "var(--ask-epic-ai-top, 0px)" }}
        >
          <motion.button
            type="button"
            aria-label="Close Ask Epic AI overlay"
            className="absolute inset-0 cursor-pointer bg-black/45 backdrop-blur-[1px] lg:bg-slate-950/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            onClick={requestClose}
          />

          <div
            className="absolute inset-0 lg:inset-auto lg:bottom-2 lg:left-1/2 lg:h-[min(580px,calc(var(--ask-epic-ai-vh,100dvh)-3rem))] lg:w-[min(580px,calc(100vw-3rem))] lg:-translate-x-1/2"
            onClick={(event) => event.stopPropagation()}
          >
            <motion.div
              initial={{ opacity: 0.2, clipPath: field }}
              animate={{ opacity: 1, clipPath: full }}
              exit={{ opacity: 0, clipPath: field, transition: { duration: 0.32, ease: smooth } }}
              transition={{ clipPath: { duration: 0.55, ease: smooth }, opacity: { duration: 0.3, ease: "easeOut" } }}
              className="h-full w-full"
            >
              <AskEpicAiPanel
                className="h-full w-full rounded-none lg:rounded-[1.25rem] lg:shadow-[0_24px_60px_rgba(15,23,42,0.35)] lg:ring-1 lg:ring-white/10"
                showMobileBack
                onMobileBack={requestClose}
                onDesktopClose={requestClose}
              />
            </motion.div>
          </div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
