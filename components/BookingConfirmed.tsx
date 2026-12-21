"use client";

import { useEffect, useRef } from "react";
import { Ticket } from "lucide-react";
import gsap from "gsap";

const COLORS = ["#818cf8", "#38bdf8", "#34d399", "#f472b6", "#fbbf24"];
const BITS = 26;

/** A short celebration the first time a successful booking is shown. Tap to skip. */
export default function BookingConfirmed({ bookingId }: { bookingId: string }) {
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const el = root.current;
    const key = `epicshow:celebrated:${bookingId}`;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try { if (sessionStorage.getItem(key)) return; } catch { /* private mode: celebrate anyway */ }

    const ctx = gsap.context(() => {
      el.style.display = "flex";
      timeline.current = gsap
        .timeline({
          onComplete: () => {
            el.style.display = "none";
            try { sessionStorage.setItem(key, "1"); } catch { /* nothing to remember it with */ }
          },
        })
        .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 })
        .fromTo(".bc-ticket", { y: 180, rotation: -30, scale: 0.4, opacity: 0 }, { y: 0, rotation: -8, scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.7)" }, 0.05)
        .fromTo(".bc-ring", { scale: 0.3, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 0.7, ease: "power2.out" }, 0.5)
        .fromTo(".bc-tick", { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }, 0.6)
        .fromTo(".bc-badge", { scale: 0 }, { scale: 1, duration: 0.35, ease: "back.out(2.6)" }, 0.5)
        .fromTo(".bc-bit", { x: 0, y: 0, rotation: 0, opacity: 1 }, {
          x: (i) => Math.cos((i / BITS) * Math.PI * 2) * (110 + (i % 4) * 30),
          y: (i) => Math.sin((i / BITS) * Math.PI * 2) * (110 + (i % 4) * 30) + 60,
          rotation: (i) => (i % 2 ? 260 : -260),
          opacity: 0,
          duration: 1.3,
          ease: "power3.out",
          immediateRender: false,
        }, 0.55)
        .fromTo(".bc-text", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.12 }, 0.75)
        .to(el, { opacity: 0, duration: 0.35 }, 2.4);
    }, el);

    return () => { timeline.current = null; el.style.display = "none"; ctx.revert(); };
  }, [bookingId]);

  return (
    <div ref={root} aria-hidden="true" onClick={() => timeline.current?.progress(1)} style={{ display: "none" }} className="fixed inset-0 z-[100003] cursor-pointer flex-col items-center justify-center gap-5 bg-[#0b0e1a] text-white">
      <div className="relative grid h-40 w-40 place-items-center">
        <span className="bc-ring absolute h-24 w-24 rounded-full border-2 border-emerald-400" />
        {Array.from({ length: BITS }, (_, i) => (
          <span key={i} className="bc-bit absolute h-2.5 w-2.5 rounded-[3px] opacity-0" style={{ background: COLORS[i % COLORS.length] }} />
        ))}
        <span className="bc-ticket text-indigo-400"><Ticket size={118} strokeWidth={1.2} /></span>
        <span className="bc-badge absolute bottom-4 right-3 grid h-14 w-14 place-items-center rounded-full bg-emerald-500 shadow-[0_10px_30px_rgba(16,185,129,0.55)]">
          <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
            <path className="bc-tick" d="M6 16l6 6 12-13" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" />
          </svg>
        </span>
      </div>
      <p className="bc-text text-2xl font-extrabold">Booking confirmed!</p>
      <p className="bc-text text-sm text-slate-400">Your tickets are ready. Enjoy the show.</p>
    </div>
  );
}
