"use client";

import { useEffect, useState } from "react";

const FLAG = "epicshow:scan-splashed";

/**
 * The door scanner app's own welcome (the EpicShow customer app has a different one): a green scan frame with a
 * sweeping line. Shown once per launch of the installed scanner; <html> gets "scan-splash" before first paint.
 */
export default function ScannerSplash() {
  const [phase, setPhase] = useState<"show" | "leave" | "done">("show");

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("scan-splash")) return;
    try { sessionStorage.setItem(FLAG, "1"); } catch { /* private mode */ }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leave = window.setTimeout(() => setPhase("leave"), reduce ? 400 : 1300);
    const done = window.setTimeout(() => { html.classList.remove("scan-splash"); setPhase("done"); }, reduce ? 650 : 1750);
    return () => { window.clearTimeout(leave); window.clearTimeout(done); };
  }, []);

  if (phase === "done") return null;

  return (
    <div className={`scan-splash-root${phase === "leave" ? " leave" : ""}`} aria-hidden="true">
      <style>{`
        .scan-splash-root{display:none}
        html.scan-splash .scan-splash-root{display:grid;position:fixed;inset:0;z-index:2147483000;place-content:center;justify-items:center;gap:18px;pointer-events:none;
          background:radial-gradient(55% 38% at 50% 42%,rgba(16,185,129,.28),transparent 70%),#0b0e1a;transition:opacity .45s ease}
        html.scan-splash .scan-splash-root.leave{opacity:0}
        html.scan-splash body{overflow:hidden}
        .scan-splash-root .frame{position:relative;width:104px;height:104px;animation:ss-pop .6s cubic-bezier(.2,.9,.25,1.2) both}
        .scan-splash-root .frame i{position:absolute;width:34px;height:34px;border:5px solid #6ee7b7}
        .scan-splash-root .frame i:nth-child(1){top:0;left:0;border-right:0;border-bottom:0;border-top-left-radius:12px}
        .scan-splash-root .frame i:nth-child(2){top:0;right:0;border-left:0;border-bottom:0;border-top-right-radius:12px}
        .scan-splash-root .frame i:nth-child(3){bottom:0;left:0;border-right:0;border-top:0;border-bottom-left-radius:12px}
        .scan-splash-root .frame i:nth-child(4){bottom:0;right:0;border-left:0;border-top:0;border-bottom-right-radius:12px}
        .scan-splash-root .frame b{position:absolute;left:12%;right:12%;height:4px;border-radius:4px;background:linear-gradient(90deg,transparent,#a7f3d0,transparent);box-shadow:0 0 18px rgba(110,231,183,.8);animation:ss-line 1.1s ease-in-out .2s infinite alternate}
        @keyframes ss-pop{0%{transform:scale(.5);opacity:0}100%{transform:scale(1);opacity:1}}
        @keyframes ss-line{from{top:14%}to{top:80%}}
        .scan-splash-root h1{margin:0;font:800 24px/1 Inter,system-ui,sans-serif;letter-spacing:-.02em;color:#f1f5f9;animation:ss-up .5s ease .35s both}
        .scan-splash-root p{margin:0;font:600 11.5px/1 Inter,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#6ee7b7;animation:ss-up .5s ease .5s both}
        @keyframes ss-up{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
        @media (prefers-reduced-motion:reduce){.scan-splash-root *{animation:none!important}}
      `}</style>
      <div className="frame"><i /><i /><i /><i /><b /></div>
      <h1>Entry Scanner</h1>
      <p>EpicShow</p>
    </div>
  );
}
