"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { openInvoice } from "@/components/marketplace/invoice";
import { Badge, Btn, Empty, Field, Modal, Notice, Pager, Spinner, Stat, card, errorText, fmtDate, inr, input, td, th, useLoad } from "@/components/marketplace/ui";

type Payout = {
  _id: string;
  organization: { id: string; name: string } | null;
  periodStart: string;
  periodEnd: string;
  bookingCount: number;
  grossSales: number;
  refundAdjustments: number;
  commissionRate: number;
  commission: number;
  deductions: number;
  netPayable: number;
  status: string;
  reference: string;
  note: string;
  history: { status: string; at: string; note?: string; reference?: string }[];
};

const NEXT: Record<string, string[]> = { pending: ["processing", "cancelled"], processing: ["paid", "failed"], failed: ["processing", "cancelled"], paid: [], cancelled: [] };

function Generate({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const orgs = useLoad<{ organizers: { id: string; name: string }[] }>("/admin/marketplace/organizers?status=active&limit=50");
  const [form, setForm] = useState({ organizationId: "", periodStart: "", periodEnd: "", deductions: "", deductionNote: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/admin/marketplace/payouts/generate", {
        method: "POST",
        notifyOnError: false,
        body: JSON.stringify({
          ...form,
          // Whole days, India time: the period runs from the first midnight up to the end of the last day.
          periodStart: new Date(`${form.periodStart}T00:00:00+05:30`).toISOString(),
          periodEnd: new Date(`${form.periodEnd}T23:59:59.999+05:30`).toISOString(),
          deductions: Number(form.deductions || 0),
        }),
      });
      onDone();
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });
  return (
    <Modal title="Create settlement" onClose={onClose}>
      <div style={{ display: "grid", gap: 12 }}>
        <Field label="Organizer">
          <select style={input} value={form.organizationId} onChange={set("organizationId")}>
            <option value="">Choose…</option>
            {orgs.data?.organizers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Period start"><input style={input} type="date" value={form.periodStart} onChange={set("periodStart")} /></Field>
          <Field label="Period end"><input style={input} type="date" value={form.periodEnd} onChange={set("periodEnd")} /></Field>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10 }}>
          <Field label="Other deductions (₹)"><input style={input} inputMode="decimal" value={form.deductions} onChange={set("deductions")} /></Field>
          <Field label="Deduction note"><input style={input} value={form.deductionNote} onChange={set("deductionNote")} /></Field>
        </div>
        <p style={{ margin: 0, fontSize: 11.5, color: "var(--admin-text-secondary)", fontWeight: 600 }}>Gross sales, refund adjustments and commission are calculated from paid bookings. The organizer&apos;s current commission rate is locked into the settlement.</p>
        {error && <Notice>{error}</Notice>}
        <Btn variant="primary" busy={busy} disabled={!form.organizationId || !form.periodStart || !form.periodEnd} onClick={submit}>Calculate & create</Btn>
      </div>
    </Modal>
  );
}

function Move({ payout, status, onClose, onDone }: { payout: Payout; status: string; onClose: () => void; onDone: () => void }) {
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/admin/marketplace/payouts/${payout._id}/status`, { method: "POST", notifyOnError: false, body: JSON.stringify({ status, reference, note }) });
      onDone();
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Mark settlement ${status}`} onClose={onClose}>
      <div style={{ display: "grid", gap: 12 }}>
        <p style={{ margin: 0, fontSize: 13, color: "var(--admin-text)", fontWeight: 600 }}>{payout.organization?.name} · {inr(payout.netPayable)}</p>
        {status === "paid" && <Field label="Bank / gateway transaction reference"><input style={input} value={reference} onChange={(e) => setReference(e.target.value)} /></Field>}
        <Field label={status === "failed" || status === "cancelled" ? "Reason (required)" : "Note"}><input style={input} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {error && <Notice>{error}</Notice>}
        <Btn variant={status === "paid" ? "success" : "primary"} busy={busy} onClick={submit}>Confirm</Btn>
      </div>
    </Modal>
  );
}

