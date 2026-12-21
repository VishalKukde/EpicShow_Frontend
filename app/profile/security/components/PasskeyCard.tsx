"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Fingerprint, Trash2 } from "lucide-react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { addPasskey, listPasskeys, passkeyError, removePasskey, type SavedPasskey } from "@/lib/passkey";
import { toast } from "@/lib/toast";

const never = () => () => {};

export default function PasskeyCard({ dark }: { dark: boolean }) {
  const supported = useSyncExternalStore(never, browserSupportsWebAuthn, () => false);
  const [passkeys, setPasskeys] = useState<SavedPasskey[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listPasskeys().then((d) => active && setPasskeys(d.passkeys)).catch(() => active && setPasskeys([]));
    return () => { active = false; };
  }, []);

  const reload = async () => setPasskeys((await listPasskeys()).passkeys);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await addPasskey(password);
      setAdding(false);
      setPassword("");
      await reload();
      toast.success("Done. You can now sign in with your fingerprint or face.");
    } catch (error) {
      toast.error(passkeyError(error));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await removePasskey(id);
      await reload();
      toast.success("Passkey removed.");
    } catch (error) {
      toast.error(passkeyError(error));
    }
  };

  const soft = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <section className={`rounded-3xl border p-5 ${dark ? "border-zinc-800 bg-zinc-900" : "border-slate-200 bg-white"}`}>
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500"><Fingerprint className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h3 className={`text-sm font-bold ${dark ? "text-zinc-100" : "text-slate-900"}`}>Fingerprint or face sign-in</h3>
          <p className={`mt-0.5 text-xs ${soft}`}>Sign in on this device without typing your password. Your fingerprint never leaves the device.</p>
        </div>
      </div>

      {passkeys === null && <div className="skeleton mt-4 h-12 rounded-2xl" />}
      {passkeys?.map((p) => (
        <div key={p.id} className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-500/10 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm font-semibold ${dark ? "text-zinc-100" : "text-slate-900"}`}>{p.name}</p>
            <p className={`text-[11px] ${soft}`}>Added {new Date(p.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
          </div>
          <button type="button" onClick={() => remove(p.id)} aria-label={`Remove passkey ${p.name}`} className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-rose-500 hover:bg-rose-500/10"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}

      {!supported ? (
        <p className={`mt-3 text-xs ${soft}`}>This browser does not support passkeys.</p>
      ) : adding ? (
        <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
          <input type="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" aria-label="Your password" className={`min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2.5 text-base sm:text-sm ${dark ? "border-zinc-700 text-zinc-100" : "border-slate-300 text-slate-900"}`} />
          <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{busy ? "Waiting…" : "Continue"}</button>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-3 w-full cursor-pointer rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white">Set up on this device</button>
      )}
    </section>
  );
}
