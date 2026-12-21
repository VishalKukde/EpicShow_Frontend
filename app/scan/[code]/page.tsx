"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, KeyRound, LogOut, QrCode, RefreshCw, ScanLine, ShieldCheck, WifiOff, XCircle } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api";
import { InstallButton, PwaHead } from "@/components/pwa/Pwa";
import ScannerSplash from "@/components/pwa/ScannerSplash";
import { askLogout } from "@/store/logoutStore";
import { dropQueued, fingerprint, listQueue, loadPack, queueScan, savePack, tokenOf, type PackTicket, type QueuedScan } from "@/lib/offlineScan";

type Session = { token: string; staff: { name: string; role: string }; organization: { name: string } };
type Result = { result: "ok" | "duplicate" | "invalid" | "wrong_event" | "queued"; offline?: boolean; reason?: string; listing?: string; attendee?: { name: string; email: string }; categories?: { name: string; quantity: number }[]; tickets?: number; seats?: string[]; at?: string; by?: string };
type Stats = { listings: { id: string; title: string; tickets: number; checkedInTickets: number; categories: { key: string; name: string; sold: number; checkedIn: number }[] }[] };
type Entry = { id: string; scannedAt: string; listing: string; ticketCount: number; categories: { key: string; name: string; quantity: number }[]; attendee: { name: string; email: string } };
type Detector = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };

const KEY = (code: string) => `epicshow-scan:${code}`;

const THEME = {
  bg: "#0b0e1a",
  panel: "#12162a",
  line: "rgba(148,163,184,.16)",
  text: "#f1f5f9",
  muted: "#94a3b8",
  primary: "#6366f1",
  primaryStrong: "#4f46e5",
};

const RESULT = {
  ok: { Icon: CheckCircle2, color: "#10b981", title: "Admit entry" },
  duplicate: { Icon: AlertTriangle, color: "#f59e0b", title: "Already used" },
  invalid: { Icon: XCircle, color: "#ef4444", title: "Do not admit" },
  wrong_event: { Icon: XCircle, color: "#ef4444", title: "Wrong event" },
  queued: { Icon: WifiOff, color: "#f59e0b", title: "Saved offline" },
} as const;

type SyncIssue = { id: string; name: string; reason: string };

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb); };
};
const readOnline = () => navigator.onLine;

export default function ScannerPage() {
  const { code } = useParams<{ code: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");

  // The saved session only exists in the browser, so it is read after mount.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = window.localStorage.getItem(KEY(code));
      if (saved) setSession(JSON.parse(saved));
    } catch { /* ignore */ }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [code]);

  // The site adds its own Home Screen icon to every page; on the scanner that must be the scanner's icon.
  useEffect(() => {
    document.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-icon"]').forEach((l) => { l.href = "/icons/scanner-apple-touch.png"; });
  }, []);

  const signOut = useCallback((message = "") => {
    window.localStorage.removeItem(KEY(code));
    setSession(null);
    setNotice(message);
  }, [code]);

  if (!ready) return <Shell><div /></Shell>;
  return (
    <Shell>
      <PwaHead manifest={`/scan/${encodeURIComponent(code)}/manifest.webmanifest`} themeColor="#0b0e1a" appleIcon="/icons/scanner-apple-touch.png" appTitle="Scanner" />
      <ScannerSplash />
      {session ? (
        <Scanner session={session} onExpire={(m) => signOut(m)} onSignOut={() => signOut()} />
      ) : (
        <Login code={code} notice={notice} onDone={(s) => { window.localStorage.setItem(KEY(code), JSON.stringify(s)); window.localStorage.setItem("epicshow:last-scanner", code); setSession(s); setNotice(""); }} />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100dvh", background: `radial-gradient(70% 40% at 50% 0%, rgba(99,102,241,.22), transparent 70%), ${THEME.bg}`, color: THEME.text, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", display: "flex", justifyContent: "center" }}>
      <style>{`
        .sc-input{width:100%;box-sizing:border-box;height:52px;border-radius:14px;border:1px solid ${THEME.line};background:rgba(255,255,255,.04);color:${THEME.text};font-size:16px;font-weight:600;padding:0 16px;outline:none}
        .sc-input:focus{border-color:${THEME.primary};box-shadow:0 0 0 3px rgba(99,102,241,.25)}
        .sc-btn{height:52px;border-radius:14px;border:none;font-size:15px;font-weight:800;color:#fff;background:${THEME.primaryStrong};display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;width:100%}
        .sc-btn:disabled{opacity:.55}
        .sc-ghost{background:rgba(255,255,255,.06);border:1px solid ${THEME.line};color:${THEME.text}}
        .sc-corner{position:absolute;width:38px;height:38px;border:4px solid ${THEME.primary}}
        .sc-line{position:absolute;left:10%;right:10%;height:2px;background:linear-gradient(90deg,transparent,${THEME.primary},transparent);animation:scscan 2.2s ease-in-out infinite}
        @keyframes scscan{0%,100%{top:16%}50%{top:82%}}
        .sc-spin{animation:scspin 1s linear infinite}
        @keyframes scspin{to{transform:rotate(360deg)}}
      `}</style>
      <div style={{ width: "100%", maxWidth: 480, padding: "20px 18px 28px", display: "flex", flexDirection: "column" }}>{children}</div>
    </div>
  );
}

