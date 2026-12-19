"use client";

import { useEffect, useState } from "react";

const FLAG = "epicshow:splashed";

/**
 * A short animated welcome when the installed app is opened from the Home Screen: stage lights sweep in, the
 * logo pops, the name rises letter by letter, then a curtain opens onto the app.
 *
 * It never shows in a normal browser tab, and only once per app launch. A small script in <head> adds the
 * "pwa-splash" class to <html> before the first paint (so there is no flash of the page underneath), and this
 * component plays the animation and removes the class again.
 */
export default function SplashScreen() {
  const [phase, setPhase] = useState<"show" | "leave" | "done">("show");

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("pwa-splash")) return;
    try { sessionStorage.setItem(FLAG, "1"); } catch { /* private mode: it just may show again */ }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leave = window.setTimeout(() => setPhase("leave"), reduce ? 500 : 1900);
    const done = window.setTimeout(() => {
      html.classList.remove("pwa-splash");
      setPhase("done");
    }, reduce ? 750 : 2650);
    return () => { window.clearTimeout(leave); window.clearTimeout(done); };
  }, []);

  if (phase === "done") return null;

  return (
    <div className={`epic-splash${phase === "leave" ? " leave" : ""}`} aria-hidden="true">
      <style>{`
        .epic-splash{display:none}
        html.pwa-splash .epic-splash{display:block;position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:none}
        html.pwa-splash body{overflow:hidden}
        .epic-splash .curtain{position:absolute;top:0;bottom:0;width:50.4%;background:#0b0e1a;transition:transform .7s cubic-bezier(.77,0,.18,1)}
        .epic-splash .curtain.l{left:0}.epic-splash .curtain.r{right:0}
        .epic-splash.leave .curtain.l{transform:translateX(-101%)}.epic-splash.leave .curtain.r{transform:translateX(101%)}
        .epic-splash .stage{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;transition:opacity .4s ease,transform .7s ease;
          background:radial-gradient(55% 38% at 50% 42%,rgba(99,102,241,.38),transparent 70%)}
        .epic-splash.leave .stage{opacity:0;transform:scale(1.1)}
        .epic-splash .beam{position:absolute;left:50%;top:-8%;width:30vmin;height:115%;transform-origin:50% 0;opacity:0;filter:blur(7px);
          background:linear-gradient(180deg,rgba(165,180,252,.55),rgba(56,189,248,.12) 60%,transparent)}
        .epic-splash .beam.a{animation:eps-a 1.9s ease-in-out .1s forwards}
        .epic-splash .beam.b{animation:eps-b 1.9s ease-in-out .25s forwards}
        @keyframes eps-a{0%{transform:translateX(-50%) rotate(-42deg);opacity:0}35%{opacity:.85}100%{transform:translateX(-50%) rotate(-9deg);opacity:.45}}
        @keyframes eps-b{0%{transform:translateX(-50%) rotate(42deg);opacity:0}35%{opacity:.85}100%{transform:translateX(-50%) rotate(9deg);opacity:.45}}
        .epic-splash .logo{position:relative;width:92px;height:92px;border-radius:28px;object-fit:cover;animation:eps-pop .75s cubic-bezier(.2,.9,.25,1.2) .15s both;
          box-shadow:0 0 0 1px rgba(255,255,255,.12),0 18px 60px rgba(99,102,241,.55)}
        @keyframes eps-pop{0%{transform:scale(.35) rotate(-14deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}
        .epic-splash .word{display:flex;gap:1px;font:800 30px/1 Inter,system-ui,sans-serif;letter-spacing:-.02em;color:#f1f5f9}
        .epic-splash .word span{display:inline-block;animation:eps-rise .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(.55s + var(--i) * .045s)}
        @keyframes eps-rise{0%{transform:translateY(16px);opacity:0}100%{transform:none;opacity:1}}
        .epic-splash .tag{font:600 12px/1 Inter,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#94a3b8;animation:eps-fade .6s ease 1.05s both}
        @keyframes eps-fade{from{opacity:0}to{opacity:1}}
        .epic-splash .bar{width:120px;height:3px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:10px;animation:eps-fade .4s ease .9s both}
        .epic-splash .bar i{display:block;height:100%;width:100%;border-radius:99px;background:linear-gradient(90deg,#6366f1,#38bdf8);transform-origin:0 50%;animation:eps-bar 1.2s cubic-bezier(.4,0,.2,1) .9s both}
        @keyframes eps-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
        @media (prefers-reduced-motion:reduce){
          .epic-splash *{animation:none!important;transition-duration:.01s!important}
          .epic-splash .beam{display:none}
        }
      `}</style>
      <div className="curtain l" />
      <div className="curtain r" />
      <div className="stage">
        <span className="beam a" />
        <span className="beam b" />
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed local icon shown before anything else loads */}
        <img className="logo" src="/icons/icon-192.png" alt="" width={92} height={92} />
        <div className="word">{"EpicShow".split("").map((c, i) => <span key={i} style={{ ["--i" as string]: i }}>{c}</span>)}</div>
        <div className="tag">Movies · Events · Sports</div>
        <div className="bar"><i /></div>
      </div>
    </div>
  );
}
