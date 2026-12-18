"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, KeyRound, LogOut, QrCode, ScanLine, ShieldCheck, XCircle } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api";

type Session = { token: string; staff: { name: string; role: string }; organization: { name: string } };
type Result = { result: "ok" | "duplicate" | "invalid" | "wrong_event"; reason?: string; listing?: string; attendee?: { name: string; email: string }; categories?: { name: string; quantity: number }[]; tickets?: number; seats?: string[]; at?: string; by?: string };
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
} as const;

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

  const signOut = useCallback((message = "") => {
    window.localStorage.removeItem(KEY(code));
    setSession(null);
    setNotice(message);
  }, [code]);

  if (!ready) return <Shell><div /></Shell>;
  return (
    <Shell>
      {session ? (
        <Scanner session={session} onExpire={(m) => signOut(m)} onSignOut={() => signOut()} />
      ) : (
        <Login code={code} notice={notice} onDone={(s) => { window.localStorage.setItem(KEY(code), JSON.stringify(s)); setSession(s); setNotice(""); }} />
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
      <p style={{ margin: 0, textAlign: "center", fontSize: 12, color: THEME.muted, display: "flex", gap: 6, justifyContent: "center", alignItems: "center" }}><ShieldCheck size={14} /> This page can only check tickets in.</p>
    </div>
  );
}

function Scanner({ session, onExpire, onSignOut }: { session: Session; onExpire: (message: string) => void; onSignOut: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const lastCode = useRef({ value: "", at: 0 });
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState("");
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [admitted, setAdmitted] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [event, setEvent] = useState("");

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

  const submit = useCallback(async (value: string) => {
    const token = value.trim();
    if (!token) return;
    setBusy(true);
    try {
      const { body } = await call("/checkin", { method: "POST", body: JSON.stringify({ token }) });
      const r: Result = body.result ? body : { result: "invalid", reason: body.message || "Could not check this ticket" };
      setResult(r);
      if (r.result === "ok") { setAdmitted((n) => n + (r.tickets || 1)); loadStats(); }
      navigator.vibrate?.(r.result === "ok" ? 80 : [120, 60, 120]);
    } catch (err) {
      if ((err as Error).message !== "session") setResult({ result: "invalid", reason: "No connection. Check your internet and scan again." });
    } finally {
      setBusy(false);
    }
  }, [call, loadStats]);

  useEffect(() => {
    if (!scanning) return;
    let stop = false;
    let stream: MediaStream | undefined;
    let timer = 0;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
        if (stop || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const Native = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
        const native = Native ? new Native({ formats: ["qr_code"] }) : null;
        const jsQR = native ? null : (await import("jsqr")).default;
        const tick = async () => {
          const v = video.current;
          if (stop || !v) return;
          let raw = "";
          try {
            if (native) raw = (await native.detect(v))[0]?.rawValue || "";
            else if (jsQR && v.videoWidth) {
              const c = (canvas.current ||= document.createElement("canvas"));
              const w = 480;
              c.width = w;
              c.height = Math.round((v.videoHeight / v.videoWidth) * w);
              const ctx = c.getContext("2d", { willReadFrequently: true });
              ctx?.drawImage(v, 0, 0, c.width, c.height);
              const img = ctx?.getImageData(0, 0, c.width, c.height);
              raw = img ? jsQR(img.data, img.width, img.height)?.data || "" : "";
            }
          } catch { /* keep scanning */ }
          if (raw && !(raw === lastCode.current.value && Date.now() - lastCode.current.at < 4000)) {
            lastCode.current = { value: raw, at: Date.now() };
            setScanning(false);
            submit(raw);
            return;
          }
          timer = window.setTimeout(tick, 180);
        };
        tick();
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
        <button type="button" onClick={onSignOut} aria-label="Sign out" style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,.06)", border: `1px solid ${THEME.line}`, color: THEME.muted, cursor: "pointer" }}><LogOut size={17} /></button>
      </header>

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

      {res && result ? (
        <section style={{ borderRadius: 24, padding: 22, background: `${res.color}1f`, border: `2px solid ${res.color}`, display: "grid", gap: 14, justifyItems: "center", textAlign: "center" }}>
          <span style={{ display: "grid", placeItems: "center", width: 76, height: 76, borderRadius: 24, background: res.color, color: "#fff" }}><res.Icon size={42} /></span>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-.02em", color: res.color }}>{res.title}</div>
          {result.attendee && <div style={{ fontSize: 20, fontWeight: 800 }}>{result.attendee.name}<div style={{ fontSize: 12, fontWeight: 500, color: "#cbd5e1" }}>{result.attendee.email}</div></div>}
          {!!result.categories?.length && <div style={{ fontSize: 14, fontWeight: 700 }}>{result.categories.map((c) => `${c.name} ×${c.quantity}`).join(", ")}</div>}
          {result.listing && <div style={{ fontSize: 14, color: "#cbd5e1" }}>{result.listing}</div>}
          <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.5 }}>
            {result.result === "ok" ? `${result.tickets} ticket${(result.tickets || 1) > 1 ? "s" : ""}${result.seats?.length ? ` · ${result.seats.join(", ")}` : ""}` : result.reason}
            {result.result === "duplicate" && result.at && <><br />Scanned {new Date(result.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}{result.by ? ` by ${result.by}` : ""}</>}
          </div>
          <button className="sc-btn" type="button" onClick={() => { setResult(null); setCamError(""); setScanning(true); }}><Camera size={18} />Scan next ticket</button>
        </section>
      ) : (
        <section style={{ display: "grid", gap: 12 }}>
          <div style={{ position: "relative", aspectRatio: "1 / 1", borderRadius: 24, overflow: "hidden", background: "#070914", border: `1px solid ${THEME.line}`, display: "grid", placeItems: "center" }}>
            {scanning ? (
              <>
                <video ref={video} muted playsInline style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                <span className="sc-corner" style={{ top: 22, left: 22, borderRight: 0, borderBottom: 0, borderTopLeftRadius: 14 }} />
                <span className="sc-corner" style={{ top: 22, right: 22, borderLeft: 0, borderBottom: 0, borderTopRightRadius: 14 }} />
                <span className="sc-corner" style={{ bottom: 22, left: 22, borderRight: 0, borderTop: 0, borderBottomLeftRadius: 14 }} />
                <span className="sc-corner" style={{ bottom: 22, right: 22, borderLeft: 0, borderTop: 0, borderBottomRightRadius: 14 }} />
                <span className="sc-line" />
              </>
            ) : (
              <div style={{ display: "grid", justifyItems: "center", gap: 10, padding: 24, textAlign: "center" }}>
                <span style={{ display: "grid", placeItems: "center", width: 72, height: 72, borderRadius: 22, background: "rgba(99,102,241,.16)", color: "#a5b4fc" }}>{busy ? <ScanLine size={32} /> : <QrCode size={32} />}</span>
                <strong style={{ fontSize: 16 }}>{busy ? "Checking ticket…" : "Ready to scan"}</strong>
                <span style={{ fontSize: 13, color: THEME.muted, lineHeight: 1.5 }}>Start the camera and hold the ticket QR inside the frame.</span>
              </div>
            )}
          </div>
          {camError && <div role="alert" style={{ padding: "10px 14px", borderRadius: 12, background: "rgba(245,158,11,.12)", color: "#fcd34d", fontSize: 13, fontWeight: 600 }}>{camError}</div>}
          <button className={scanning ? "sc-btn sc-ghost" : "sc-btn"} type="button" disabled={busy} onClick={() => { setCamError(""); setScanning((v) => !v); }}>
            {scanning ? <><CameraOff size={18} />Stop camera</> : <><Camera size={18} />Start camera</>}
          </button>
          <form onSubmit={(e) => { e.preventDefault(); const v = manual; setManual(""); submit(v); }} style={{ display: "flex", gap: 8 }}>
            <input className="sc-input" aria-label="Ticket link or code" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Or paste the ticket link" style={{ flex: 1, minWidth: 0 }} />
            <button className="sc-btn sc-ghost" type="submit" disabled={busy || !manual.trim()} style={{ width: 96 }}>Check</button>
          </form>
        </section>
      )}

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
