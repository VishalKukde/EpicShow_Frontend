"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, History, ScanLine } from "lucide-react";

const SESSION_PREFIX = "epicshow-scan:";
const LAST_KEY = "epicshow:last-scanner";

/** Accepts the full scanner link the organizer sent, or just the code at the end of it. */
const codeFrom = (value: string) => {
  const text = value.trim().split(/[?#]/)[0].replace(/\/+$/, "");
  const code = text.includes("/scan/") ? text.split("/scan/")[1].split("/")[0] : text;
  return /^[A-Za-z0-9_-]{8,40}$/.test(code) ? code : "";
};

/** The way in for door staff who do not have their organizer's scanner link open. */
export default function ScannerEntryPage() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [last, setLast] = useState<{ code: string; name: string } | null>(null);

  // A phone that has scanned before can go straight back.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      let code = localStorage.getItem(LAST_KEY) || "";
      if (!code) {
        const key = Object.keys(localStorage).find((k) => k.startsWith(SESSION_PREFIX));
        code = key ? key.slice(SESSION_PREFIX.length) : "";
      }
      if (!codeFrom(code)) return;
      const session = JSON.parse(localStorage.getItem(SESSION_PREFIX + code) || "null");
      setLast({ code, name: session?.organization?.name || "Your last scanner" });
    } catch { /* nothing saved */ }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const open = (e: React.FormEvent) => {
    e.preventDefault();
    const code = codeFrom(value);
    if (!code) return setError("That does not look like a scanner link. Ask your organizer to send it again.");
    router.push(`/scan/${code}`);
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-5 py-10 text-slate-100" style={{ background: "radial-gradient(60% 40% at 50% 0%, rgba(16,185,129,.2), transparent 70%), #0b0e1a" }}>
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-emerald-500/15 text-emerald-300"><ScanLine size={30} /></span>
          <h1 className="mt-4 text-2xl font-black tracking-tight">Ticket scanner</h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-400">Open the scanner link your organizer sent you. You will then sign in with your name and staff ID.</p>
        </div>

        {last && (
          <Link href={`/scan/${last.code}`} className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <History size={18} className="shrink-0 text-emerald-300" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{last.name}</span>
              <span className="block text-xs text-slate-400">Continue on this phone</span>
            </span>
            <ArrowRight size={17} className="shrink-0 text-emerald-300" />
          </Link>
        )}

        <form onSubmit={open} className="mt-4 grid gap-3 rounded-3xl border border-white/10 bg-[#12162a] p-4">
          <label className="grid gap-1.5 text-xs font-bold text-slate-400">
            Scanner link or code
            <input
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(""); }}
              placeholder="Paste the link here"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-base font-semibold text-slate-100 outline-none focus:border-emerald-400"
            />
          </label>
          {error && <p role="alert" className="text-xs font-semibold text-rose-300">{error}</p>}
          <button type="submit" disabled={!value.trim()} className="h-12 cursor-pointer rounded-xl bg-emerald-600 text-sm font-extrabold text-white transition hover:bg-emerald-500 disabled:opacity-50">
            Open scanner
          </button>
        </form>

        <Link href="/login" className="mt-5 block text-center text-xs font-bold text-slate-400 hover:text-slate-200">Back to sign in</Link>
      </div>
    </main>
  );
}
