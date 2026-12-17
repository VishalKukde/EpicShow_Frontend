"use client";

import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import CatalogSearch from "@/components/search/CatalogSearch";

type SearchOrigin = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type MovieSearchModalProps = {
  open: boolean;
  onClose: () => void;
  origin?: SearchOrigin | null;
};

const MAX_PANEL_WIDTH = 580;
const MAX_PANEL_HEIGHT = 600;

function getPanelBounds(origin?: SearchOrigin | null) {
  const panelWidth = Math.min(window.innerWidth - 32, MAX_PANEL_WIDTH);
  const panelHeight = Math.min(window.innerHeight - 48, MAX_PANEL_HEIGHT);
  const startX = origin?.x ?? window.innerWidth / 2 - 60;
  const startY = origin?.y ?? window.innerHeight / 2 - 24;
  const startW = origin?.width ?? 120;
  const startH = origin?.height ?? 42;
  const finalX = (window.innerWidth - panelWidth) / 2;
  const finalY = (window.innerHeight - panelHeight) / 2;

  return { panelWidth, panelHeight, startX, startY, startW, startH, finalX, finalY };
}

export default function MovieSearchModal({ open, onClose, origin }: MovieSearchModalProps) {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    if (!panel) {
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }

    const { panelWidth, panelHeight, startX, startY, startW, startH, finalX, finalY } =
      getPanelBounds(origin);

    gsap.set(panel, {
      left: startX,
      top: startY,
      width: startW,
      height: startH,
      borderRadius: 16,
      opacity: 0,
      x: 0,
      y: 0,
      scale: 0.98,
      transformOrigin: "center center",
      willChange: "transform, left, top, width, height, opacity",
    });

    gsap.to(panel, {
      left: finalX,
      top: finalY,
      width: panelWidth,
      height: panelHeight,
      borderRadius: 24,
      opacity: 1,
      scale: 1,
      duration: 0.28,
      ease: "power2.out",
      onStart: () => {
        requestAnimationFrame(() => inputRef.current?.focus());
      },
    });
  }, [open, origin]);

  const closePanel = () => {
    const panel = panelRef.current;
    if (!panel) {
      onClose();
      return;
    }

    const { panelWidth, panelHeight, startX, startY, startW, startH, finalX, finalY } =
      getPanelBounds(origin);

    gsap.to(panel, {
      left: startX,
      top: startY,
      width: startW,
      height: startH,
      borderRadius: 16,
      opacity: 0,
      scale: 0.98,
      duration: 0.22,
      ease: "power2.in",
      onComplete: onClose,
      onReverseComplete: () => {
        gsap.set(panel, { left: finalX, top: finalY, width: panelWidth, height: panelHeight, scale: 1 });
      },
    });
  };

  const handleSelect = (href: string) => {
    // Opened as the /explore route: replace it, since going back would undo the navigation.
    if (pathname === "/explore") {
      router.replace(href);
      return;
    }
    closePanel();
    setTimeout(() => router.push(href), 80);
  };

  // Keep Tab inside the dialog.
  const trapFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("button, input, select")
    ).filter((element) => element.tabIndex >= 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6">
          <motion.button
            type="button"
            aria-label="Close search"
            className="absolute inset-0 cursor-pointer bg-black/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={closePanel}
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search EpicShow"
            ref={panelRef}
            onKeyDown={trapFocus}
            onClick={(event) => event.stopPropagation()}
            className="pointer-events-auto relative z-10 flex flex-col overflow-hidden border border-slate-200 bg-white shadow-[0_32px_90px_rgba(15,23,42,0.35)] sm:rounded-3xl sm:border-slate-200/70"
            style={{
              position: "fixed",
              left: origin?.x ?? 0,
              top: origin?.y ?? 0,
              width: origin?.width ?? 120,
              height: origin?.height ?? 42,
              borderRadius: 18,
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3 sm:px-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Search
                </p>
                <h2 className="text-base font-semibold text-slate-900 sm:text-lg">Find anything to book</h2>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Close (Esc)"
                  onClick={closePanel}
                  className="cursor-pointer inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
                <span
                  onClick={closePanel}
                  className="cursor-pointer text-[10px] font-semibold tracking-wider text-slate-400 hover:text-slate-600 transition select-none"
                >
                  ESC
                </span>
              </div>
            </div>

            <CatalogSearch inputRef={inputRef} onSelect={handleSelect} className="flex-1" />
          </div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
