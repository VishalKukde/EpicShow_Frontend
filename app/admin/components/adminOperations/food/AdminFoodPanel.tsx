"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { apiDownload, apiFetch } from "@/lib/api";
import { Badge, Btn, Empty, Field, Modal, Notice, Pager, Spinner, Stat, card, errorText, fmtDate, inr, input, td, th, useLoad } from "@/components/marketplace/ui";
import UnderlineTabs from "../../shared/UnderlineTabs";
import { FOOD_CATEGORY_LABEL, foodGroupOf, type FoodCategory, type FoodItem, type FoodOrder, type FoodOrderStatus, type FoodTemplate } from "@/types/Food";

type Tab = "orders" | "menu" | "templates" | "theatres" | "reports" | "settings";
const TABS = [
  { key: "orders", label: "Orders" },
  { key: "menu", label: "Menu oversight" },
  { key: "templates", label: "Templates" },
  { key: "theatres", label: "Theatres" },
  { key: "reports", label: "Reports" },
  { key: "settings", label: "Settings" },
] as const;

type Theatre = { id: string; name: string; organizationId: string | null; organizationName: string; foodEnabled: boolean; foodDisabledReason: string };

export default function AdminFoodPanel() {
  const [tab, setTab] = useState<Tab>("orders");
  return (
    <div style={{ display: "grid", gap: 16, paddingBottom: 40 }}>
      <UnderlineTabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === "orders" && <OrdersTab />}
      {tab === "menu" && <MenuTab />}
      {tab === "templates" && <TemplatesTab />}
      {tab === "theatres" && <TheatresTab />}
      {tab === "reports" && <ReportsTab />}
      {tab === "settings" && <SettingsTab />}
    </div>
  );
}

/* --------------------------- Orders --------------------------- */

type OrdersResponse = {
  orders: FoodOrder[];
  kpis: { orders: number; pending: number; ready: number; completed: number; cancelled: number; foodRevenue: number };
  page: number;
  limit: number;
  total: number;
};

