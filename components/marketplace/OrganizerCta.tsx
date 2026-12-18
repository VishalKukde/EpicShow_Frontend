"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, CalendarPlus, Megaphone, Wallet, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useThemeStore } from "@/store/themeStore";

const PERKS = [
  { Icon: BadgeCheck, title: "Get verified", text: "Submit your business details once. Our team reviews and activates your account." },
  { Icon: CalendarPlus, title: "Publish listings", text: "Create events, screenings, sports and gaming listings with ticket categories." },
  { Icon: Megaphone, title: "Reach buyers", text: "Approved listings go live on EpicShow with real-time booking and QR e-tickets." },
  { Icon: Wallet, title: "Get paid", text: "Track sales, commission and payouts from one organizer workspace." },
];

/** Trigger button + themed modal. Works on both the v1 and v2 landing footers. */
export function OrganizerCta({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  // Admins manage organizers from the admin panel instead.
  if (user?.role === "admin") return null;
  const isOrganizer = user?.role === "organizer";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} style={style}>
        {isOrganizer ? "Organizer workspace" : "Host an event"}
      </button>
      {open && <OrganizerModal onClose={close} loggedIn={!!user} isOrganizer={isOrganizer} />}
    </>
  );
}

function OrganizerModal({ onClose, loggedIn, isOrganizer }: { onClose: () => void; loggedIn: boolean; isOrganizer: boolean }) {
  const router = useRouter();
  const dark = useThemeStore((s) => s.mode) === "dark";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true); // eslint-disable-line react-hooks/set-state-in-effect -- portal needs the DOM
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const go = () => {
    onClose();
    router.push(loggedIn ? "/organizer" : "/login?redirect=/organizer");
  };

  const t = dark
    ? { panel: "#12141f", border: "rgba(148,163,184,.18)", text: "#f1f5f9", muted: "#94a3b8", tile: "rgba(255,255,255,.04)", shadow: "0 40px 90px -20px rgba(0,0,0,.85)", accent: "#818cf8" }
    : { panel: "#ffffff", border: "rgba(15,23,42,.1)", text: "#0f172a", muted: "#475569", tile: "rgba(99,102,241,.06)", shadow: "0 40px 90px -30px rgba(15,23,42,.45)", accent: "#4f46e5" };

  if (!mounted) return null;

  const title = isOrganizer ? "Your organizer workspace" : "Become an EpicShow organizer";
  const cta = isOrganizer ? "Open organizer workspace" : loggedIn ? "Apply as an organizer" : "Log in to get started";

  return createPortal(
    <div
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, zIndex: 1000, display: "grid", placeItems: "center", padding: 16, background: "rgba(2,6,23,.62)", backdropFilter: "blur(6px)" }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ position: "relative", width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", borderRadius: 24, border: `1px solid ${t.border}`, background: t.panel, color: t.text, boxShadow: t.shadow }}
      >
        <div style={{ height: 3, background: "linear-gradient(90deg,rgba(99,102,241,.7),rgba(56,189,248,.5))", borderRadius: "24px 24px 0 0" }} />
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          style={{ position: "absolute", top: 16, right: 16, display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: 999, border: `1px solid ${t.border}`, background: t.tile, color: t.muted, cursor: "pointer" }}
        >
          <X size={16} />
        </button>

        <div style={{ padding: "28px 26px 26px" }}>
          <span style={{ display: "inline-block", fontSize: 11, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: t.accent }}>
            Host on EpicShow
          </span>
          <h2 style={{ margin: "8px 0 6px", fontSize: 24, fontWeight: 800, lineHeight: 1.2 }}>{title}</h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: t.muted }}>
            {isOrganizer
              ? "Manage your listings, bookings, check-in and payouts in one place."
              : "List your events, screenings and matches on EpicShow and sell tickets to our audience."}
          </p>

          <ul style={{ listStyle: "none", margin: "20px 0 0", padding: 0, display: "grid", gap: 10 }}>
            {PERKS.map(({ Icon, title: perk, text }) => (
              <li key={perk} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: 12, borderRadius: 14, background: t.tile, border: `1px solid ${t.border}` }}>
                <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,#6366f1,#38bdf8)" }}>
                  <Icon size={17} />
                </span>
                <span>
                  <span style={{ display: "block", fontSize: 14, fontWeight: 700 }}>{perk}</span>
                  <span style={{ display: "block", marginTop: 2, fontSize: 13, lineHeight: 1.5, color: t.muted }}>{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
            <button
              type="button"
              onClick={go}
              style={{ flex: "1 1 220px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px 18px", borderRadius: 14, border: "none", fontSize: 14, fontWeight: 800, color: "#fff", cursor: "pointer", background: dark ? "#4f46e5" : "#4338ca", boxShadow: "0 8px 20px -12px rgba(67,56,202,.6)" }}
            >
              {cta}
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: "12px 18px", borderRadius: 14, border: `1px solid ${t.border}`, background: "transparent", fontSize: 14, fontWeight: 700, color: t.text, cursor: "pointer" }}
            >
              Not now
            </button>
          </div>
          {!isOrganizer && (
            <p style={{ margin: "14px 0 0", fontSize: 12, color: t.muted }}>
              Applications are reviewed by our team. You can save drafts while you wait for verification.
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
