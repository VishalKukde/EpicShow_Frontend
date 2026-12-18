"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, QrCode, ScanLine, XCircle } from "lucide-react";
import { apiDownload } from "@/lib/api";
import { Badge, Btn, Empty, Field, Modal, Notice, Pager, Spinner, card, errorText, fmtDate, inr, input, td, th } from "@/components/marketplace/ui";
import { useOrganizer } from "./OrganizerContext";
import { useOrgLoad } from "./useOrgLoad";

type Booking = {
  id: string;
  listing: string;
  date: string;
  slot: string;
  status: string;
  amount: number;
  ticketCount: number;
  tickets: { name: string; quantity: number }[];
  createdAt: string;
  checkedIn: boolean;
  attendee?: { name: string; email: string };
};

/** Orders & Bookings, Attendees & Customers, and Reports share one filtered, paged list. */
export function BookingsPanel({ mode }: { mode: "bookings" | "attendees" | "reports" }) {
  const { orgFetch, can, active } = useOrganizer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [listing, setListing] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [refunding, setRefunding] = useState<Booking | null>(null);
  const [reason, setReason] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundError, setRefundError] = useState("");

  const listings = useOrgLoad<{ listings: { _id: string; title: string }[] }>("/organizer/listings?limit=50");
  const filters = new URLSearchParams();
  if (q.trim()) filters.set("q", q.trim());
  if (status) filters.set("status", status);
  if (listing) filters.set("listing", listing);
  if (date) filters.set("date", date);
  const { data, error, loading, reload } = useOrgLoad<{ bookings: Booking[]; total: number; pages: number }>(`/organizer/bookings?${new URLSearchParams({ page: String(page), limit: "20" })}&${filters}`);

  async function exportCsv() {
    setExporting(true);
    setExportError("");
    try {
      const { blob } = await apiDownload(`/organizer/bookings/export?${filters}`, { headers: { "x-organization-id": active?.organization.id || "" }, notifyOnError: false });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bookings.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(errorText(err));
    } finally {
      setExporting(false);
    }
  }
  async function refund() {
    if (!refunding) return;
    setRefundBusy(true);
    setRefundError("");
    try {
      await orgFetch(`/organizer/bookings/${refunding.id}/refund`, { method: "POST", notifyOnError: false, body: JSON.stringify({ reason }) });
      setRefunding(null);
      setReason("");
      reload();
    } catch (err) {
      setRefundError(errorText(err));
    } finally {
      setRefundBusy(false);
    }
  }

  const title = mode === "bookings" ? "Orders & bookings" : mode === "attendees" ? "Attendees & customers" : "Reports & export";
  const showAttendees = can("attendee.view");
  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>{title}</h1>
      {mode === "reports" && <Notice tone="blue">Export the bookings that match the filters below as a CSV. Attendee names and masked emails are included only if your role can view attendees.</Notice>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input aria-label="Search" style={{ ...input, maxWidth: 260 }} placeholder="Booking ID or ticket code" value={q} onChange={(e) => reset(setQ)(e.target.value)} />
        <select aria-label="Listing" style={{ ...input, maxWidth: 220 }} value={listing} onChange={(e) => reset(setListing)(e.target.value)}>
          <option value="">All listings</option>
          {listings.data?.listings.map((l) => <option key={l._id} value={l._id}>{l.title}</option>)}
        </select>
        <select aria-label="Status" style={{ ...input, maxWidth: 150 }} value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
          <option value="">Paid & cancelled</option>
          {["paid", "cancelled", "pending", "expired", "failed"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input aria-label="Show date" type="date" style={{ ...input, maxWidth: 160 }} value={date} onChange={(e) => reset(setDate)(e.target.value)} />
        {can("report.export") && <Btn variant="primary" busy={exporting} onClick={exportCsv}>Export CSV</Btn>}
      </div>
      {exportError && <Notice>{exportError}</Notice>}
      {error && <Notice>{error}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !data?.bookings.length ? <Empty>No bookings match.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Booking", "Listing", "Show", ...(showAttendees ? ["Attendee"] : []), "Tickets", "Amount", "Status", "Entry", ...(mode === "bookings" && can("refund.manage") ? [""] : [])].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.bookings.map((b) => (
                <tr key={b.id}>
                  <td style={{ ...td, fontFamily: "monospace", fontSize: 11.5 }}>{b.id.slice(-8)}<div style={{ fontFamily: "inherit", color: "var(--admin-text-muted)" }}>{fmtDate(b.createdAt)}</div></td>
                  <td style={{ ...td, fontWeight: 700 }}>{b.listing}</td>
                  <td style={td}>{b.date} {b.slot}</td>
                  {showAttendees && <td style={td}>{b.attendee?.name}<div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{b.attendee?.email}</div></td>}
                  <td style={td}>{b.tickets.length ? b.tickets.map((t) => `${t.quantity}× ${t.name}`).join(", ") : b.ticketCount}</td>
                  <td style={td}>{inr(b.amount)}</td>
                  <td style={td}><Badge status={b.status} /></td>
                  <td style={td}>{b.checkedIn ? <Badge tone="green">Checked in</Badge> : b.status === "paid" ? <Badge tone="grey">Not yet</Badge> : "—"}</td>
                  {mode === "bookings" && can("refund.manage") && <td style={td}>{b.status === "paid" && !b.checkedIn && <Btn variant="danger" onClick={() => { setRefunding(b); setReason(""); setRefundError(""); }}>Refund</Btn>}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} pages={data.pages} onPage={setPage} />}
      </div>
      {refunding && (
        <Modal title="Cancel and refund this booking?" onClose={() => setRefunding(null)}>
          <p style={{ margin: "0 0 10px", fontSize: 13, color: "var(--admin-text)" }}>
            {inr(refunding.amount)} will go back to the buyer&apos;s EpicShow wallet and their tickets will stop working. This can&apos;t be undone.
          </p>
          <Field label="Reason (the buyer will see this)">
            <textarea style={{ ...input, minHeight: 70, height: "auto", padding: 10 }} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Duplicate purchase" />
          </Field>
          {refundError && <div style={{ marginTop: 10 }}><Notice>{refundError}</Notice></div>}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
            <Btn onClick={() => setRefunding(null)}>Keep booking</Btn>
            <Btn variant="danger" busy={refundBusy} onClick={refund} disabled={reason.trim().length < 3}>Refund {inr(refunding.amount)}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

type Inventory = {
  listings: { id: string; title: string; startDateTime: string; lifecycle: string; capacity: number; sold: number; remaining: number; tiers: { key: string; name: string; price: number; capacity: number; sold: number; remaining: number; low: boolean; soldOut: boolean }[] }[];
  alerts: { listingId: string; listing: string; tier: string; remaining: number; soldOut: boolean }[];
};

export function InventoryPanel() {
  const { data, error, loading } = useOrgLoad<Inventory>("/organizer/inventory");
  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Tickets & inventory</h1>
      <p style={{ margin: 0, color: "var(--admin-text-secondary)", fontSize: 12.5, fontWeight: 600 }}>Sold counts come from paid bookings, so a cancellation frees its tickets automatically. Change capacity or prices from the listing&apos;s edit screen.</p>
      {error && <Notice>{error}</Notice>}
      {data?.alerts.map((a) => <Notice key={`${a.listingId}${a.tier}`} tone={a.soldOut ? "red" : "amber"}>{a.listing} · {a.tier}: {a.soldOut ? "sold out" : `only ${a.remaining} left`}</Notice>)}
      {loading && !data ? <Spinner /> : !data?.listings.length ? <Empty>Inventory appears here once a listing is live.</Empty> : data.listings.map((l) => (
        <section key={l.id} style={{ ...card, padding: 14, overflowX: "auto" }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
            <strong style={{ color: "var(--admin-text)" }}>{l.title}</strong><Badge status={l.lifecycle} />
            <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 700, color: "var(--admin-text-secondary)" }}>{l.sold} sold · {l.remaining} left · {l.capacity} capacity</span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Category", "Price", "Capacity", "Sold", "Remaining", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {l.tiers.map((t) => (
                <tr key={t.key}>
                  <td style={{ ...td, fontWeight: 700 }}>{t.name}</td><td style={td}>{inr(t.price)}</td><td style={td}>{t.capacity}</td><td style={td}>{t.sold}</td><td style={td}>{t.remaining}</td>
                  <td style={td}>{t.soldOut ? <Badge tone="red">Sold out</Badge> : t.low ? <Badge tone="amber">Low</Badge> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

type ScanResult = { result: "ok" | "duplicate" | "invalid" | "wrong_event"; reason?: string; listing?: string; attendee?: { name: string; email: string }; categories?: { name: string; quantity: number }[]; tickets?: number; seats?: string[]; at?: string; by?: string };
type BarcodeDetectorLike = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export function CheckInPanel() {
  const { orgFetch, can, active } = useOrganizer();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stats = useOrgLoad<{ listings: { id: string; title: string; bookings: number; tickets: number; checkedInBookings: number; checkedInTickets: number; categories: { key: string; name: string; sold: number; checkedIn: number }[] }[] }>("/organizer/checkin/stats");
  const [ev, setEv] = useState("");
  const [cat, setCat] = useState("");
  const [qText, setQText] = useState("");
  const [qApplied, setQApplied] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const entryQuery = `${ev ? `&listing=${ev}` : ""}${cat ? `&category=${encodeURIComponent(cat)}` : ""}${qApplied ? `&q=${encodeURIComponent(qApplied)}` : ""}`;
  const entries = useOrgLoad<{ total: number; entries: { id: string; scannedAt: string; scannedBy: string; listing: string; ticketCount: number; seats: string[]; categories: { key: string; name: string; quantity: number }[]; attendee: { name: string; email: string } }[] }>(`/organizer/checkin/entries?page=${page}&limit=15${entryQuery}`);
  const supported = typeof window !== "undefined" && "BarcodeDetector" in window;

  async function submit(value: string) {
    if (!value.trim() || busy) return;
    setBusy(true);
    try {
      const res = await orgFetch<ScanResult>("/organizer/checkin", { method: "POST", notifyOnError: false, body: JSON.stringify({ token: value.trim() }) });
      setLast(res);
      setToken("");
      stats.reload();
      entries.reload();
    } catch (err) {
      // The API answers 4xx with a reason; apiFetch surfaces it as the message.
      setLast({ result: "invalid", reason: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!scanning) return;
    let stop = false;
    let stream: MediaStream | undefined;
    const Detector = (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
    const detector = new Detector({ formats: ["qr_code"] });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(async (s) => {
      stream = s;
      if (!video.current) return;
      video.current.srcObject = s;
      await video.current.play();
      const tick = async () => {
        if (stop || !video.current) return;
        const codes = await detector.detect(video.current).catch(() => []);
        if (codes[0]) {
          setScanning(false);
          submit(codes[0].rawValue);
          return;
        }
        window.setTimeout(tick, 350);
      };
      tick();
    }).catch(() => setScanning(false));
    return () => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit only reads current state via closures of the latest render
  }, [scanning]);

  const rows = stats.data?.listings || [];
  const totals = rows.reduce((t, l) => ({ tickets: t.tickets + l.tickets, checked: t.checked + l.checkedInTickets }), { tickets: 0, checked: 0 });
  const R = {
    ok: { Icon: CheckCircle2, color: "var(--status-paid)", bg: "var(--status-paid-bg)", title: "Admit entry" },
    duplicate: { Icon: AlertTriangle, color: "var(--status-pending)", bg: "var(--status-pending-bg)", title: "Already used" },
    invalid: { Icon: XCircle, color: "var(--status-failed)", bg: "var(--status-failed-bg)", title: "Do not admit" },
  } as const;
  const res = last ? R[last.result as keyof typeof R] || R.invalid : null;

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <style>{`
        .ci-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
        @media(max-width:960px){.ci-grid{grid-template-columns:1fr}}
        .ci-frame{position:relative;aspect-ratio:16/9;max-height:230px;width:100%;border-radius:14px;background:#0b1020;overflow:hidden;display:grid;place-items:center}
        .ci-frame video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
        .ci-corner{position:absolute;width:24px;height:24px;border:3px solid var(--admin-primary);opacity:.95}
        .ci-line{position:absolute;left:12%;right:12%;height:2px;background:linear-gradient(90deg,transparent,var(--admin-primary),transparent);animation:ciscan 2.2s ease-in-out infinite}
        @keyframes ciscan{0%,100%{top:18%}50%{top:80%}}
        .ci-input{height:38px!important;border-radius:10px!important;font-size:12.5px!important;padding:0 12px!important}
        .ci-bar{height:6px;border-radius:99px;background:var(--admin-soft);overflow:hidden}.ci-bar>i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--admin-primary),var(--admin-secondary))}
      `}</style>

      <div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>QR check-in</h1>
        <p style={{ margin: "4px 0 0", fontSize: 12.5, fontWeight: 600, color: "var(--admin-text-secondary)" }}>Every scan is verified on our servers. A ticket works once, and only for listings assigned to you.</p>
      </div>

      <div className="ci-grid">
        <section style={{ ...card, padding: 16, borderRadius: 16, display: "grid", gap: 12 }}>
          <div className="ci-frame">
            {scanning ? (
              <>
                <video ref={video} muted playsInline />
                <span className="ci-corner" style={{ top: 18, left: 18, borderRight: 0, borderBottom: 0, borderTopLeftRadius: 12 }} />
                <span className="ci-corner" style={{ top: 18, right: 18, borderLeft: 0, borderBottom: 0, borderTopRightRadius: 12 }} />
                <span className="ci-corner" style={{ bottom: 18, left: 18, borderRight: 0, borderTop: 0, borderBottomLeftRadius: 12 }} />
                <span className="ci-corner" style={{ bottom: 18, right: 18, borderLeft: 0, borderTop: 0, borderBottomRightRadius: 12 }} />
                <span className="ci-line" />
              </>
            ) : (
              <div style={{ display: "grid", justifyItems: "center", gap: 6, padding: 14, textAlign: "center", color: "#cbd5e1" }}>
                <span style={{ display: "grid", placeItems: "center", width: 46, height: 46, borderRadius: 14, background: "rgba(129,140,248,.16)", color: "#a5b4fc" }}><QrCode size={22} /></span>
                <strong style={{ fontSize: 13, color: "#f1f5f9" }}>{supported ? "Ready to scan" : "Camera scanning is not supported here"}</strong>
                <span style={{ fontSize: 11.5, maxWidth: 260, lineHeight: 1.45 }}>{supported ? "Start the camera and hold the ticket QR inside the frame." : "Use a barcode scanner or paste the ticket link below."}</span>
              </div>
            )}
          </div>
          {supported && (
            <Btn variant={scanning ? "danger" : "primary"} onClick={() => setScanning((v) => !v)} style={{ height: 38, borderRadius: 10, fontSize: 12.5, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {scanning ? <><CameraOff size={16} /> Stop camera</> : <><Camera size={16} /> Start camera scan</>}
            </Btn>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 10, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--admin-text-muted)" }}>
            <span style={{ flex: 1, height: 1, background: "var(--admin-border)" }} />or enter manually<span style={{ flex: 1, height: 1, background: "var(--admin-border)" }} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); submit(token); }} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input aria-label="Ticket code or link" className="ci-input" style={{ ...input, flex: 1, minWidth: 200 }} placeholder="Paste ticket link or scan with a barcode scanner" value={token} onChange={(e) => setToken(e.target.value)} autoFocus />
            <Btn type="submit" variant="primary" busy={busy} style={{ height: 38, padding: "0 18px", borderRadius: 10, fontSize: 12.5 }}>Check in</Btn>
          </form>
        </section>

        <div style={{ display: "grid", gap: 14 }}>
          {last && res ? (
            <section style={{ borderRadius: 16, padding: 16, background: res.bg, border: `1px solid ${res.color}`, display: "flex", gap: 16, alignItems: "flex-start" }}>
              <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 40, height: 40, borderRadius: 12, color: "#fff", background: res.color }}><res.Icon size={22} /></span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 900, color: res.color }}>{res.title}</div>
                {last.attendee && <div style={{ marginTop: 6, fontSize: 16, fontWeight: 800, color: "var(--admin-text)" }}>{last.attendee.name} <span style={{ fontSize: 12, fontWeight: 500, color: "var(--admin-text-muted)" }}>{last.attendee.email}</span></div>}
                {last.listing && <div style={{ marginTop: 4, fontSize: 14, fontWeight: 700, color: "var(--admin-text)" }}>{last.listing}{last.categories?.length ? ` · ${last.categories.map((c) => `${c.name} ×${c.quantity}`).join(", ")}` : ""}</div>}
                <div style={{ marginTop: 4, fontSize: 13, fontWeight: 500, lineHeight: 1.5, color: "var(--admin-text-secondary)" }}>
                  {last.result === "ok" ? `${last.tickets} ticket(s)${last.seats?.length ? ` · ${last.seats.join(", ")}` : ""}` : last.reason}
                  {last.result === "duplicate" && last.at && <> · scanned {fmtDate(last.at)} by {last.by}</>}
                </div>
              </div>
            </section>
          ) : (
            <section style={{ ...card, borderRadius: 16, padding: 16, display: "flex", gap: 14, alignItems: "center", borderStyle: "dashed" }}>
              <span style={{ display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 11, color: "var(--admin-primary)", background: "var(--admin-primary-soft)" }}><ScanLine size={18} /></span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "var(--admin-text)" }}>Waiting for a scan</div>
                <div style={{ fontSize: 12, color: "var(--admin-text-secondary)" }}>The result of your latest scan will appear here.</div>
              </div>
            </section>
          )}

          <section style={{ ...card, borderRadius: 16, padding: 16, display: "grid", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "var(--admin-text)" }}>Check-in progress</div>
                <div style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>Across your assigned listings</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: "var(--admin-text)" }}>{totals.checked}<span style={{ fontSize: 14, fontWeight: 700, color: "var(--admin-text-muted)" }}> / {totals.tickets}</span></div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--admin-text-muted)" }}>tickets checked in</div>
              </div>
            </div>
            {stats.loading && !stats.data ? <Spinner /> : !rows.length ? <Empty>No assigned listings yet.</Empty> : (
              <div style={{ display: "grid", gap: 10 }}>
                {rows.map((l) => {
                  const pct = l.tickets ? Math.round((l.checkedInTickets / l.tickets) * 100) : 0;
                  return (
                    <div key={l.id} style={{ display: "grid", gap: 7 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                        <strong style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--admin-text)" }}>{l.title}</strong>
                        <span style={{ flexShrink: 0, fontWeight: 700, color: "var(--admin-text-secondary)" }}>{l.checkedInTickets} / {l.tickets} · {pct}%</span>
                      </div>
                      <div className="ci-bar"><i style={{ width: `${pct}%` }} /></div>
                      <span style={{ fontSize: 11.5, color: "var(--admin-text-muted)" }}>{l.checkedInBookings} of {l.bookings} bookings checked in</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <section style={{ ...card, borderRadius: 16, padding: 16, display: "grid", gap: 18 }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 220px" }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: "var(--admin-text)" }}>Entry report</div>
            <div style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>Who has come in, by event and ticket category</div>
          </div>
          <select aria-label="Event" value={ev} onChange={(e) => { setEv(e.target.value); setCat(""); setPage(1); }} style={{ maxWidth: 260 }}>
            <option value="">All events</option>
            {rows.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          </select>
          {can("report.export") && (
            <Btn disabled={exporting} onClick={async () => {
              setExporting(true);
              try {
                const { blob } = await apiDownload(`/organizer/checkin/entries?format=csv${entryQuery}`, { headers: { "x-organization-id": active?.organization.id || "" }, notifyOnError: false });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "entries.csv";
                a.click();
                URL.revokeObjectURL(url);
              } finally { setExporting(false); }
            }}>{exporting ? "Preparing…" : "Export CSV"}</Btn>
          )}
        </div>

        {(ev ? rows.filter((l) => l.id === ev) : rows).map((l) => (
          <div key={l.id} style={{ display: "grid", gap: 10 }}>
            {!ev && <strong style={{ fontSize: 13, color: "var(--admin-text)" }}>{l.title}</strong>}
            {!l.categories.length ? <span style={{ fontSize: 12.5, color: "var(--admin-text-muted)" }}>No tickets sold yet.</span> : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 8 }}>
                {l.categories.map((c) => {
                  const pct = c.sold ? Math.round((c.checkedIn / c.sold) * 100) : 0;
                  const on = cat === c.key && ev === l.id;
                  return (
                    <button key={c.key} type="button" onClick={() => { setEv(l.id); setCat(on ? "" : c.key); setPage(1); }}
                      style={{ textAlign: "left", padding: 12, borderRadius: 12, cursor: "pointer", color: "inherit", font: "inherit", background: on ? "var(--admin-primary-soft)" : "var(--admin-soft)", border: `1px solid ${on ? "var(--admin-primary)" : "var(--admin-border)"}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, fontWeight: 800, color: "var(--admin-text)" }}>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span><span>{pct}%</span>
                      </div>
                      <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "var(--admin-text)" }}>{c.checkedIn}<span style={{ fontSize: 13, fontWeight: 700, color: "var(--admin-text-muted)" }}> / {c.sold} in</span></div>
                      <div className="ci-bar" style={{ marginTop: 8 }}><i style={{ width: `${pct}%` }} /></div>
                      <div style={{ marginTop: 6, fontSize: 11.5, color: "var(--admin-text-muted)" }}>{c.sold - c.checkedIn} still to arrive</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", paddingTop: 6, borderTop: "1px solid var(--admin-border)" }}>
          <strong style={{ fontSize: 13, color: "var(--admin-text)" }}>Entries{entries.data ? ` (${entries.data.total})` : ""}</strong>
          {cat && <Badge tone="blue">{(rows.find((l) => l.id === ev)?.categories.find((c) => c.key === cat)?.name) || cat}</Badge>}
          {cat && <Btn onClick={() => { setCat(""); setPage(1); }}>Clear category</Btn>}
          <form onSubmit={(e) => { e.preventDefault(); setQApplied(qText.trim()); setPage(1); }} style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <input aria-label="Search attendee" className="ci-input" style={{ ...input, minWidth: 200 }} placeholder="Search name or seat" value={qText} onChange={(e) => setQText(e.target.value)} />
            <Btn type="submit">Search</Btn>
          </form>
        </div>

        <div style={{ overflowX: "auto" }}>
          {entries.loading && !entries.data ? <Spinner /> : !entries.data?.entries.length ? <Empty>No entries yet{cat || qApplied ? " for this filter" : ""}.</Empty> : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>{["Time", "Attendee", "Category", "Tickets", ...(ev ? [] : ["Event"]), "Seats", "Scanned by"].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {entries.data.entries.map((e) => (
                  <tr key={e.id}>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{fmtDate(e.scannedAt)}</td>
                    <td style={td}><strong>{e.attendee.name}</strong><div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{e.attendee.email}</div></td>
                    <td style={td}><div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{e.categories.map((c) => <Badge key={c.key} tone="blue">{c.name} ×{c.quantity}</Badge>)}</div></td>
                    <td style={td}>{e.ticketCount}</td>
                    {!ev && <td style={td}>{e.listing}</td>}
                    <td style={{ ...td, color: "var(--admin-text-secondary)" }}>{e.seats.join(", ") || "—"}</td>
                    <td style={td}>{e.scannedBy || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pager page={page} pages={Math.max(1, Math.ceil((entries.data?.total || 0) / 15))} onPage={setPage} />
      </section>
    </div>
  );
}
