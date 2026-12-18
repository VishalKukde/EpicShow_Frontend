"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Badge, Btn, Empty, Field, Modal, Notice, Pager, Spinner, Stat, card, errorText, fmtDate, inr, input, label, td, th, useLoad } from "@/components/marketplace/ui";

type OrgRow = {
  id: string;
  name: string;
  status: string;
  kyc: { status: string };
  owner: { name: string; email: string } | null;
  commissionRate: number | null;
  listings: number;
  liveListings: number;
  createdAt: string;
};

type Detail = {
  organizer: {
    id: string;
    name: string;
    description: string;
    contactEmail: string;
    contactPhone: string;
    website: string;
    status: string;
    statusReason: string;
    address: { line?: string; city?: string; state?: string; pincode?: string };
    kyc: { status: string; legalName: string; businessType: string; taxId: string; documents: { label: string; url: string }[]; note?: string; submittedAt?: string; reviewedAt?: string };
    owner: { name: string; email: string; phone?: string } | null;
    commissionRate: number | null;
    commissionHistory: { rate: number | null; effectiveFrom: string }[];
    effectiveRate: number;
    limits: { maxActiveListings: number; canCreateListings: boolean };
    team: number;
  };
  listings: { _id: string; title: string; lifecycle: string; listingType: string; startDateTime?: string }[];
  earnings: { grossSales: number; bookings: number; tickets: number; pending: number; processing: number; paid: number; failed: number; unsettledGross: number };
  history: { _id: string; action: string; actorName: string; actorRole: string; createdAt: string }[];
};

function DetailModal({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data, error, loading, reload } = useLoad<Detail>(`/admin/marketplace/organizers/${id}`);
  const [note, setNote] = useState("");
  const [rate, setRate] = useState<string | null>(null);
  const [maxActive, setMaxActive] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ tone: "red" | "green"; text: string } | null>(null);

  async function call(key: string, path: string, method: string, body: unknown, confirm?: string) {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(key);
    setMsg(null);
    try {
      await apiFetch(`/admin/marketplace/organizers/${id}${path}`, { method, notifyOnError: false, body: JSON.stringify(body) });
      setMsg({ tone: "green", text: "Saved and recorded in the audit log." });
      setNote("");
      reload();
      onChanged();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy("");
    }
  }

  const o = data?.organizer;
  return (
    <Modal title={o?.name || "Organizer"} onClose={onClose} wide>
      {loading && !data && <Spinner />}
      {error && <Notice>{error}</Notice>}
      {o && data && (
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Badge status={o.status} /> <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text-secondary)" }}>KYC</span> <Badge status={o.kyc.status} />
            {o.statusReason && <span style={{ fontSize: 12, color: "var(--status-failed)", fontWeight: 700 }}>Reason: {o.statusReason}</span>}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
            <Stat label="Gross sales" value={inr(data.earnings.grossSales)} />
            <Stat label="Tickets" value={data.earnings.tickets} />
            <Stat label="Unsettled" value={inr(data.earnings.unsettledGross)} />
            <Stat label="Paid out" value={inr(data.earnings.paid)} />
            <Stat label="Team" value={o.team} />
          </div>

          <section style={{ ...card, padding: 14, fontSize: 12.5, display: "grid", gap: 4, color: "var(--admin-text)" }}>
            <strong>Business</strong>
            <span>{o.description || "No description"}</span>
            <span>Owner: {o.owner?.name} · {o.owner?.email} {o.owner?.phone}</span>
            <span>Contact: {o.contactEmail} {o.contactPhone} {o.website}</span>
            <span>Address: {[o.address.line, o.address.city, o.address.state, o.address.pincode].filter(Boolean).join(", ") || "—"}</span>
          </section>

          <section style={{ ...card, padding: 14, fontSize: 12.5, display: "grid", gap: 6, color: "var(--admin-text)" }}>
            <strong>Verification</strong>
            <span>Legal name: {o.kyc.legalName || "—"} · Type: {o.kyc.businessType || "—"} · Tax ID: {o.kyc.taxId || "—"}</span>
            <span>Submitted: {fmtDate(o.kyc.submittedAt)} · Reviewed: {fmtDate(o.kyc.reviewedAt)}</span>
            {o.kyc.note && <span>Last note: {o.kyc.note}</span>}
            <div>{o.kyc.documents.length ? o.kyc.documents.map((d) => <a key={d.url} href={d.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--admin-primary)", fontWeight: 700, marginRight: 12 }}>{d.label || "Document"}</a>) : "No documents attached"}</div>
          </section>

          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
          <textarea aria-label="Note or reason" style={{ ...input, minHeight: 56 }} placeholder="Note or reason (required to reject verification, suspend or deactivate)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {["pending", "rejected"].includes(o.kyc.status) && <Btn variant="success" busy={busy === "verify"} onClick={() => call("verify", "/verify", "POST", { decision: "verify", note })}>Verify & activate</Btn>}
            {o.kyc.status === "pending" && <Btn variant="danger" busy={busy === "reject"} onClick={() => call("reject", "/verify", "POST", { decision: "reject", note })}>Reject verification</Btn>}
            {o.status !== "active" && o.kyc.status === "verified" && <Btn variant="success" busy={busy === "active"} onClick={() => call("active", "/status", "POST", { status: "active" })}>Activate</Btn>}
            {o.status === "active" && <Btn variant="danger" busy={busy === "suspended"} onClick={() => call("suspended", "/status", "POST", { status: "suspended", reason: note }, "Suspend this organizer? Their live listings stop taking bookings.")}>Suspend</Btn>}
            {["active", "suspended"].includes(o.status) && <Btn variant="danger" busy={busy === "deactivated"} onClick={() => call("deactivated", "/status", "POST", { status: "deactivated", reason: note }, "Deactivate this organizer?")}>Deactivate</Btn>}
          </div>

          <section style={{ ...card, padding: 18, display: "grid", gap: 16 }}>
            <div>
              <strong style={{ fontSize: 14, color: "var(--admin-text)" }}>Commission &amp; limits</strong>
              <p style={{ margin: "4px 0 0", fontSize: 12, lineHeight: 1.55, fontWeight: 500, color: "var(--admin-text-secondary)" }}>
                Commission is the share of each ticket sale that EpicShow keeps as its fee. The rest is paid out to the organizer. For example, at 10%, a ₹1,000 sale pays EpicShow ₹100 and the organizer ₹900. Leave the field empty to use the platform default; changes only apply to future payouts.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 16, alignItems: "start" }}>
              <Field label="Commission rate" hint={`Currently charging ${o.effectiveRate}%${o.commissionRate == null ? " (platform default)" : ""}`}>
                <div style={{ position: "relative" }}>
                  <input style={{ ...input, height: 42, paddingRight: 34 }} inputMode="decimal" placeholder="Platform default" value={rate ?? (o.commissionRate ?? "")} onChange={(e) => setRate(e.target.value)} />
                  <span aria-hidden style={{ position: "absolute", right: 13, top: "50%", transform: "translateY(-50%)", fontSize: 13, fontWeight: 800, color: "var(--admin-text-muted)" }}>%</span>
                </div>
              </Field>
              <Field label="Max active listings" hint="Use 0 for no limit">
                <input style={{ ...input, height: 42 }} inputMode="numeric" value={maxActive ?? o.limits.maxActiveListings} onChange={(e) => setMaxActive(e.target.value)} />
              </Field>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", paddingTop: 14, borderTop: "1px solid var(--admin-border)" }}>
              <Btn variant="primary" busy={busy === "settings"} style={{ padding: "9px 20px", fontSize: 12.5 }} onClick={() => call("settings", "/settings", "PATCH", {
                ...(rate !== null && { commissionRate: rate.trim() === "" ? null : Number(rate) }),
                limits: { ...(maxActive !== null && { maxActiveListings: Number(maxActive) }) },
              })}>Save changes</Btn>
              <Btn variant={o.limits.canCreateListings ? "danger" : "success"} style={{ padding: "9px 16px", fontSize: 12.5 }} onClick={() => call("create", "/settings", "PATCH", { limits: { canCreateListings: !o.limits.canCreateListings } })}>{o.limits.canCreateListings ? "Block new listings" : "Allow new listings"}</Btn>
            </div>
            {!!o.commissionHistory.length && <span style={{ fontSize: 11.5, color: "var(--admin-text-secondary)" }}>History: {o.commissionHistory.map((h) => `${h.rate ?? "default"}% from ${fmtDate(h.effectiveFrom, false)}`).join(" → ")}</span>}
          </section>

          <section style={{ ...card, padding: 14 }}>
            <strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Listings ({data.listings.length})</strong>
            {data.listings.map((l) => (
              <div key={l._id} style={{ display: "flex", gap: 10, padding: "5px 0", fontSize: 12.5, color: "var(--admin-text)" }}>
                <span style={{ flex: 1, fontWeight: 700 }}>{l.title}</span><span>{label(l.listingType)}</span><Badge status={l.lifecycle} />
              </div>
            ))}
            {!data.listings.length && <Empty>No listings yet.</Empty>}
          </section>

          <section style={{ ...card, padding: 14 }}>
            <strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Recent activity</strong>
            {data.history.map((h) => (
              <div key={h._id} style={{ fontSize: 12, padding: "4px 0", color: "var(--admin-text-secondary)" }}>{fmtDate(h.createdAt)} · {h.actorName || "System"} ({h.actorRole}) · {h.action}</div>
            ))}
          </section>
        </div>
      )}
    </Modal>
  );
}

