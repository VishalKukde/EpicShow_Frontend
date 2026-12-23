import ServerWakeNotice from "@/components/ServerWakeNotice";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "sweetalert2/dist/sweetalert2.min.css";
import { AuthProvider } from "@/context/AuthContext";
import ScrollToTop from "./components/ScrollToTop";
import Navbar from "@/components/Navbar";
import ThemeBridge from "@/components/ThemeBridge";
import MobileBottomNav from "@/components/MobileBottomNav";
import AskEpicAiOverlay from "@/components/AskEpicAiOverlay";
import AiLauncher from "@/components/AiLauncher";
import PopcornPet from "@/components/pet/PopcornPet";
import GlobalErrorToastBridge from "@/components/GlobalErrorToastBridge";

import NotificationBridge from "./components/NotificationBridge";
import PlatformAnnouncement from "@/components/platform/PlatformAnnouncement";
import SmoothScroll from "@/components/SmoothScroll";
import SitePwaHead from "@/components/pwa/SitePwaHead";
import RoleLaunchRedirect from "@/components/pwa/RoleLaunchRedirect";
import OfflineTicketsSync from "@/components/pwa/OfflineTicketsSync";
import SplashScreen from "@/components/pwa/SplashScreen";
import LogoutConfirmHost from "@/components/LogoutConfirmHost";
import JsonLd from "@/components/seo/JsonLd";

const siteUrl = "https://epicshow.vercel.app";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "Epic Show - Premium Ticket Booking Platform",
    template: "%s | Epic Show",
  },

  description:
    "Epic Show is a ticket booking platform developed by Vishal Kukde for movies, events, live sports matches and gaming tournaments. Select seats in real-time, pay securely and get instant e-tickets. It does not offer train, flight or bus bookings.",

  authors: [
    {
      name: "Vishal Kukde",
      url: "https://github.com/VishalKukde",
    },
  ],

  creator: "Vishal Kukde",
  publisher: "Epic Show",

  applicationName: "Epic Show",

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },

  // An explicit icons block overrides Next.js file-convention detection, so the
  // SVG has to be listed here or app/icon.svg would never be served. SVG first
  // (crisp at any density), .ico kept as the fallback for older browsers.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },

  openGraph: {
    title: "Epic Show - Premium Ticket Booking Platform",
    description:
      "Epic Show is a ticket booking platform developed by Vishal Kukde for movies, events, live sports matches and gaming tournaments. Select seats in real-time, pay securely and get instant e-tickets. It does not offer train, flight or bus bookings.",
    url: siteUrl,
    siteName: "Epic Show",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: `${siteUrl}/opengraph-image.png`,
        secureUrl: `${siteUrl}/opengraph-image.png`,
        width: 1200,
        height: 630,
        alt: "Epic Show - Developed by Vishal Kukde",
        type: "image/png",
      },
    ],
    
  },
  category: "Entertainment",
  // Every page names itself as the preferred URL, so filtered or duplicate URLs do not compete.
  alternates: { canonical: "./" },
  keywords: ["movie tickets", "book movie tickets online", "event tickets", "sports tickets", "gaming tickets", "seat selection", "Epic Show", "educational project", "full stack portfolio project"],
  // States the purpose of the site to search engines and crawlers.
  other: {
    copyright: "© Vishal Kukde. Epic Show is an educational, non-commercial project. Third-party names and media belong to their owners.",
  },
  twitter: { card: "summary_large_image", title: "Epic Show - Premium Ticket Booking Platform", images: [`${siteUrl}/opengraph-image.png`] },
  // Paste the codes from Google Search Console / Bing Webmaster Tools into these env vars.
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION, other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined },
};

const siteJsonLd = [
  { "@context": "https://schema.org", "@type": "Organization", name: "Epic Show", url: siteUrl, logo: `${siteUrl}/icon.svg`, founder: { "@type": "Person", name: "Vishal Kukde" } },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Epic Show",
    url: siteUrl,
    description: "Epic Show is an educational, non-commercial full-stack learning project by Vishal Kukde. No real tickets are sold.",
    copyrightHolder: { "@type": "Person", name: "Vishal Kukde" },
    usageInfo: `${siteUrl}/disclaimer`,
  },
];


// New visitors always start in light. Dark shows only if it was chosen and saved.
const themeInitScript = `
(() => {
  try {
    const raw = localStorage.getItem("user-theme-preferences-v1");
    const mode = raw && JSON.parse(raw)?.state?.mode === "dark" ? "dark" : "light";

    const html = document.documentElement;
    html.classList.remove("theme-light", "theme-dark", "light", "dark");
    html.classList.add(mode === "dark" ? "theme-dark" : "theme-light");
    html.classList.add(mode === "dark" ? "dark" : "light");
    html.style.colorScheme = mode;
  } catch {}
  // The installed app shows its animated splash once per launch. Marking <html> here, before the first paint,
  // means the page underneath never flashes. A normal browser tab never gets the class.
  try {
    const installed = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    // The door scanner is a separate app with its own splash; every other page gets the EpicShow one.
    const scanner = location.pathname.indexOf("/scan/") === 0;
    if (installed && !sessionStorage.getItem(scanner ? "epicshow:scan-splashed" : "epicshow:splashed")) document.documentElement.classList.add(scanner ? "scan-splash" : "pwa-splash");
  } catch {}
})();
`;

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal: React.ReactNode;
}>) {
  // The theme script sets the class and color-scheme on <html> before hydration, so React
  // must not warn about those attributes differing from the server render.
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="antialiased"
      >
        <JsonLd data={siteJsonLd} />
        <SplashScreen />
        <AuthProvider>
          <SitePwaHead />
          <LogoutConfirmHost />
          <ServerWakeNotice />
          <RoleLaunchRedirect />
          <OfflineTicketsSync />
          <GlobalErrorToastBridge />
          <NotificationBridge />
          <PlatformAnnouncement />
          <ThemeBridge />
          <SmoothScroll>
          <Navbar />
          {/* <FloatingChatButton /> */}
          <MobileBottomNav />
          <ScrollToTop />
          {children}
          {modal}
          <AskEpicAiOverlay />
          <AiLauncher />
          <PopcornPet />
          </SmoothScroll>
        </AuthProvider>
      </body>
    </html>
  );
}