function OrdersTab() {
  const [status, setStatus] = useState("");
  const [theatre, setTheatre] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState("");
  const [exportError, setExportError] = useState("");

  const theatres = useLoad<{ theatres: Theatre[] }>("/admin/food/theatres");
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (status) params.set("status", status);
  if (theatre) params.set("theatreId", theatre);
  if (q.trim()) params.set("q", q.trim());
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const { data, error, loading, reload } = useLoad<OrdersResponse>(`/admin/food/orders?${params}`);
  const pages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  async function exportCsv() {
    setExportError("");
    if (!from || !to) return setExportError("Choose a From and To date to export.");
    try {
      const p = new URLSearchParams({ from, to });
      if (theatre) p.set("theatreId", theatre);
      if (status) p.set("status", status);
      const { blob } = await apiDownload(`/admin/food/orders/export?${p}`, { notifyOnError: false });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "food-orders.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(errorText(err));
    }
  }

  return (
    <>
      {data && (
        <section aria-label="Food KPIs" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 12 }}>
          <Stat label="Orders" value={data.kpis.orders} />
          <Stat label="Pending" value={data.kpis.pending} />
          <Stat label="Ready" value={data.kpis.ready} />
          <Stat label="Completed" value={data.kpis.completed} />
          <Stat label="Cancelled" value={data.kpis.cancelled} />
          <Stat label="Food revenue" value={inr(data.kpis.foodRevenue)} />
        </section>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
        <select aria-label="Theatre" value={theatre} onChange={(e) => reset(setTheatre)(e.target.value)}>
          <option value="">All theatres</option>
          {theatres.data?.theatres.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
          <option value="">All statuses</option>
          {["pending", "ready", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input aria-label="Search" placeholder="Order / booking no." style={input} value={q} onChange={(e) => reset(setQ)(e.target.value)} />
        <input aria-label="From date" type="date" style={input} value={from} onChange={(e) => reset(setFrom)(e.target.value)} />
        <input aria-label="To date" type="date" style={input} value={to} onChange={(e) => reset(setTo)(e.target.value)} />
        <Btn onClick={exportCsv}><Download size={13} style={{ verticalAlign: -2 }} /> Export CSV</Btn>
      </div>
      {(error || exportError) && <Notice>{exportError || error}</Notice>}

      {loading && !data ? <Spinner /> : !data?.orders.length ? (
        <div style={card}><Empty>No food orders match.</Empty></div>
      ) : (
        <div style={{ ...card, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr><th style={th}>Order</th><th style={th}>Booking</th><th style={th}>Theatre</th><th style={th}>Show</th><th style={th}>Items</th><th style={th}>Total</th><th style={th}>Status</th><th style={th}>Time</th></tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id} onClick={() => setOpenId(o.id)} style={{ cursor: "pointer", background: o.isLate ? "var(--status-pending-bg)" : undefined }}>
                  <td style={td}><strong>{o.orderNo}</strong></td>
                  <td style={td}>{o.bookingId.slice(-8)}</td>
                  <td style={td}>{o.screenName || o.theatreId}</td>
                  <td style={td}>{o.showStartsAt ? fmtDate(o.showStartsAt) : "—"}</td>
                  <td style={td}>{o.itemCount}</td>
                  <td style={td}>{inr(o.totalAmount)}</td>
                  <td style={td}><Badge status={o.status} />{o.isLate && <span style={{ marginLeft: 6 }}><Badge tone="red">Late</Badge></span>}</td>
                  <td style={td}>{fmtDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={pages} onPage={setPage} />
      {openId && <OrderModal id={openId} onClose={() => setOpenId("")} onChanged={reload} />}
    </>
  );
}

type OrderDetail = {
  order: FoodOrder;
  organization: { id: string; name: string } | null;
  booking: { status: string; amount: number; amounts?: { food?: number }; refundedAmount?: number } | null;
  payment: { status: string; method?: string; amount: number } | null;
  history: { status: string; at: string; byName: string; note: string }[];
};

function OrderModal({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data, error, loading, reload } = useLoad<OrderDetail>(`/admin/food/orders/${id}`);
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [note, setNote] = useState("");

  const options: FoodOrderStatus[] = !data ? [] : data.order.status === "pending" ? ["ready", "completed", "cancelled"] : data.order.status === "ready" ? ["completed", "cancelled"] : [];

  async function submit() {
    setBusy(true);
    setActionError("");
    try {
      const res = await apiFetch<{ note?: string }>(`/admin/food/orders/${id}`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ status: to, reason }) });
      setNote(res.note || "");
      setTo("");
      setReason("");
      reload();
      onChanged();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={data ? `Order ${data.order.orderNo}` : "Order"} onClose={onClose} wide>
      {loading && !data ? <Spinner /> : error ? <Notice>{error}</Notice> : data && (
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10, fontSize: 13, color: "var(--admin-text)" }}>
            <div><b>Status:</b> <Badge status={data.order.status} /></div>
            <div><b>Customer:</b> {data.order.customerName || "—"}</div>
            <div><b>Movie:</b> {data.order.movieTitle}</div>
            <div><b>Theatre:</b> {data.order.screenName}</div>
            <div><b>Organization:</b> {data.organization?.name || "Not assigned"}</div>
            <div><b>Booking:</b> {data.order.bookingId} {data.booking && <Badge status={data.booking.status} />}</div>
            <div><b>Payment:</b> {data.payment ? <><Badge status={data.payment.status === "success" ? "paid" : data.payment.status} /> {data.payment.method}</> : "—"}</div>
            <div><b>Food total:</b> {inr(data.order.totalAmount)}</div>
          </div>

          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--admin-text)" }}>
            {data.order.items.map((l) => <li key={l.foodItemId}>{l.name} × {l.qty} — {inr(l.price * l.qty)}</li>)}
          </ul>

          <div>
            <h4 style={{ margin: "0 0 6px", fontSize: 12, textTransform: "uppercase", color: "var(--admin-text-secondary)" }}>Status history</h4>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "var(--admin-text)" }}>
              {data.history.map((h, i) => <li key={i}>{h.status} · {fmtDate(h.at)} · {h.byName || "—"}{h.note ? ` · ${h.note}` : ""}</li>)}
            </ul>
          </div>

          {note && <Notice tone="amber">{note}</Notice>}
          {options.length > 0 && (
            <div style={{ ...card, padding: 12, display: "grid", gap: 10 }}>
              <strong style={{ fontSize: 13, color: "var(--admin-text)" }}>Admin override (audited)</strong>
              <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 10 }}>
                <select aria-label="New status" value={to} onChange={(e) => setTo(e.target.value)}>
                  <option value="">Choose…</option>
                  {options.map((s) => <option key={s} value={s}>{s === "cancelled" ? "Cancel order" : `Mark ${s}`}</option>)}
                </select>
                <input aria-label="Reason" placeholder="Reason (required)" style={input} value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
              {actionError && <Notice>{actionError}</Notice>}
              <div><Btn variant={to === "cancelled" ? "danger" : "primary"} busy={busy} disabled={!to || !reason.trim()} onClick={submit}>Apply</Btn></div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ---------------------------- Menu ---------------------------- */

/** none = only this theatre (edit), all = every theatre, selected = the ticked ones. */
type Scope = "none" | "all" | "selected";
type ItemForm = { id?: string; sourceTheatreId?: string; name: string; category: FoodCategory; price: string; image: string; stock: string; description: string; scope: Scope; theatreIds: string[] };
const EMPTY_ITEM: ItemForm = { name: "", category: "snacks", price: "", image: "", stock: "", description: "", scope: "all", theatreIds: [] };

function ScopePicker({ theatres, editing, scope, theatreIds, onChange }: {
  theatres: Theatre[];
  editing: boolean;
  scope: Scope;
  theatreIds: string[];
  onChange: (scope: Scope, theatreIds: string[]) => void;
}) {
  const radio = (value: Scope, label: string) => (
    <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, fontWeight: 700, color: "var(--admin-text)" }}>
      <input type="radio" name="food-scope" checked={scope === value} onChange={() => onChange(value, theatreIds)} /> {label}
    </label>
  );
  return (
    <fieldset style={{ border: "1px solid var(--admin-border)", borderRadius: 12, padding: "8px 12px", margin: 0, display: "grid", gap: 8 }}>
      <legend style={{ fontSize: 11, fontWeight: 800, color: "var(--admin-text-secondary)", padding: "0 6px" }}>
        {editing ? "Also add this item to other theatres" : "Add to theatres"}
      </legend>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {editing && radio("none", "Only this theatre")}
        {radio("all", editing ? "All other theatres" : "All theatres")}
        {radio("selected", "Particular theatres")}
      </div>
      {scope === "selected" && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", maxHeight: 120, overflowY: "auto" }}>
          {theatres.map((t) => (
            <label key={t.id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, fontWeight: 600, color: "var(--admin-text)" }}>
              <input
                type="checkbox"
                checked={theatreIds.includes(t.id)}
                onChange={() => onChange(scope, theatreIds.includes(t.id) ? theatreIds.filter((x) => x !== t.id) : [...theatreIds, t.id])}
              />
              {t.name}{!t.organizationId && <span style={{ fontSize: 11, color: "var(--admin-text-secondary)" }}> (no organizer)</span>}
            </label>
          ))}
        </div>
      )}
      <span style={{ fontSize: 11.5, color: "var(--admin-text-secondary)" }}>
        Each theatre gets its own copy, so it can change its own price and stock later. Theatres with no organizer, or that already have this item, are skipped.
      </span>
    </fieldset>
  );
}