export default function AdminPayoutsPanel() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState<{ payout: Payout; status: string } | null>(null);
  const [detail, setDetail] = useState<Payout | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "15" });
  if (status) params.set("status", status);
  const { data, error, loading, reload } = useLoad<{ payouts: Payout[]; totals: Record<string, { count: number; net: number }>; pages: number }>(`/admin/marketplace/payouts?${params}`);
  const t = (s: string) => data?.totals[s] || { count: 0, net: 0 };

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
        <Stat label="Pending" value={inr(t("pending").net)} hint={`${t("pending").count} settlements`} />
        <Stat label="Processing" value={inr(t("processing").net)} hint={`${t("processing").count} settlements`} />
        <Stat label="Paid" value={inr(t("paid").net)} hint={`${t("paid").count} settlements`} />
        <Stat label="Failed" value={inr(t("failed").net)} hint={`${t("failed").count} need investigation`} />
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <select aria-label="Settlement status" style={{ ...input, maxWidth: 190 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All settlements</option>
          {["pending", "processing", "paid", "failed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Btn variant="primary" onClick={() => setCreating(true)}>New settlement</Btn>
      </div>
      {error && <Notice>{error}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !data?.payouts.length ? <Empty>No settlements yet. Create one to reconcile an organizer&apos;s sales for a period.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Organizer", "Period", "Gross", "Refund adj.", "Commission", "Deductions", "Net payable", "Status", "Reference", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.payouts.map((p) => (
                <tr key={p._id}>
                  <td style={{ ...td, fontWeight: 800 }}>{p.organization?.name}</td>
                  <td style={td}>{fmtDate(p.periodStart, false)} – {fmtDate(p.periodEnd, false)}</td>
                  <td style={td}>{inr(p.grossSales)}</td>
                  <td style={td}>{inr(p.refundAdjustments)}</td>
                  <td style={td}>{inr(p.commission)} <span style={{ color: "var(--admin-text-muted)" }}>({p.commissionRate}%)</span></td>
                  <td style={td}>{inr(p.deductions)}</td>
                  <td style={{ ...td, fontWeight: 800 }}>{inr(p.netPayable)}</td>
                  <td style={td}><Badge status={p.status} /></td>
                  <td style={td}>{p.reference || "—"}</td>
                  <td style={{ ...td, display: "flex", gap: 6 }}>
                    <Btn onClick={() => setDetail(p)}>History</Btn>
                    <Btn onClick={() => openInvoice(`/admin/marketplace/payouts/${p._id}/invoice`).catch(() => {})}>Invoice</Btn>
                    {NEXT[p.status].map((s) => <Btn key={s} variant={s === "paid" ? "success" : s === "failed" || s === "cancelled" ? "danger" : "primary"} onClick={() => setMoving({ payout: p, status: s })}>{s === "processing" ? (p.status === "failed" ? "Retry" : "Start") : s === "paid" ? "Mark paid" : s === "failed" ? "Mark failed" : "Cancel"}</Btn>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} pages={data.pages} onPage={setPage} />}
      </div>
      {creating && <Generate onClose={() => setCreating(false)} onDone={reload} />}
      {moving && <Move {...moving} onClose={() => setMoving(null)} onDone={reload} />}
      {detail && (
        <Modal title="Settlement history" onClose={() => setDetail(null)}>
          {detail.history.map((h, i) => (
            <div key={i} style={{ padding: "6px 0", borderBottom: "1px solid var(--admin-border)", fontSize: 12.5, color: "var(--admin-text)" }}>
              <Badge status={h.status} /> {fmtDate(h.at)} {h.reference && `· ref ${h.reference}`} {h.note && `· ${h.note}`}
            </div>
          ))}
        </Modal>
      )}
    </div>
  );
}
