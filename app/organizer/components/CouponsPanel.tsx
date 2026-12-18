"use client";

import { useState } from "react";
import { Copy, Plus } from "lucide-react";
import { Badge, Btn, Empty, Field, Modal, Notice, Spinner, card, errorText, fmtDate, inr, input, td, th } from "@/components/marketplace/ui";
import { useOrganizer } from "./OrganizerContext";
import { useOrgLoad } from "./useOrgLoad";

type Coupon = {
  _id: string; code: string; title: string; discountType: "PERCENT" | "FLAT"; value: number; maxDiscount: number | null; minAmount: number;
  validTill: string; usageLimit: number; usedCount: number; status: string; discountLabel: string; listingIds: string[];
};

const blank = { code: "", title: "", discountType: "PERCENT", value: "10", maxDiscount: "", minAmount: "0", validTill: "", usageLimit: "100", listingIds: [] as string[] };

function Create({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { orgFetch } = useOrganizer();
  const listings = useOrgLoad<{ listings: { _id: string; title: string; lifecycle: string }[] }>("/organizer/listings?limit=50");
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof blank, v: string | string[]) => setF((x) => ({ ...x, [k]: v }));
  const live = (listings.data?.listings || []).filter((l) => ["published", "scheduled", "approved"].includes(l.lifecycle));

  async function save() {
    setBusy(true);
    setError("");
    try {
      await orgFetch("/organizer/coupons", {
        method: "POST",
        notifyOnError: false,
        body: JSON.stringify({
          code: f.code, title: f.title, discountType: f.discountType, value: Number(f.value),
          maxDiscount: f.discountType === "PERCENT" && f.maxDiscount ? Number(f.maxDiscount) : null,
          minAmount: Number(f.minAmount || 0), usageLimit: Number(f.usageLimit),
          validTill: f.validTill ? new Date(`${f.validTill}T23:59:59`).toISOString() : "", listingIds: f.listingIds,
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

  return (
    <Modal title="New coupon" onClose={onClose} wide>
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
          <Field label="Code" hint="4–20 letters or numbers. Customers type this at checkout."><input style={{ ...input, textTransform: "uppercase" }} maxLength={20} value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="ROCK10" /></Field>
          <Field label="Offer name"><input style={input} maxLength={80} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Rock Night early bird" /></Field>
          <Field label="Discount type">
            <select style={input} value={f.discountType} onChange={(e) => set("discountType", e.target.value)}>
              <option value="PERCENT">Percentage off</option>
              <option value="FLAT">Flat amount off</option>
            </select>
          </Field>
          <Field label={f.discountType === "PERCENT" ? "Percent off" : "Amount off (₹)"}><input style={input} inputMode="decimal" value={f.value} onChange={(e) => set("value", e.target.value)} /></Field>
          {f.discountType === "PERCENT" && <Field label="Maximum discount (₹)" hint="Optional cap per order"><input style={input} inputMode="decimal" value={f.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} /></Field>}
          <Field label="Minimum order (₹)"><input style={input} inputMode="decimal" value={f.minAmount} onChange={(e) => set("minAmount", e.target.value)} /></Field>
          <Field label="Valid until"><input style={input} type="date" value={f.validTill} onChange={(e) => set("validTill", e.target.value)} /></Field>
          <Field label="Total uses" hint="Across all customers"><input style={input} inputMode="numeric" value={f.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} /></Field>
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: "var(--admin-text-secondary)", marginBottom: 6 }}>Applies to</div>
          <p style={{ margin: "0 0 8px", fontSize: 11.5, color: "var(--admin-text-muted)", fontWeight: 600 }}>Leave all unticked to cover every listing of yours.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {live.length === 0 ? <span style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>You have no live listings yet. The coupon will cover future listings too.</span> : live.map((l) => (
              <label key={l._id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, fontWeight: 700, color: "var(--admin-text)" }}>
                <input type="checkbox" checked={f.listingIds.includes(l._id)} onChange={(e) => set("listingIds", e.target.checked ? [...f.listingIds, l._id] : f.listingIds.filter((x) => x !== l._id))} />
                {l.title}
              </label>
            ))}
          </div>
        </div>
        <Notice tone="blue">The discount comes out of your sales. EpicShow settles you on the amount the customer actually paid.</Notice>
        {error && <Notice>{error}</Notice>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" busy={busy} onClick={save}>Create coupon</Btn>
        </div>
      </div>
    </Modal>
  );
}

export function CouponsPanel() {
  const { orgFetch } = useOrganizer();
  const { data, error, loading, reload } = useOrgLoad<{ coupons: Coupon[] }>("/organizer/coupons");
  const [creating, setCreating] = useState(false);
  const [toggling, setToggling] = useState<Coupon | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState("");

  async function toggle() {
    if (!toggling) return;
    setBusy(true);
    setMsg("");
    try {
      await orgFetch(`/organizer/coupons/${toggling._id}`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ active: toggling.status !== "active" }) });
      setToggling(null);
      reload();
    } catch (err) {
      setMsg(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).then(() => { setCopied(code); setTimeout(() => setCopied(""), 1500); }).catch(() => {});
  };

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Coupons & offers</h1>
          <p style={{ margin: "4px 0 0", color: "var(--admin-text-secondary)", fontSize: 12.5, fontWeight: 600 }}>Share a code with your audience. Customers add it at checkout, and it only works on your events.</p>
        </div>
        <Btn variant="primary" onClick={() => setCreating(true)}><Plus size={14} style={{ marginRight: 4, verticalAlign: -2 }} />New coupon</Btn>
      </div>
      {error && <Notice>{error}</Notice>}
      {msg && <Notice>{msg}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !data?.coupons.length ? <Empty>No coupons yet. Create one to run an early-bird or promo offer.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Code", "Offer", "Min order", "Valid until", "Used", "Applies to", "Status", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.coupons.map((c) => {
                const expired = new Date(c.validTill).getTime() < Date.now();
                const state = expired ? "expired" : c.status === "active" ? "active" : c.status === "scheduled" ? "scheduled" : "off";
                return (
                  <tr key={c._id}>
                    <td style={{ ...td, fontFamily: "monospace", fontWeight: 800 }}>
                      {c.code}{" "}
                      <button type="button" onClick={() => copy(c.code)} aria-label={`Copy ${c.code}`} style={{ border: 0, background: "none", cursor: "pointer", color: "var(--admin-text-muted)", verticalAlign: -2 }}><Copy size={13} /></button>
                      {copied === c.code && <span style={{ marginLeft: 4, fontSize: 11, color: "var(--status-approved-text, #16a34a)" }}>Copied</span>}
                    </td>
                    <td style={td}><div style={{ fontWeight: 700 }}>{c.title}</div><div style={{ fontSize: 11.5, color: "var(--admin-text-muted)" }}>{c.discountLabel}</div></td>
                    <td style={td}>{c.minAmount ? inr(c.minAmount) : "None"}</td>
                    <td style={td}>{fmtDate(c.validTill, false)}</td>
                    <td style={td}>{c.usedCount} / {c.usageLimit}</td>
                    <td style={td}>{c.listingIds.length ? `${c.listingIds.length} listing${c.listingIds.length > 1 ? "s" : ""}` : "All listings"}</td>
                    <td style={td}><Badge tone={state === "active" ? "green" : state === "scheduled" ? "blue" : "grey"}>{state === "off" ? "Switched off" : state[0].toUpperCase() + state.slice(1)}</Badge></td>
                    <td style={td}>{!expired && <Btn variant={c.status === "active" ? "danger" : "success"} onClick={() => setToggling(c)}>{c.status === "active" ? "Switch off" : "Switch on"}</Btn>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {creating && <Create onClose={() => setCreating(false)} onDone={reload} />}
      {toggling && (
        <Modal title={toggling.status === "active" ? "Switch this coupon off?" : "Switch this coupon on?"} onClose={() => setToggling(null)}>
          <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--admin-text)" }}>
            {toggling.status === "active" ? `Customers will no longer be able to use ${toggling.code}. Orders already placed keep their discount.` : `${toggling.code} will work again until its expiry date.`}
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Btn onClick={() => setToggling(null)}>Keep as is</Btn>
            <Btn variant={toggling.status === "active" ? "danger" : "success"} busy={busy} onClick={toggle}>{toggling.status === "active" ? "Switch off" : "Switch on"}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
