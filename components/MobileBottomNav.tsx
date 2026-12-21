"use client";

import { Compass, Heart, Home, Ticket, User2 } from "lucide-react";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useThemeStore } from "@/store/themeStore";
import { motion } from "framer-motion";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Search", icon: Compass },
  // The centre button: the tickets are what people need at the door.
  { href: "/profile/bookings/movies", label: "Tickets", icon: Ticket },
  { href: "/profile/favorite", label: "Favorites", icon: Heart },
  { href: "/profile/menu", label: "Profile", icon: User2 },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";
  const isProfileRoute = pathname.startsWith("/profile");

  const shouldHide =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    // Profile sub-pages have their own header; the Tickets and Favorites tabs keep the bar.
    (isProfileRoute && !/^\/profile\/(menu|favorite|bookings\/[^/]+\/?$)/.test(pathname)) ||
    pathname === "/scan" ||
    pathname.startsWith("/my-coupons") ||
    pathname.startsWith("/scan/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/organizer") ||
    pathname.includes("/seat-layout") ||
    // Event ticket selection has its own bottom bar.
    /^\/events\/[^/]+\/tickets/.test(pathname) ||
    (!isProfileRoute && (pathname.includes("/payment") || pathname.includes("/review")));

  const visible = !loading && !shouldHide;

  // Reserve room under the page content so nothing ends up behind the fixed bar.
  // Profile pages manage their own bottom spacing.
  useEffect(() => {
    const reserve = visible && !isProfileRoute;
    document.body.classList.toggle("has-bottom-nav", reserve);
    return () => document.body.classList.remove("has-bottom-nav");
  }, [visible, isProfileRoute]);

  if (!visible) {
    return null;
  }

  const handleExploreClick = () => {
    window.location.href = "/explore";
  };
  const navItems = user
    ? items
    : [
        ...items.slice(0, 4),
        { href: "/login", label: "Login", icon: User2 },
      ];

  return (
    <nav aria-label="Primary" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] lg:hidden">
      <div
        className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-end rounded-[26px] border px-1.5 py-1.5 backdrop-blur-2xl"
        style={{
          background: dark ? "rgba(17,17,22,.88)" : "rgba(255,255,255,.9)",
          borderColor: dark ? "rgba(255,255,255,.09)" : "rgba(15,23,42,.07)",
          boxShadow: dark ? "0 18px 40px -12px rgba(0,0,0,.75), inset 0 1px 0 rgba(255,255,255,.05)" : "0 18px 40px -14px rgba(30,41,59,.32), inset 0 1px 0 rgba(255,255,255,.9)",
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isTickets = item.label === "Tickets";
          const active = isTickets
            ? pathname.startsWith("/profile/bookings")
            : item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          const idle = dark ? "#8b8b98" : "#64748b";
          const on = dark ? "#c7d2fe" : "#4338ca";

          const content = isTickets ? (
            <motion.span whileTap={{ scale: 0.92 }} className="flex flex-col items-center gap-1">
              <span
                className="-mt-6 grid h-[52px] w-[52px] place-items-center rounded-[19px] text-white"
                style={{
                  background: "linear-gradient(140deg,#6366f1 0%,#4f46e5 45%,#7c3aed 100%)",
                  boxShadow: "0 12px 24px -8px rgba(79,70,229,.75), inset 0 1px 0 rgba(255,255,255,.3)",
                  outline: `4px solid ${dark ? "#0b0b10" : "#ffffff"}`,
                }}
              >
                <Icon className="h-[22px] w-[22px] -rotate-12" />
              </span>
              <span className="text-[10px] font-bold" style={{ color: active ? on : idle }}>{item.label}</span>
            </motion.span>
          ) : (
            <motion.span whileTap={{ scale: 0.9 }} className="relative flex h-12 w-full flex-col items-center justify-center gap-1">
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 500, damping: 36 }}
                  className="absolute inset-x-1 inset-y-0 rounded-[18px]"
                  style={{ background: dark ? "rgba(99,102,241,.17)" : "rgba(79,70,229,.09)" }}
                />
              )}
              <Icon className="relative h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} style={{ color: active ? on : idle }} />
              <span className="relative text-[10px] font-semibold" style={{ color: active ? on : idle }}>{item.label}</span>
            </motion.span>
          );

          const className = "flex min-w-0 justify-center";
          return item.href === "/explore" ? (
            <button key={item.href} type="button" onClick={handleExploreClick} className={className} aria-current={active ? "page" : undefined}>
              {content}
            </button>
          ) : (
            <Link key={item.href} href={item.href} className={className} aria-current={active ? "page" : undefined}>
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
