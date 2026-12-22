"use client";

type ToastLevel = "success" | "error" | "warning" | "info";
type ToastOptions = {
  position?: "top-end" | "bottom-end";
  slide?: boolean;
};

const DEFAULT_TIMER_MS = 5000;

function getToastTimer() {
  if (typeof window === "undefined") return DEFAULT_TIMER_MS;
  const root = document.documentElement;
  const raw = getComputedStyle(root).getPropertyValue("--app-toast-timer").trim();
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : DEFAULT_TIMER_MS;
}

// Drawn in as the toast appears; the colour comes from the toast's level.
const ICONS: Record<ToastLevel, string> = {
  success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="app-toast-draw" pathLength="1" d="M5.5 12.8 10 17.2 18.5 7.6"/></svg>',
  error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path class="app-toast-draw" pathLength="1" d="M7 7l10 10"/><path class="app-toast-draw app-toast-draw-late" pathLength="1" d="M17 7 7 17"/></svg>',
  warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path class="app-toast-draw" pathLength="1" d="M12 6.5v7"/><circle class="app-toast-dot" cx="12" cy="17.6" r=".6" fill="currentColor"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path class="app-toast-draw" pathLength="1" d="M12 10.5v7"/><circle class="app-toast-dot" cx="12" cy="6.8" r=".6" fill="currentColor"/></svg>',
};

async function getSwal() {
  const mod = await import("sweetalert2");
  return mod.default;
}

async function fireToast(
  level: ToastLevel,
  message: string,
  title?: string,
  options: ToastOptions = {}
) {
  if (typeof window === "undefined") return;

  const Swal = await getSwal();
  const timer = getToastTimer();
  const popupClass = `app-toast-popup app-toast-${level}`;

  await Swal.fire({
    toast: true,
    icon: level,
    iconHtml: ICONS[level],
    title: title || message,
    text: title ? message : undefined,
    position: options.position || "bottom-end",
    timer,
    timerProgressBar: true,
    showConfirmButton: false,
    showCloseButton: true,
    showClass: { popup: "app-toast-in", icon: "" },
    hideClass: { popup: "app-toast-out" },
    customClass: {
      container: "app-toast-container",
      popup: popupClass,
      title: "app-toast-title",
      htmlContainer: "app-toast-text",
      closeButton: "app-toast-close",
      icon: "app-toast-icon",
      timerProgressBar: "app-toast-timer",
    },
    didOpen: (toast) => {
      const container = toast.parentElement as HTMLElement | null;
      if (container) {
        const root = document.documentElement;
        const bottomOffset = getComputedStyle(root)
          .getPropertyValue("--app-toast-bottom")
          .trim();
        const topOffset = getComputedStyle(root)
          .getPropertyValue("--app-toast-top")
          .trim();
        if (topOffset || options.position === "top-end") {
          container.style.top = topOffset || "1rem";
          container.style.bottom = "auto";
        } else {
          container.style.bottom = bottomOffset || "1rem";
          container.style.top = "auto";
        }
        container.style.right = "1rem";
        container.style.left = "auto";
        container.style.padding = "0";
      }
      toast.addEventListener("mouseenter", Swal.stopTimer);
      toast.addEventListener("mouseleave", Swal.resumeTimer);
    },
  });
}

export const toast = {
  success: (message: string, title?: string) => {
    void fireToast("success", message, title);
  },
  walletCredit: (message: string) => {
    void fireToast("success", message, undefined, {
      position: "bottom-end",
      slide: true,
    });
  },
  error: (message: string, title?: string) => {
    void fireToast("error", message, title);
  },
  warning: (message: string, title?: string) => {
    void fireToast("warning", message, title);
  },
  info: (message: string, title?: string) => {
    void fireToast("info", message, title);
  },
};
