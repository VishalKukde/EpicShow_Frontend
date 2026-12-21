"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ScanLine } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api";

const SESSION_PREFIX = "epicshow-scan:";
const LAST_KEY = "epicshow:last-scanner";

const field = "h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-base font-semibold text-slate-100 outline-none focus:border-emerald-400";

/** The way in for door staff: their name and staff ID, then straight to the scanner. */
export default function ScannerEntryPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [staffId, setStaffId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // A phone that is still signed in goes straight back to its scanner.
  useEffect(() => {
    try {
      const code = localStorage.getItem(LAST_KEY);
      if (code && localStorage.getItem(SESSION_PREFIX + code)) router.replace(`/scan/${code}`);
    } catch { /* nothing saved */ }
  }, [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${getApiBaseUrl()}/scanner/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, staffId }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || "Could not sign in");
      const { scanCode, ...session } = body;
      localStorage.setItem(SESSION_PREFIX + scanCode, JSON.stringify(session));
      localStorage.setItem(LAST_KEY, scanCode);
      router.push(`/scan/${scanCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-5 py-10 text-slate-100" style={{ background: "radial-gradient(60% 40% at 50% 0%, rgba(16,185,129,.2), transparent 70%), #0b0e1a" }}>
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-emerald-500/15 text-emerald-300"><ScanLine size={30} /></span>
          <h1 className="mt-4 text-2xl font-black tracking-tight">Ticket scanner</h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-400">Enter your name and the staff ID your organizer gave you.</p>
        </div>

        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-3xl border border-white/10 bg-[#12162a] p-5">
          <label className="grid gap-1.5 text-xs font-bold text-slate-400">
            Your name
            <input value={name} onChange={(e) => { setName(e.target.value); setError(""); }} autoComplete="name" placeholder="As your organizer added it" className={field} />
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-slate-400">
            Staff ID
            <input value={staffId} onChange={(e) => { setStaffId(e.target.value.toUpperCase()); setError(""); }} maxLength={10} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="5 characters" className={`${field} tracking-[0.3em] placeholder:tracking-normal`} />
          </label>
          {error && <p role="alert" className="text-xs font-semibold text-rose-300">{error}</p>}
          <button type="submit" disabled={busy || !name.trim() || !staffId.trim()} className="h-12 cursor-pointer rounded-xl bg-emerald-600 text-sm font-extrabold text-white transition hover:bg-emerald-500 disabled:opacity-50">
            {busy ? "Signing in…" : "Open scanner"}
          </button>
        </form>

        <Link href="/login" className="mt-5 block text-center text-xs font-bold text-slate-400 hover:text-slate-200">Back to sign in</Link>
      </div>
    </main>
  );
}