export default function AdminOrganizersPanel() {
  const [status, setStatus] = useState("");
  const [kyc, setKyc] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "15" });
  if (status) params.set("status", status);
  if (kyc) params.set("kyc", kyc);
  if (q.trim()) params.set("q", q.trim());
  const { data, error, loading, reload } = useLoad<{ organizers: OrgRow[]; pages: number; total: number }>(`/admin/marketplace/organizers?${params}`);

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <input aria-label="Search organizers" style={{ ...input, maxWidth: 240 }} placeholder="Search organization…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="Account status" style={{ ...input, maxWidth: 170 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Any account status</option>
          {["pending", "active", "suspended", "deactivated"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        <select aria-label="Verification" style={{ ...input, maxWidth: 190 }} value={kyc} onChange={(e) => { setKyc(e.target.value); setPage(1); }}>
          <option value="">Any verification</option>
          {["pending", "verified", "rejected", "unsubmitted"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>
      {error && <Notice>{error}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !data?.organizers.length ? <Empty>No organizers match these filters.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Organization", "Owner", "Account", "Verification", "Listings", "Commission", "Applied", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.organizers.map((o) => (
                <tr key={o.id}>
                  <td style={{ ...td, fontWeight: 800 }}>{o.name}</td>
                  <td style={td}>{o.owner?.name}<div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{o.owner?.email}</div></td>
                  <td style={td}><Badge status={o.status} /></td>
                  <td style={td}><Badge status={o.kyc.status} /></td>
                  <td style={td}>{o.liveListings} live / {o.listings}</td>
                  <td style={td}>{o.commissionRate === null ? "Default" : `${o.commissionRate}%`}</td>
                  <td style={td}>{fmtDate(o.createdAt, false)}</td>
                  <td style={td}><Btn onClick={() => setOpen(o.id)}>Open</Btn></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} pages={data.pages} onPage={setPage} />}
      </div>
      {open && <DetailModal id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}
