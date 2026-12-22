import localFont from "next/font/local";

// Self-hosted (latin subset) so the build never depends on fetching Google Fonts.
export const sora = localFont({
  src: "../app/fonts/sora-latin.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-lx-display",
  fallback: ["system-ui", "sans-serif"],
});

export const dmSans = localFont({
  src: "../app/fonts/dm-sans-latin.woff2",
  weight: "100 1000",
  display: "swap",
  variable: "--font-lx-body",
  fallback: ["system-ui", "sans-serif"],
});

export const instrumentSerif = localFont({
  src: "../app/fonts/instrument-serif-italic-latin.woff2",
  weight: "400",
  style: "italic",
  display: "swap",
  variable: "--font-lx-serif",
  fallback: ["Georgia", "serif"],
});
