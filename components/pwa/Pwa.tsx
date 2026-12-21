"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** Registers the service worker and links the right manifest, tab colour and home-screen icon. */
export function PwaHead({ manifest, themeColor = "#4f46e5", appleIcon = "/icons/apple-touch-icon.png?v=2", appTitle = "EpicShow" }: { manifest: string; themeColor?: string; appleIcon?: string; appTitle?: string }) {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return (
    <>
      <link rel="manifest" href={manifest} />
      <link rel="apple-touch-icon" href={appleIcon} />
      <meta name="theme-color" content={themeColor} />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content={appTitle} />
    </>
  );
}

const subscribeStandalone = (cb: () => void) => {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Shows nothing once installed. On iPhone, where browsers cannot prompt, it explains the manual step. */
export function InstallButton({ dark = false, compact = false, site = false }: { dark?: boolean; compact?: boolean; site?: boolean }) {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [help, setHelp] = useState(false);
  const installed = useSyncExternalStore(subscribeStandalone, isStandalone, () => true);
  const ios = useSyncExternalStore(() => () => undefined, isIos, () => false);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const onInstalled = () => setEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed || (!event && !ios)) return null;

  const base = site
    ? { background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-primary)" }
    : dark
    ? { background: "rgba(255,255,255,.06)", border: "1px solid rgba(148,163,184,.2)", color: "#f1f5f9" }
    : { background: "var(--admin-surface)", border: "1px solid var(--admin-border)", color: "var(--admin-text)" };
  return (
    <>
      <button
        type="button"
        onClick={() => (event ? event.prompt().then(() => setEvent(null)) : setHelp((v) => !v))}
        style={{ ...base, display: "inline-flex", alignItems: "center", gap: 8, height: compact ? 36 : 44, padding: compact ? "0 12px" : "0 16px", borderRadius: 12, fontSize: 13, fontWeight: 700, cursor: "pointer" }}
      >
        <Download size={15} /> Install app
      </button>
      {help && (
        <div role="status" style={{ ...base, marginTop: 8, padding: "10px 14px", borderRadius: 12, fontSize: 12.5, lineHeight: 1.5 }}>
          <Share size={13} style={{ verticalAlign: "-2px" }} /> Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.
        </div>
      )}
    </>
  );
}
