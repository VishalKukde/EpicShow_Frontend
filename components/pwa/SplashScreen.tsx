"use client";

import { useEffect, useRef, useState } from "react";
import { Clapperboard, Gamepad2, PartyPopper, Ticket } from "lucide-react";
import gsap from "gsap";

const FLAG = "epicshow:splashed";

/** One scene per thing EpicShow sells, played one after another. */
const SCENES = [
  { key: "movies", label: "Movies", Icon: Clapperboard, color: "#818cf8" },
  { key: "tickets", label: "Tickets", Icon: Ticket, color: "#38bdf8" },
  { key: "gaming", label: "Gaming", Icon: Gamepad2, color: "#34d399" },
  { key: "events", label: "Events", Icon: PartyPopper, color: "#f472b6" },
] as const;

/**
 * The welcome when the installed app is opened: the EpicShow name flips in, then movies, tickets, gaming and
 * events each play their own short animation, and a curtain opens onto the app. Tap to skip.
 *
 * It never shows in a normal browser tab, and only once per app launch. A small script in <head> adds the
 * "pwa-splash" class to <html> before the first paint (so the page underneath never flashes), and this
 * component plays the timeline and removes the class again.
 */
export default function SplashScreen() {
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("pwa-splash") || !root.current) return;
    try { sessionStorage.setItem(FLAG, "1"); } catch { /* private mode: it just may show again */ }

    const finish = () => { html.classList.remove("pwa-splash"); setDone(true); };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.current.classList.add("still");
      const timer = window.setTimeout(finish, 700);
      return () => window.clearTimeout(timer);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      timeline.current = tl;
      tl.fromTo(".letter", { yPercent: 110, rotateX: -90, opacity: 0 }, { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.55, ease: "back.out(1.8)", stagger: 0.05 }, 0.1);

      SCENES.forEach((scene, i) => {
        const at = 0.75 + i * 0.72;
        const icon = `.scene-${scene.key}`;
        tl.to(".glow", { backgroundColor: scene.color, duration: 0.3 }, at);
        tl.to(`.dot-${i}`, { width: 22, backgroundColor: scene.color, duration: 0.25 }, at);
        tl.fromTo(`.caption-${scene.key}`, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.22, ease: "power2.out" }, at);
        if (scene.key === "movies") {
          // The clapperboard drops in and claps.
          tl.fromTo(icon, { y: -60, rotation: -22, opacity: 0 }, { y: 0, rotation: 10, opacity: 1, duration: 0.26, ease: "power3.out" }, at)
            .to(icon, { rotation: 0, duration: 0.2, ease: "bounce.out" }, at + 0.26);
        } else if (scene.key === "tickets") {
          // The ticket flies in from the side and settles with a flick.
          tl.fromTo(icon, { x: -150, rotation: -50, skewX: 20, opacity: 0 }, { x: 0, rotation: -12, skewX: 0, opacity: 1, duration: 0.34, ease: "back.out(1.6)" }, at)
            .to(icon, { rotation: 8, duration: 0.14, yoyo: true, repeat: 1 }, at + 0.34);
        } else if (scene.key === "gaming") {
          // The controller bounces and shakes like a rumble.
          tl.fromTo(icon, { y: 80, scale: 0.6, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.36, ease: "bounce.out" }, at)
            .fromTo(icon, { x: -6 }, { x: 6, duration: 0.05, repeat: 5, yoyo: true }, at + 0.36);
        } else {
          // The popper bursts into confetti.
          tl.fromTo(icon, { scale: 0.2, rotation: 40, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.3, ease: "back.out(2.4)" }, at)
            .fromTo(".bit", { x: 0, y: 0, scale: 1, opacity: 1 }, { x: (n) => Math.cos((n / 12) * Math.PI * 2) * 95, y: (n) => Math.sin((n / 12) * Math.PI * 2) * 95, scale: 0.2, opacity: 0, duration: 0.55, ease: "power2.out", immediateRender: false }, at + 0.16);
        }
        const out = at + 0.56;
        tl.to(icon, { scale: 1.6, opacity: 0, duration: 0.16, ease: "power2.in" }, out);
        tl.to(`.caption-${scene.key}`, { y: -14, opacity: 0, duration: 0.14 }, out);
      });

      const end = 0.75 + SCENES.length * 0.72;
      tl.to(".glow", { backgroundColor: "#6366f1", duration: 0.3 }, end)
        .fromTo(".brand", { scale: 0.2, rotation: -180, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.5, ease: "back.out(1.7)" }, end)
        .fromTo(".caption-all", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }, end + 0.1)
        .to(".letter", { yPercent: -14, duration: 0.14, stagger: 0.03, yoyo: true, repeat: 1 }, end + 0.12)
        .to(".stage", { opacity: 0, scale: 1.12, duration: 0.35, ease: "power2.in" }, end + 0.75)
        .to(".curtain-l", { xPercent: -101, duration: 0.6, ease: "power4.inOut" }, end + 0.9)
        .to(".curtain-r", { xPercent: 101, duration: 0.6, ease: "power4.inOut" }, end + 0.9);
    }, root);

    return () => { timeline.current = null; ctx.revert(); };
  }, []);

  if (done) return null;

  return (
    // Tapping jumps to the curtain, so nobody has to sit through it.
    <div ref={root} className="epic-splash" aria-hidden="true" onClick={() => timeline.current?.seek(0.75 + SCENES.length * 0.72 + 0.75)}>
      <style>{`
        .epic-splash{display:none}
        html.pwa-splash .epic-splash{display:block;position:fixed;inset:0;z-index:2147483000;overflow:hidden}
        html.pwa-splash body{overflow:hidden}
        .epic-splash .curtain-l,.epic-splash .curtain-r{position:absolute;top:0;bottom:0;width:50.4%;background:#0b0e1a}
        .epic-splash .curtain-l{left:0}.epic-splash .curtain-r{right:0}
        .epic-splash .stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}
        .epic-splash .art{position:relative;width:150px;height:150px;display:grid;place-items:center}
        .epic-splash .glow{position:absolute;inset:6px;border-radius:999px;background:#6366f1;opacity:.28;filter:blur(34px)}
        .epic-splash .scene,.epic-splash .brand{position:absolute;opacity:0}
        .epic-splash .bit{position:absolute;width:9px;height:9px;border-radius:3px;opacity:0}
        .epic-splash .brand{width:104px;height:104px;border-radius:30px;box-shadow:0 18px 60px rgba(99,102,241,.6)}
        .epic-splash .word{display:flex;perspective:500px;overflow:hidden;padding:4px 2px;font:800 44px/1.1 Inter,system-ui,sans-serif;letter-spacing:-.03em;color:#f8fafc}
        .epic-splash .letter{display:inline-block;opacity:0;transform-origin:50% 100%}
        .epic-splash .captions{position:relative;width:100%;height:18px}
        .epic-splash .caption{position:absolute;left:0;right:0;text-align:center;opacity:0;font:700 13px/18px Inter,system-ui,sans-serif;letter-spacing:.34em;text-transform:uppercase;text-indent:.34em}
        .epic-splash .dots{display:flex;gap:6px;margin-top:6px}
        .epic-splash .dots i{display:block;width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,.18)}
        .epic-splash .skip{position:absolute;bottom:max(22px,env(safe-area-inset-bottom));font:600 11px Inter,system-ui,sans-serif;color:#64748b}
        /* Reduced motion: the name and logo, held briefly, with nothing moving. */
        .epic-splash.still .letter,.epic-splash.still .brand,.epic-splash.still .caption-all{opacity:1}
      `}</style>
      <div className="curtain-l" />
      <div className="curtain-r" />
      <div className="stage">
        <div className="art">
          <span className="glow" />
          {SCENES.map(({ key, Icon, color }) => (
            <span key={key} className={`scene scene-${key}`} style={{ color }}><Icon size={92} strokeWidth={1.4} /></span>
          ))}
          {Array.from({ length: 12 }, (_, i) => <span key={i} className="bit" style={{ background: SCENES[i % SCENES.length].color }} />)}
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed local icon shown before anything else loads */}
          <img className="brand" src="/icons/icon-192.png?v=2" alt="" width={104} height={104} />
        </div>
        <div className="word">{"EpicShow".split("").map((c, i) => <span key={i} className="letter">{c}</span>)}</div>
        <div className="captions">
          {SCENES.map(({ key, label, color }) => <span key={key} className={`caption caption-${key}`} style={{ color }}>{label}</span>)}
          <span className="caption caption-all" style={{ color: "#94a3b8" }}>Book it all</span>
        </div>
        <div className="dots">{SCENES.map((s, i) => <i key={s.key} className={`dot-${i}`} />)}</div>
        <span className="skip">Tap to skip</span>
      </div>
    </div>
  );
}