function Login({ code, notice, onDone }: { code: string; notice: string; onDone: (s: Session) => void }) {
  const [name, setName] = useState("");
  const [staffId, setStaffId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(notice);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${getApiBaseUrl()}/scanner/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, name, staffId }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || "Could not sign in");
      onDone(body as Session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
      <div style={{ textAlign: "center" }}>
        <span style={{ display: "inline-grid", placeItems: "center", width: 68, height: 68, borderRadius: 22, background: "rgba(99,102,241,.16)", color: "#a5b4fc", border: `1px solid ${THEME.line}` }}><QrCode size={32} /></span>
        <h1 style={{ margin: "18px 0 6px", fontSize: 26, fontWeight: 900, letterSpacing: "-.02em" }}>Entry scanner</h1>
        <p style={{ margin: 0, fontSize: 14, color: THEME.muted, lineHeight: 1.55 }}>Sign in with your name and the staff ID your organizer gave you.</p>
      </div>
      <form onSubmit={submit} style={{ display: "grid", gap: 14, padding: 20, borderRadius: 24, background: THEME.panel, border: `1px solid ${THEME.line}` }}>
        <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 700, color: THEME.muted }}>
          Your name
          <input className="sc-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="As registered with your organizer" required />
        </label>
        <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 700, color: THEME.muted }}>
          Staff ID
          <input className="sc-input" value={staffId} onChange={(e) => setStaffId(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="e.g. K7M2QX9A" style={{ letterSpacing: ".12em", fontFamily: "ui-monospace, monospace" }} required />
        </label>
        {error && <div role="alert" style={{ padding: "10px 14px", borderRadius: 12, background: "rgba(239,68,68,.12)", color: "#fca5a5", fontSize: 13, fontWeight: 600 }}>{error}</div>}
        <button className="sc-btn" type="submit" disabled={busy || !name.trim() || !staffId.trim()}><KeyRound size={18} />{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <div style={{ display: "grid", justifyItems: "center", gap: 8 }}><InstallButton dark /></div>
      <p style={{ margin: 0, textAlign: "center", fontSize: 12, color: THEME.muted, display: "flex", gap: 6, justifyContent: "center", alignItems: "center" }}><ShieldCheck size={14} /> This page can only check tickets in.</p>
    </div>
  );
}

function Scanner({ session, onExpire, onSignOut }: { session: Session; onExpire: (message: string) => void; onSignOut: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const lastCode = useRef({ value: "", at: 0 });
  // The camera starts on its own and stays on between scans: restarting it was the slowest part.
  const [scanning, setScanning] = useState(true);
  const lock = useRef(false);
  const autoNext = useRef(0);
  const [camError, setCamError] = useState("");
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [admitted, setAdmitted] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [event, setEvent] = useState("");
  const online = useSyncExternalStore(subscribeOnline, readOnline, () => true);
  // Offline scanning: a list of fingerprints for the assigned events, and scans waiting to be sent.
  const owner = `${session.organization.name}|${session.staff.name}`;
  const packMap = useRef<Map<string, PackTicket>>(new Map());
  const [packInfo, setPackInfo] = useState<{ count: number; at: string } | null>(null);
  const [queued, setQueued] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const syncLock = useRef(false);
  const [issues, setIssues] = useState<SyncIssue[]>([]);
  const [syncedOk, setSyncedOk] = useState(0);

  const call = useCallback(async (path: string, init?: RequestInit) => {
    const res = await fetch(`${getApiBaseUrl()}/scanner${path}`, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` } });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) { onExpire(body.message || "Your session ended. Sign in again."); throw new Error("session"); }
    return { status: res.status, body };
  }, [session.token, onExpire]);

  const loadStats = useCallback(async () => {
    try {
      const [st, en] = await Promise.all([call("/stats"), call(`/entries?limit=8${event ? `&listing=${event}` : ""}`)]);
      if (st.status === 200) setStats(st.body);
      if (en.status === 200) setEntries(en.body.entries);
    } catch { /* offline or signed out: keep what we have */ }
  }, [call, event]);
  useEffect(() => { loadStats(); }, [loadStats]);

  // The list of paid tickets for this phone's events, kept so tickets can be checked with no signal.
  const downloadPack = useCallback(async () => {
    try {
      const { status, body } = await call("/offline-pack");
      if (status !== 200) return;
      const pack = { key: "pack" as const, owner, generatedAt: body.generatedAt, listings: body.listings, tickets: body.tickets as PackTicket[] };
      packMap.current = new Map(pack.tickets.map((t) => [t.h, t]));
      await savePack(pack);
      setPackInfo({ count: pack.tickets.length, at: pack.generatedAt });
    } catch { /* offline or signed out: keep what we have */ }
  }, [call, owner]);

  // Sends the scans taken offline, in the order they were taken. The server answers each one, so a retry cannot double-count.
  const syncQueue = useCallback(async () => {
    if (syncLock.current || !navigator.onLine) return;
    const items = await listQueue();
    if (!items.length) return;
    syncLock.current = true;
    setSyncing(true);
    try {
      for (let i = 0; i < items.length; i += 100) {
        const chunk = items.slice(i, i + 100);
        const { status, body } = await call("/checkin/batch", { method: "POST", body: JSON.stringify({ scans: chunk.map(({ id, token, at }) => ({ id, token, at })) }) });
        if (status !== 200 || !Array.isArray(body.results)) break;
        const byId = new Map(chunk.map((c) => [c.id, c]));
        for (const r of body.results as (Result & { id: string })[]) {
          await dropQueued(r.id);
          if (r.result === "ok") setSyncedOk((n) => n + 1);
          else setIssues((list) => [...list, { id: r.id, name: byId.get(r.id)?.name || "Unknown ticket", reason: r.result === "duplicate" ? "Already checked in" : r.reason || "Not accepted" }]);
        }
      }
    } catch { /* still offline: the queue stays */ } finally {
      syncLock.current = false;
      setSyncing(false);
      setQueued((await listQueue()).length);
      loadStats();
    }
  }, [call, loadStats]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [stored, queue] = await Promise.all([loadPack(owner), listQueue()]);
      if (!active) return;
      if (stored) {
        packMap.current = new Map(stored.tickets.map((t) => [t.h, t]));
        queue.forEach((q) => { const t = packMap.current.get(q.fp); if (t) t.ci = true; });
        setPackInfo({ count: stored.tickets.length, at: stored.generatedAt });
      }
      setQueued(queue.length);
    })();
    return () => { active = false; };
  }, [owner]);

  // Back online: send what was queued, then refresh the list.
  useEffect(() => {
    if (online) { syncQueue().then(downloadPack); }
  }, [online, syncQueue, downloadPack]);

  const dismiss = useCallback(() => {
    window.clearTimeout(autoNext.current);
    setResult(null);
    lock.current = false;
  }, []);

  // No signal: check against the downloaded list, or save the scan to be checked later.
  const scanOffline = useCallback(async (raw: string) => {
    const token = tokenOf(raw);
    const fp = await fingerprint(token);
    const known = packMap.current.get(fp);
    const hasPack = packMap.current.size > 0;
    let r: Result;
    if (known?.ci) {
      r = { result: "duplicate", reason: "Already checked in (on this phone or before going offline)", attendee: { name: known.n, email: "" }, offline: true };
    } else if (hasPack && !known) {
      r = { result: "invalid", reason: "Not a valid ticket for your events", offline: true };
    } else {
      const entry: QueuedScan = { id: crypto.randomUUID(), token, at: new Date().toISOString(), fp, name: known?.n || "Unverified ticket", verified: Boolean(known) };
      await queueScan(entry);
      if (known) known.ci = true;
      setQueued((n) => n + 1);
      r = known
        ? { result: "ok", offline: true, attendee: { name: known.n, email: "" }, categories: known.c ? [{ name: known.c, quantity: 1 }] : [], tickets: known.t }
        : { result: "queued", reason: "No signal and no offline list yet. This ticket will be checked when you are back online." };
    }
    setResult(r);
    navigator.vibrate?.(r.result === "ok" ? 60 : [120, 60, 120]);
    if (r.result === "ok") {
      setAdmitted((n) => n + (r.tickets || 1));
      window.clearTimeout(autoNext.current);
      autoNext.current = window.setTimeout(dismiss, 1600);
    }
  }, [dismiss]);

  const submit = useCallback(async (value: string) => {
    const token = value.trim();
    if (!token) return;
    lock.current = true; // ignore the camera until this scan is dealt with
    setBusy(true);
    try {
      if (!navigator.onLine) { await scanOffline(token); return; }
      const { body } = await call("/checkin", { method: "POST", body: JSON.stringify({ token }) });
      const r: Result = body.result ? body : { result: "invalid", reason: body.message || "Could not check this ticket" };
      setResult(r);
      navigator.vibrate?.(r.result === "ok" ? 60 : [120, 60, 120]);
      if (r.result === "ok") {
        setAdmitted((n) => n + (r.tickets || 1));
        loadStats();
        // A good scan clears itself so the next person can be scanned straight away.
        window.clearTimeout(autoNext.current);
        autoNext.current = window.setTimeout(dismiss, 1600);
      }
    } catch (err) {
      if ((err as Error).message !== "session") await scanOffline(token).catch(() => setResult({ result: "invalid", reason: "Could not check this ticket. Try again." }));
      else lock.current = false;
    } finally {
      setBusy(false);
    }
  }, [call, loadStats, dismiss, scanOffline]);

  useEffect(() => {
    if (!scanning) return;
    let stop = false;
    let stream: MediaStream | undefined;
    let timer = 0;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
        if (stop || !video.current) return;
        // Ask for continuous autofocus where the phone supports it; harmless elsewhere.
        await stream.getVideoTracks()[0]?.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => undefined);
        video.current.srcObject = stream;
        await video.current.play();
        const Native = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
        const native = Native ? new Native({ formats: ["qr_code"] }) : null;
        const jsQR = native ? null : (await import("jsqr")).default;
        const size = 360;
        const c = (canvas.current ||= document.createElement("canvas"));
        c.width = size;
        c.height = size;
        const ctx = c.getContext("2d", { willReadFrequently: true });

        const next = () => {
          const v = video.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }) | null;
          if (stop || !v) return;
          if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick);
          else timer = window.setTimeout(tick, 40);
        };
        const tick = async () => {
          const v = video.current;
          if (stop || !v) return;
          if (lock.current || !v.videoWidth) return next();
          let raw = "";
          try {
            if (native) raw = (await native.detect(v))[0]?.rawValue || "";
            else if (jsQR && ctx) {
              // Decode only the middle of the picture, where the code sits: far fewer pixels, much quicker.
              const side = Math.min(v.videoWidth, v.videoHeight) * 0.8;
              ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, size, size);
              const img = ctx.getImageData(0, 0, size, size);
              raw = jsQR(img.data, size, size, { inversionAttempts: "dontInvert" })?.data || "";
            }
          } catch { /* keep scanning */ }
          if (raw && !(raw === lastCode.current.value && Date.now() - lastCode.current.at < 3000)) {
            lastCode.current = { value: raw, at: Date.now() };
            submit(raw);
          }
          next();
        };
        next();
      } catch {
        setCamError(window.isSecureContext ? "Camera access was blocked. Allow the camera in your browser settings, or enter the code manually." : "The camera needs a secure (https) connection. Enter the code manually instead.");
        setScanning(false);
      }
    })();
    return () => {
      stop = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning, submit]);

  const total = stats?.listings.reduce((t, l) => ({ tickets: t.tickets + l.tickets, checked: t.checked + l.checkedInTickets }), { tickets: 0, checked: 0 });
  const res = result ? RESULT[result.result] || RESULT.invalid : null;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 12, background: "rgba(99,102,241,.16)", color: "#a5b4fc" }}><ScanLine size={20} /></span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.organization.name}</div>
          <div style={{ fontSize: 12, color: THEME.muted }}>{session.staff.name} · Entry scanner</div>
        </div>
        <button type="button" onClick={() => askLogout({ title: "Sign out?", message: "You will need your name and staff ID to sign in again. Scans waiting to sync stay on this phone.", onConfirm: onSignOut })} aria-label="Sign out" style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,.06)", border: `1px solid ${THEME.line}`, color: THEME.muted, cursor: "pointer" }}><LogOut size={17} /></button>
      </header>

      {(!online || queued > 0 || issues.length > 0 || packInfo) && (
        <section style={{ padding: "12px 14px", borderRadius: 16, display: "grid", gap: 8, background: online ? THEME.panel : "rgba(245,158,11,.1)", border: `1px solid ${online ? THEME.line : "rgba(245,158,11,.4)"}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 10, background: online ? "rgba(16,185,129,.16)" : "rgba(245,158,11,.2)", color: online ? "#34d399" : "#fbbf24" }}>{online ? <ShieldCheck size={16} /> : <WifiOff size={16} />}</span>
            <div style={{ minWidth: 0, flex: 1, fontSize: 13, fontWeight: 700 }}>
              {!online ? "You are offline. Scans are saved and checked when the signal returns." : queued ? `${queued} scan${queued === 1 ? "" : "s"} waiting to sync` : "Online"}
              {packInfo && <div style={{ fontSize: 11.5, fontWeight: 500, color: THEME.muted }}>Offline list: {packInfo.count} ticket{packInfo.count === 1 ? "" : "s"} · updated {new Date(packInfo.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</div>}
              {!packInfo && <div style={{ fontSize: 11.5, fontWeight: 500, color: THEME.muted }}>{online ? "Downloading the offline ticket list…" : "No offline list on this phone yet. Scans will be checked later."}</div>}
            </div>
            {online && (
              <button type="button" onClick={() => { void syncQueue().then(downloadPack); }} disabled={syncing} aria-label="Sync now" style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 34, padding: "0 12px", borderRadius: 10, border: `1px solid ${THEME.line}`, background: "rgba(255,255,255,.06)", color: THEME.text, fontSize: 12, fontWeight: 700, cursor: "pointer" }}><RefreshCw size={13} className={syncing ? "sc-spin" : ""} />{syncing ? "Syncing" : "Sync"}</button>
            )}
          </div>
          {(syncedOk > 0 || issues.length > 0) && (
            <div style={{ borderTop: `1px solid ${THEME.line}`, paddingTop: 8, display: "grid", gap: 6, fontSize: 12.5 }}>
              {syncedOk > 0 && <div style={{ color: "#34d399", fontWeight: 700 }}>{syncedOk} offline scan{syncedOk === 1 ? "" : "s"} synced</div>}
              {issues.map((i) => <div key={i.id} style={{ color: "#fca5a5" }}><strong>{i.name}</strong>: {i.reason}</div>)}
              <button type="button" onClick={() => { setIssues([]); setSyncedOk(0); }} style={{ justifySelf: "start", background: "none", border: 0, color: THEME.muted, fontSize: 12, fontWeight: 700, cursor: "pointer", padding: 0 }}>Dismiss</button>
            </div>
          )}
        </section>
      )}

      {stats && (
        <section style={{ padding: "14px 16px", borderRadius: 18, background: "linear-gradient(135deg, rgba(99,102,241,.22), rgba(99,102,241,.08))", border: `1px solid rgba(129,140,248,.35)` }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".12em", textTransform: "uppercase", color: "#a5b4fc" }}>{stats.listings.length > 1 ? "Scanning for these events" : "Scanning for"}</div>
          {stats.listings.length ? (
            <div style={{ display: "grid", gap: 4, marginTop: 6 }}>
              {stats.listings.map((l) => <div key={l.id} style={{ fontSize: stats.listings.length > 1 ? 15 : 20, fontWeight: 800, lineHeight: 1.25, letterSpacing: "-.01em" }}>{l.title}</div>)}
            </div>
          ) : (
            <div style={{ marginTop: 6, fontSize: 14, color: "#fcd34d", fontWeight: 600 }}>No events are assigned to you yet. Ask your organizer.</div>
          )}
        </section>
      )}

      <section style={{ display: "grid", gap: 12 }}>
        <div style={{ position: "relative", aspectRatio: "1 / 1", borderRadius: 24, overflow: "hidden", background: "#070914", border: `1px solid ${THEME.line}`, display: "grid", placeItems: "center" }}>
          {scanning ? (
            <>
              <video ref={video} muted playsInline style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              <span className="sc-corner" style={{ top: 22, left: 22, borderRight: 0, borderBottom: 0, borderTopLeftRadius: 14 }} />
              <span className="sc-corner" style={{ top: 22, right: 22, borderLeft: 0, borderBottom: 0, borderTopRightRadius: 14 }} />
              <span className="sc-corner" style={{ bottom: 22, left: 22, borderRight: 0, borderTop: 0, borderBottomLeftRadius: 14 }} />
              <span className="sc-corner" style={{ bottom: 22, right: 22, borderLeft: 0, borderTop: 0, borderBottomRightRadius: 14 }} />
              {!result && <span className="sc-line" />}
            </>
          ) : (
            <div style={{ display: "grid", justifyItems: "center", gap: 10, padding: 24, textAlign: "center" }}>
              <span style={{ display: "grid", placeItems: "center", width: 72, height: 72, borderRadius: 22, background: "rgba(99,102,241,.16)", color: "#a5b4fc" }}><QrCode size={32} /></span>
              <strong style={{ fontSize: 16 }}>Camera is off</strong>
              <span style={{ fontSize: 13, color: THEME.muted, lineHeight: 1.5 }}>Start the camera to scan, or paste a ticket link below.</span>
            </div>
          )}

          {busy && !result && (
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 14, display: "flex", justifyContent: "center" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 999, background: "rgba(15,23,42,.92)", border: `1px solid ${THEME.line}`, fontSize: 14, fontWeight: 700 }}><ScanLine size={16} />Checking ticket…</span>
            </div>
          )}

          {res && result && (
            <div onClick={dismiss} style={{ position: "absolute", inset: 0, display: "grid", alignContent: "center", justifyItems: "center", gap: 8, padding: 18, textAlign: "center", background: `color-mix(in srgb, ${res.color} 26%, #070914 94%)`, outline: `3px solid ${res.color}`, outlineOffset: -3, overflowY: "auto" }}>
              <span style={{ display: "grid", placeItems: "center", width: 60, height: 60, borderRadius: 20, background: res.color, color: "#fff" }}><res.Icon size={34} /></span>
              <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-.02em", color: res.color }}>{res.title}{result.offline && result.result === "ok" ? " (offline)" : ""}</div>
              {result.attendee && <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.2 }}>{result.attendee.name}<div style={{ fontSize: 12, fontWeight: 500, color: "#cbd5e1" }}>{result.attendee.email}</div></div>}
              {!!result.categories?.length && <div style={{ fontSize: 14, fontWeight: 700 }}>{result.categories.map((c) => `${c.name} ×${c.quantity}`).join(", ")}</div>}
              <div style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.45 }}>
                {result.result === "queued" ? result.reason : result.result === "ok" ? `${result.tickets} ticket${(result.tickets || 1) > 1 ? "s" : ""}${result.seats?.length ? ` · ${result.seats.join(", ")}` : ""}` : result.reason}
                {result.result === "duplicate" && result.at && <><br />Scanned {new Date(result.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}{result.by ? ` by ${result.by}` : ""}</>}
              </div>
              <div style={{ marginTop: 4, fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>{result.result === "ok" ? "Tap to scan the next ticket" : "Tap to scan again"}</div>
            </div>
          )}
        </div>
        {camError && <div role="alert" style={{ padding: "10px 14px", borderRadius: 12, background: "rgba(245,158,11,.12)", color: "#fcd34d", fontSize: 13, fontWeight: 600 }}>{camError}</div>}
        <button className={scanning ? "sc-btn sc-ghost" : "sc-btn"} type="button" onClick={() => { setCamError(""); dismiss(); setScanning((v) => !v); }}>
          {scanning ? <><CameraOff size={18} />Stop camera</> : <><Camera size={18} />Start camera</>}
        </button>
        <form onSubmit={(e) => { e.preventDefault(); const v = manual; setManual(""); submit(v); }} style={{ display: "flex", gap: 8 }}>
          <input className="sc-input" aria-label="Ticket link or code" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Or paste the ticket link" style={{ flex: 1, minWidth: 0 }} />
          <button className="sc-btn sc-ghost" type="submit" disabled={busy || !manual.trim()} style={{ width: 96 }}>Check</button>
        </form>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div style={{ padding: 16, borderRadius: 18, background: THEME.panel, border: `1px solid ${THEME.line}` }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase", color: THEME.muted }}>This session</div>
          <div style={{ marginTop: 4, fontSize: 26, fontWeight: 900 }}>{admitted}</div>
          <div style={{ fontSize: 12, color: THEME.muted }}>admitted</div>
        </div>
        <div style={{ padding: 16, borderRadius: 18, background: THEME.panel, border: `1px solid ${THEME.line}` }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase", color: THEME.muted }}>All entries</div>
          <div style={{ marginTop: 4, fontSize: 26, fontWeight: 900 }}>{total ? total.checked : "–"}<span style={{ fontSize: 14, fontWeight: 700, color: THEME.muted }}>{total ? ` / ${total.tickets}` : ""}</span></div>
          <div style={{ fontSize: 12, color: THEME.muted }}>tickets checked in</div>
        </div>
      </section>

      {!!stats?.listings.length && (
        <section style={{ padding: 16, borderRadius: 18, background: THEME.panel, border: `1px solid ${THEME.line}`, display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <strong style={{ fontSize: 14, flex: 1 }}>Entries by category</strong>
            {stats.listings.length > 1 && (
              <select aria-label="Event" value={event} onChange={(e) => setEvent(e.target.value)} className="sc-input" style={{ height: 38, width: "auto", maxWidth: 190, fontSize: 13, padding: "0 10px" }}>
                <option value="">All events</option>
                {stats.listings.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
            )}
          </div>
          {stats.listings.filter((l) => !event || l.id === event).map((l) => (
            <div key={l.id} style={{ display: "grid", gap: 8 }}>
              {(stats.listings.length > 1 && !event) && <div style={{ fontSize: 12, fontWeight: 700, color: THEME.muted }}>{l.title}</div>}
              {l.categories.map((c) => {
                const pct = c.sold ? Math.round((c.checkedIn / c.sold) * 100) : 0;
                return (
                  <div key={c.key} style={{ display: "grid", gap: 5 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}><span>{c.name}</span><span style={{ color: THEME.muted }}>{c.checkedIn} / {c.sold}</span></div>
                    <div style={{ height: 6, borderRadius: 99, background: "rgba(255,255,255,.08)", overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: `${pct}%`, background: THEME.primary, borderRadius: 99 }} /></div>
                  </div>
                );
              })}
              {!l.categories.length && <span style={{ fontSize: 12, color: THEME.muted }}>No tickets sold yet.</span>}
            </div>
          ))}
        </section>
      )}

      <section style={{ padding: 16, borderRadius: 18, background: THEME.panel, border: `1px solid ${THEME.line}`, display: "grid", gap: 10 }}>
        <strong style={{ fontSize: 14 }}>Recent entries</strong>
        {!entries.length && <span style={{ fontSize: 13, color: THEME.muted }}>No one has been checked in yet.</span>}
        {entries.map((e) => (
          <div key={e.id} style={{ display: "flex", gap: 12, alignItems: "center", paddingTop: 10, borderTop: `1px solid ${THEME.line}` }}>
            <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 38, height: 38, borderRadius: 12, background: "rgba(16,185,129,.16)", color: "#34d399" }}><CheckCircle2 size={19} /></span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.attendee.name}</div>
              <div style={{ fontSize: 12, color: THEME.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.categories.map((c) => `${c.name} ×${c.quantity}`).join(", ")} · {e.listing}</div>
            </div>
            <span style={{ flexShrink: 0, fontSize: 12, color: THEME.muted }}>{new Date(e.scannedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
