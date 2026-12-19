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
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={requestClose}
          />

          <div
            className="absolute inset-0 lg:inset-auto lg:bottom-6 lg:right-6 lg:h-[min(500px,calc(var(--ask-epic-ai-vh,100dvh)-3rem))] lg:w-[372px]"
            onClick={(event) => event.stopPropagation()}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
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