function MenuTab() {
  const theatres = useLoad<{ theatres: Theatre[] }>("/admin/food/theatres");
  const [theatre, setTheatre] = useState("");
  const { data, error, loading, reload } = useLoad<{ items: FoodItem[] }>(`/admin/food/items${theatre ? `?theatreId=${encodeURIComponent(theatre)}` : ""}`);
  const [target, setTarget] = useState<FoodItem | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [form, setForm] = useState<ItemForm | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState("");

  const theatreName = (id: string) => theatres.data?.theatres.find((t) => t.id === id)?.name || id;

  const edit = (i: FoodItem) => {
    setFormError("");
    setForm({ id: i.id, sourceTheatreId: i.theatreId, name: i.name, category: i.category, price: String(i.price), image: i.image, stock: i.stock === null ? "" : String(i.stock), description: i.description, scope: "none", theatreIds: [] });
  };

  async function saveItem() {
    if (!form) return;
    if (form.scope === "selected" && form.theatreIds.length === 0) return setFormError("Tick at least one theatre, or choose another option.");
    setSaving(true);
    setFormError("");
    try {
      const fields = { name: form.name, category: form.category, price: form.price, image: form.image, description: form.description, stock: form.stock.trim() === "" ? null : Number(form.stock) };
      const scopeBody = form.id
        ? { addToAllTheatres: form.scope === "all", addToTheatreIds: form.scope === "selected" ? form.theatreIds : [] }
        : { allTheatres: form.scope === "all", theatreIds: form.scope === "selected" ? form.theatreIds : [] };
      const res = await apiFetch<{ added?: number; skipped?: { theatre: string; reason: string }[] }>(form.id ? `/admin/food/items/${form.id}` : "/admin/food/items", {
        method: form.id ? "PATCH" : "POST",
        notifyOnError: false,
        body: JSON.stringify({ ...fields, ...scopeBody }),
      });
      const skipped = res.skipped ?? [];
      setInfo(
        [
          form.id ? "Item updated." : "",
          res.added ? `Added to ${res.added} theatre${res.added === 1 ? "" : "s"}.` : "",
          skipped.length ? `Skipped: ${skipped.map((s) => `${s.theatre} (${s.reason})`).join(", ")}.` : "",
        ].filter(Boolean).join(" ")
      );
      setForm(null);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  async function setDisabled(item: FoodItem, disabled: boolean) {
    setBusy(true);
    setActionError("");
    try {
      await apiFetch(`/admin/food/items/${item.id}/disable`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ disabled, reason }) });
      setTarget(null);
      setReason("");
      reload();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <select aria-label="Theatre" value={theatre} onChange={(e) => setTheatre(e.target.value)}>
          <option value="">All theatres</option>
          {theatres.data?.theatres.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <span style={{ fontSize: 12, color: "var(--admin-text-secondary)" }}>Theatres manage their own items. Disable an item only in an emergency.</span>
        <Btn variant="primary" style={{ marginLeft: "auto" }} onClick={() => { setFormError(""); setForm({ ...EMPTY_ITEM, scope: theatre ? "selected" : "all", theatreIds: theatre ? [theatre] : [] }); }}>Add item</Btn>
      </div>
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="green">{info}</Notice>}
      {loading && !data ? <Spinner /> : !data?.items.length ? <div style={card}><Empty>No items.</Empty></div> : (
        <div style={{ ...card, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={th}>Item</th><th style={th}>Theatre</th><th style={th}>Category</th><th style={th}>Price</th><th style={th}>Stock</th><th style={th}>State</th><th style={th} /></tr></thead>
            <tbody>
              {data.items.map((i) => (
                <tr key={i.id}>
                  <td style={td}><strong>{i.name}</strong></td>
                  <td style={td}>{theatreName(i.theatreId)}</td>
                  <td style={td}>{FOOD_CATEGORY_LABEL[i.category]}</td>
                  <td style={td}>{inr(i.price)}</td>
                  <td style={td}>{i.stock === null ? "∞" : i.stock}</td>
                  <td style={td}>{i.disabledByAdmin ? <Badge tone="red">Disabled by admin</Badge> : <Badge tone={i.isAvailable ? "green" : "grey"}>{i.isAvailable ? "Available" : "Off"}</Badge>}</td>
                  <td style={td}>
                    <span style={{ display: "flex", gap: 6 }}>
                      <Btn onClick={() => edit(i)}>Edit</Btn>
                      {i.disabledByAdmin ? <Btn onClick={() => setDisabled(i, false)}>Re-enable</Btn> : <Btn variant="danger" onClick={() => { setTarget(i); setActionError(""); }}>Disable</Btn>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && (
        <Modal title={form.id ? `Edit item — ${theatreName(form.sourceTheatreId || "")}` : "Add item"} onClose={() => setForm(null)}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Name" span><input style={input} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FoodCategory })}>
                {(Object.keys(FOOD_CATEGORY_LABEL) as (FoodCategory | "all")[]).filter((c): c is FoodCategory => c !== "all").map((c) => <option key={c} value={c}>{FOOD_CATEGORY_LABEL[c]}</option>)}
              </select>
            </Field>
            <Field label="Price (₹)"><input style={input} inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d.]/g, "") })} /></Field>
            <Field label="Stock" hint="Leave blank for unlimited"><input style={input} inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value.replace(/[^\d]/g, "") })} /></Field>
            <Field label="Image URL"><input style={input} placeholder="https://" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /></Field>
            <Field label="Description" span hint="For a combo, list what is included."><textarea style={{ ...input, minHeight: 64 }} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <div style={{ gridColumn: "1 / -1" }}>
              <ScopePicker
                theatres={(theatres.data?.theatres ?? []).filter((t) => t.id !== form.sourceTheatreId)}
                editing={!!form.id}
                scope={form.scope}
                theatreIds={form.theatreIds}
                onChange={(scope, theatreIds) => setForm({ ...form, scope, theatreIds })}
              />
            </div>
          </div>
          {formError && <div style={{ marginTop: 12 }}><Notice>{formError}</Notice></div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <Btn onClick={() => setForm(null)}>Cancel</Btn>
            <Btn variant="primary" busy={saving} onClick={saveItem}>{form.id ? "Save" : "Add item"}</Btn>
          </div>
        </Modal>
      )}
      {target && (
        <Modal title={`Disable ${target.name}`} onClose={() => setTarget(null)}>
          <Field label="Reason" hint="Shown to the theatre. Existing orders are not affected."><input style={input} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          {actionError && <div style={{ marginTop: 10 }}><Notice>{actionError}</Notice></div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <Btn onClick={() => setTarget(null)}>Cancel</Btn>
            <Btn variant="danger" busy={busy} disabled={!reason.trim()} onClick={() => setDisabled(target, true)}>Disable item</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ------------------------- Templates -------------------------- */

type TemplateForm = { id?: string; name: string; category: FoodCategory; suggestedPrice: string; description: string; image: string; isActive: boolean };
const EMPTY_TEMPLATE: TemplateForm = { name: "", category: "snacks", suggestedPrice: "", description: "", image: "", isActive: true };

function TemplatesTab() {
  const { data, error, loading, reload } = useLoad<{ templates: FoodTemplate[] }>("/admin/food/templates");
  const [group, setGroup] = useState<"all" | "food" | "beverage">("all");
  const [form, setForm] = useState<TemplateForm | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const rows = (data?.templates ?? []).filter((t) => group === "all" || foodGroupOf(t.category) === group);

  async function save() {
    if (!form) return;
    setBusy(true);
    setFormError("");
    try {
      const body = { name: form.name, category: form.category, suggestedPrice: form.suggestedPrice, description: form.description, image: form.image, isActive: form.isActive };
      await apiFetch(form.id ? `/admin/food/templates/${form.id}` : "/admin/food/templates", { method: form.id ? "PATCH" : "POST", notifyOnError: false, body: JSON.stringify(body) });
      setForm(null);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(t: FoodTemplate) {
    if (!window.confirm(`Delete the template "${t.name}"? Items already added to theatres are not affected.`)) return;
    setActionError("");
    try {
      await apiFetch(`/admin/food/templates/${t.id}`, { method: "DELETE", notifyOnError: false });
      reload();
    } catch (err) {
      setActionError(errorText(err));
    }
  }

  async function toggleActive(t: FoodTemplate) {
    setActionError("");
    try {
      await apiFetch(`/admin/food/templates/${t.id}`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ isActive: !t.isActive }) });
      reload();
    } catch (err) {
      setActionError(errorText(err));
    }
  }

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {([["all", "All"], ["food", "Food"], ["beverage", "Beverages"]] as const).map(([key, text]) => (
          <Btn key={key} variant={group === key ? "primary" : "ghost"} onClick={() => setGroup(key)}>{text}</Btn>
        ))}
        <span style={{ fontSize: 12, color: "var(--admin-text-secondary)" }}>Organizers copy these onto their theatre menus. Changes here never alter items already added.</span>
        <Btn variant="primary" style={{ marginLeft: "auto" }} onClick={() => { setFormError(""); setForm(EMPTY_TEMPLATE); }}>New template</Btn>
      </div>
      {(error || actionError) && <Notice>{actionError || error}</Notice>}
      {loading && !data ? <Spinner /> : !rows.length ? <div style={card}><Empty>No templates.</Empty></div> : (
        <div style={card}>
          <div style={{ maxHeight: "min(62vh, 560px)", overflow: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
              <thead>
                <tr>{["Item", "Category", "Suggested price", "Status", ""].map((h) => <th key={h} style={{ ...th, position: "sticky", top: 0, zIndex: 1, background: "var(--admin-surface)" }}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} style={{ opacity: t.isActive ? 1 : 0.55 }}>
                    <td style={td}><strong>{t.name}</strong>{t.description && <div style={{ fontSize: 11.5, color: "var(--admin-text-secondary)" }}>{t.description}</div>}</td>
                    <td style={td}>{FOOD_CATEGORY_LABEL[t.category]}</td>
                    <td style={td}>{inr(t.suggestedPrice)}</td>
                    <td style={td}><Badge tone={t.isActive ? "green" : "grey"}>{t.isActive ? "Active" : "Hidden"}</Badge></td>
                    <td style={td}>
                      <span style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => { setFormError(""); setForm({ id: t.id, name: t.name, category: t.category, suggestedPrice: String(t.suggestedPrice), description: t.description, image: t.image, isActive: t.isActive }); }}>Edit</Btn>
                        <Btn onClick={() => toggleActive(t)}>{t.isActive ? "Hide" : "Show"}</Btn>
                        <Btn variant="danger" onClick={() => remove(t)}>Delete</Btn>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {form && (
        <Modal title={form.id ? "Edit template" : "New template"} onClose={() => setForm(null)}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Name" span><input style={input} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FoodCategory })}>
                {(Object.keys(FOOD_CATEGORY_LABEL) as (FoodCategory | "all")[]).filter((c): c is FoodCategory => c !== "all").map((c) => <option key={c} value={c}>{FOOD_CATEGORY_LABEL[c]}</option>)}
              </select>
            </Field>
            <Field label="Suggested price (₹)"><input style={input} inputMode="decimal" value={form.suggestedPrice} onChange={(e) => setForm({ ...form, suggestedPrice: e.target.value.replace(/[^\d.]/g, "") })} /></Field>
            <Field label="Image URL" span><input style={input} placeholder="https://" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /></Field>
            <Field label="Description" span><textarea style={{ ...input, minHeight: 64 }} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 700, color: "var(--admin-text)", gridColumn: "1 / -1" }}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Visible to organizers
            </label>
          </div>
          {formError && <div style={{ marginTop: 12 }}><Notice>{formError}</Notice></div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <Btn onClick={() => setForm(null)}>Cancel</Btn>
            <Btn variant="primary" busy={busy} onClick={save}>Save</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

/* -------------------------- Theatres -------------------------- */

function TheatresTab() {
  const { data, error, loading, reload } = useLoad<{ theatres: Theatre[] }>("/admin/food/theatres");
  const orgs = useLoad<{ organizers: { id: string; name: string }[] }>("/admin/marketplace/organizers?status=active&limit=100");
  const [actionError, setActionError] = useState("");
  const [offTarget, setOffTarget] = useState<Theatre | null>(null);
  const [reason, setReason] = useState("");

  async function patch(t: Theatre, body: Record<string, unknown>) {
    setActionError("");
    try {
      await apiFetch(`/admin/food/theatres/${encodeURIComponent(t.id)}`, { method: "PATCH", notifyOnError: false, body: JSON.stringify(body) });
      setOffTarget(null);
      setReason("");
      reload();
    } catch (err) {
      setActionError(errorText(err));
    }
  }

  return (
    <>
      <p style={{ margin: 0, fontSize: 12.5, color: "var(--admin-text-secondary)" }}>
        Link each theatre to the organizer who runs its food counter. Until it is linked, nobody can manage its menu or see its orders.
      </p>
      {(error || actionError) && <Notice>{actionError || error}</Notice>}
      {loading && !data ? <Spinner /> : !data?.theatres.length ? <div style={card}><Empty>No theatres.</Empty></div> : (
        <div style={{ ...card, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={th}>Theatre</th><th style={th}>Organizer</th><th style={th}>Food ordering</th></tr></thead>
            <tbody>
              {data.theatres.map((t) => (
                <tr key={t.id}>
                  <td style={td}><strong>{t.name}</strong></td>
                  <td style={td}>
                    <select aria-label={`Organizer for ${t.name}`} value={t.organizationId || ""} onChange={(e) => patch(t, { organizationId: e.target.value || null })}>
                      <option value="">Not assigned</option>
                      {orgs.data?.organizers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                  </td>
                  <td style={td}>
                    {t.foodEnabled ? <Btn onClick={() => { setOffTarget(t); setReason(""); }}>On — turn off</Btn> : (
                      <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <Badge tone="red">Off</Badge>
                        <span style={{ fontSize: 11.5 }}>{t.foodDisabledReason}</span>
                        <Btn onClick={() => patch(t, { foodEnabled: true })}>Turn on</Btn>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {offTarget && (
        <Modal title={`Turn off food at ${offTarget.name}`} onClose={() => setOffTarget(null)}>
          <Field label="Reason"><input style={input} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <Btn onClick={() => setOffTarget(null)}>Cancel</Btn>
            <Btn variant="danger" disabled={!reason.trim()} onClick={() => patch(offTarget, { foodEnabled: false, reason })}>Turn off</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

/* --------------------------- Reports -------------------------- */

type Report = {
  byTheatre: { theatreId: string; orders: number; revenue: number }[];
  byDay: { date: string; orders: number; revenue: number }[];
  byCategory: { category: string; qty: number; revenue: number }[];
  topItems: { name: string; qty: number; revenue: number }[];
  cancellationRate: number;
  totalOrders: number;
};

function ReportsTab() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const { data, error, loading } = useLoad<Report>(`/admin/food/reports?${params}`);
  const theatres = useLoad<{ theatres: Theatre[] }>("/admin/food/theatres");
  const name = (id: string) => theatres.data?.theatres.find((t) => t.id === id)?.name || id;

  const table = (title: string, head: string[], rows: (string | number)[][]) => (
    <div style={{ ...card, overflowX: "auto" }}>
      <h3 style={{ margin: 0, padding: "12px 12px 0", fontSize: 13, fontWeight: 900, color: "var(--admin-text)" }}>{title}</h3>
      {rows.length === 0 ? <Empty>No data.</Empty> : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{head.map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={td}>{c}</td>)}</tr>)}</tbody>
        </table>
      )}
    </div>
  );

  return (
    <>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input aria-label="From date" type="date" style={{ ...input, width: 170 }} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input aria-label="To date" type="date" style={{ ...input, width: 170 }} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {error && <Notice>{error}</Notice>}
      {loading && !data ? <Spinner /> : data && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
            <Stat label="Orders" value={data.totalOrders} />
            <Stat label="Cancellation rate" value={`${data.cancellationRate}%`} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 14 }}>
            {table("Revenue by theatre", ["Theatre", "Orders", "Revenue"], data.byTheatre.map((r) => [name(r.theatreId), r.orders, inr(r.revenue)]))}
            {table("Revenue by category", ["Category", "Qty", "Revenue"], data.byCategory.map((r) => [r.category, r.qty, inr(r.revenue)]))}
            {table("Top items", ["Item", "Qty", "Revenue"], data.topItems.map((r) => [r.name, r.qty, inr(r.revenue)]))}
            {table("Revenue by day", ["Date", "Orders", "Revenue"], data.byDay.map((r) => [r.date, r.orders, inr(r.revenue)]))}
          </div>
        </>
      )}
    </>
  );
}

/* -------------------------- Settings -------------------------- */

type Settings = {
  enabled: boolean;
  maxQtyPerItem: number;
  maxItemsPerOrder: number;
  refundableAfterReady: boolean;
  lowStockThreshold: number;
  lateAfterMinutes: number;
  autoComplete: { enabled: boolean; afterShowStartHours: number };
};

function SettingsTab() {
  const { data, error, loading } = useLoad<{ settings: Settings }>("/admin/food/settings");
  if (loading && !data) return <Spinner />;
  if (error) return <Notice>{error}</Notice>;
  if (!data) return null;
  // Keyed so the form starts from what the server sent.
  return <SettingsForm initial={data.settings} />;
}

function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const num = (key: "maxQtyPerItem" | "maxItemsPerOrder" | "lowStockThreshold" | "lateAfterMinutes") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setS({ ...s, [key]: Number(e.target.value.replace(/[^\d]/g, "")) });
  const check = (label: string, value: boolean, onChange: (v: boolean) => void) => (
    <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 700, color: "var(--admin-text)" }}>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ settings: Settings }>("/admin/food/settings", { method: "PUT", notifyOnError: false, body: JSON.stringify(s) });
      setS(res.settings);
      setMsg({ ok: true, text: "Saved." });
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ ...card, padding: 18, display: "grid", gap: 14, maxWidth: 640 }}>
      {check("Food ordering enabled platform-wide", s.enabled, (v) => setS({ ...s, enabled: v }))}
      {check("Refund food when the booking is cancelled after it is ready", s.refundableAfterReady, (v) => setS({ ...s, refundableAfterReady: v }))}
      {check("Auto-complete uncollected orders after the show starts", s.autoComplete.enabled, (v) => setS({ ...s, autoComplete: { ...s.autoComplete, enabled: v } }))}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Max quantity per item"><input style={input} inputMode="numeric" value={s.maxQtyPerItem} onChange={num("maxQtyPerItem")} /></Field>
        <Field label="Max food items per booking"><input style={input} inputMode="numeric" value={s.maxItemsPerOrder} onChange={num("maxItemsPerOrder")} /></Field>
        <Field label="Low-stock alert at or below"><input style={input} inputMode="numeric" value={s.lowStockThreshold} onChange={num("lowStockThreshold")} /></Field>
        <Field label="Flag pending orders as late after (min)"><input style={input} inputMode="numeric" value={s.lateAfterMinutes} onChange={num("lateAfterMinutes")} /></Field>
        <Field label="Auto-complete after show start (hours)"><input style={input} inputMode="numeric" value={s.autoComplete.afterShowStartHours} onChange={(e) => setS({ ...s, autoComplete: { ...s.autoComplete, afterShowStartHours: Number(e.target.value.replace(/[^\d]/g, "")) } })} /></Field>
      </div>
      {msg && <Notice tone={msg.ok ? "green" : "red"}>{msg.text}</Notice>}
      <div><Btn variant="primary" busy={busy} onClick={save}>Save settings</Btn></div>
    </div>
  );
}
