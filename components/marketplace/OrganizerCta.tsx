"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, CalendarPlus, Check, Megaphone, Wallet, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useThemeStore } from "@/store/themeStore";

const PERKS = [
  {
    Icon: BadgeCheck, title: "Get verified", short: "Verify",
    text: "Submit your business details once. Our team reviews them and activates your account.",
    points: ["Business name, tax ID and a document link", "Reviewed by the EpicShow team", "Save drafts while you wait"],
  },
  {
    Icon: CalendarPlus, title: "Publish listings", short: "Publish",
    text: "Create events, screenings, sports and gaming listings with your own ticket categories.",
    points: ["Start from a ready-made template", "Set prices, seats and sales windows", "Edits to live listings are reviewed"],
  },
  {
    Icon: Megaphone, title: "Reach buyers", short: "Sell",
    text: "Approved listings go live on EpicShow with real-time booking and QR e-tickets.",
    points: ["Live availability and instant confirmation", "Your own coupon codes", "Door staff scan tickets from a phone"],
  },
  {
    Icon: Wallet, title: "Get paid", short: "Payouts",
    text: "Track sales, commission and settlements from one organizer workspace.",
    points: ["Clear commission on every settlement", "Printable settlement statements", "Refunds handled for you"],
  },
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
  const [tab, setTab] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const locked = useRef(false);

  // Scroll-spy: the tab follows whichever section is in view.
  const onPanelScroll = () => {
    const el = panelRef.current;
    if (!el || locked.current) return;
    const idx = Math.min(PERKS.length - 1, Math.max(0, Math.round(el.scrollTop / el.clientHeight)));
    setTab(idx);
  };
  const pick = (i: number) => {
    const el = panelRef.current;
    setTab(i);
    if (!el) return;
    locked.current = true; // ignore scroll events while the smooth scroll runs
    window.setTimeout(() => { locked.current = false; }, 700);
    el.scrollTo({ top: i * el.clientHeight, behavior: "smooth" });
  };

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
      style={{ position: "fixed", inset: 0, zIndex: 1000, display: "grid", placeItems: "center", padding: 16, background: "rgba(2,6,23,.6)" }}
    >
      <style>{`
        .oc-body{display:grid;grid-template-columns:210px minmax(0,1fr)}
        .oc-panel{height:272px;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:thin;scrollbar-color:var(--oc-border) transparent}
        .oc-sec{height:100%;box-sizing:border-box;padding:20px 24px;scroll-snap-align:start;scroll-snap-stop:always}
        .oc-tabs button{transition:background-color .2s,color .2s}
        .oc-tabs{display:flex;flex-direction:column;gap:4px;padding:12px;border-right:1px solid var(--oc-border)}
        .oc-foot{display:flex;gap:10px;justify-content:flex-end;align-items:center}
        @media (max-width:640px){
          .oc-body{grid-template-columns:1fr}
          .oc-tabs{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid var(--oc-border);padding:10px}
          .oc-tab-long{display:none}
          .oc-foot{flex-direction:column-reverse;align-items:stretch}
        }
        @media (min-width:641px){.oc-tab-short{display:none}}
      `}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ ["--oc-border" as string]: t.border, position: "relative", width: "100%", maxWidth: 740, borderRadius: 16, border: `1px solid ${t.border}`, background: t.panel, color: t.text, boxShadow: t.shadow, overflow: "hidden" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, padding: "20px 22px 16px", borderBottom: `1px solid ${t.border}` }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: t.muted }}>Host on EpicShow</span>
            <h2 style={{ margin: "4px 0 0", fontSize: 20, fontWeight: 700, lineHeight: 1.25 }}>{title}</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, lineHeight: 1.5, color: t.muted }}>
              {isOrganizer ? "Manage your listings, bookings, check-in and payouts in one place." : "List your events, screenings and matches and sell tickets to our audience."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 30, height: 30, borderRadius: 8, border: `1px solid ${t.border}`, background: "transparent", color: t.muted, cursor: "pointer" }}
          >
            <X size={15} />
          </button>
        </div>

        <div className="oc-body">
          <div className="oc-tabs" role="tablist" aria-label="How hosting works">
            {PERKS.map(({ Icon, title: name, short }, i) => {
              const on = i === tab;
              return (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(i)}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, border: "none", cursor: "pointer", textAlign: "left", fontSize: 13.5, fontWeight: on ? 700 : 600, whiteSpace: "nowrap", background: on ? t.tile : "transparent", color: on ? t.text : t.muted }}
                >
                  <Icon size={16} color={on ? t.accent : undefined} />
                  <span className="oc-tab-long">{name}</span>
                  <span className="oc-tab-short">{short}</span>
                </button>
              );
            })}
          </div>

          <div ref={panelRef} className="oc-panel" onScroll={onPanelScroll}>
            {PERKS.map((perk) => {
              const PerkIcon = perk.Icon;
              return (
                <div key={perk.title} className="oc-sec" role="tabpanel" aria-label={perk.title}>
                  <span style={{ display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 10, background: t.tile, color: t.accent }}>
                    <PerkIcon size={18} />
                  </span>
                  <h3 style={{ margin: "12px 0 4px", fontSize: 16, fontWeight: 700 }}>{perk.title}</h3>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: t.muted }}>{perk.text}</p>
                  <ul style={{ listStyle: "none", margin: "14px 0 0", padding: 0, display: "grid", gap: 8 }}>
                    {perk.points.map((point) => (
                      <li key={point} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13.5, lineHeight: 1.45 }}>
                        <Check size={15} color={t.accent} style={{ marginTop: 2, flexShrink: 0 }} />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ padding: "14px 22px", borderTop: `1px solid ${t.border}` }}>
          <div className="oc-foot">
            {!isOrganizer && <span style={{ marginRight: "auto", fontSize: 12, color: t.muted }}>Applications are reviewed by our team.</span>}
            <button
              type="button"
              onClick={onClose}
              style={{ padding: "10px 16px", borderRadius: 10, border: `1px solid ${t.border}`, background: "transparent", fontSize: 13.5, fontWeight: 600, color: t.text, cursor: "pointer" }}
            >
              Not now
            </button>
            <button
              type="button"
              onClick={go}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 18px", borderRadius: 10, border: "none", fontSize: 13.5, fontWeight: 700, color: "#fff", cursor: "pointer", background: dark ? "#4f46e5" : "#4338ca" }}
            >
              {cta}
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
