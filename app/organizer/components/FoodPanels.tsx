"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, Download, Printer, Search } from "lucide-react";
import { getFoodSocket } from "@/lib/foodSocket";
import { apiDownload } from "@/lib/api";
import { Badge, Btn, Empty, Field, Modal, Notice, Pager, Spinner, Stat, card, errorText, fmtDate, inr, input, td, th } from "@/components/marketplace/ui";
import { FOOD_CATEGORY_LABEL, foodGroupOf, type FoodCategory, type FoodGroup, type FoodItem, type FoodOrder, type FoodOrderStatus, type FoodTemplate } from "@/types/Food";
import { useOrganizer } from "./OrganizerContext";
import { useOrgLoad } from "./useOrgLoad";

type Theatre = { id: string; name: string; foodEnabled: boolean };
type OrdersResponse = { orders: FoodOrder[]; counts: Record<FoodOrderStatus, number>; page: number; limit: number; total: number };

const LIVE_POLL_MS = 20_000;

/** One short tone for a new order. Browsers may block audio until the page has been clicked; that is fine. */
const beep = () => {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    osc.onended = () => void ctx.close();
  } catch {
    /* no audio available */
  }
};

/** Re-runs `reload` when an order arrives or changes for this organization, and on a slow timer as a fallback. */
function useFoodLive(reload: () => void, onNew?: () => void) {
  const reloadRef = useRef(reload);
  const onNewRef = useRef(onNew);
  useEffect(() => {
    reloadRef.current = reload;
    onNewRef.current = onNew;
  });

  useEffect(() => {
    const handleNew = () => {
      onNewRef.current?.();
      reloadRef.current();
    };
    const handleStatus = () => reloadRef.current();
    const socket = getFoodSocket();
    socket.on("org:food:new", handleNew);
    socket.on("org:food:status", handleStatus);
    const timer = window.setInterval(() => reloadRef.current(), LIVE_POLL_MS);
    return () => {
      socket.off("org:food:new", handleNew);
      socket.off("org:food:status", handleStatus);
      window.clearInterval(timer);
    };
  }, []);
}

/** Pending-order count for the sidebar badge. Null when the member cannot see food orders. */
export function useFoodPendingCount() {
  const { can } = useOrganizer();
  const allowed = can("food.view");
  const { data, reload } = useOrgLoad<OrdersResponse>(allowed ? "/organizer/food/orders?status=pending&limit=1" : null);
  useFoodLive(reload);
  return allowed ? data?.counts.pending ?? 0 : null;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function printSlip(order: FoodOrder) {
  const win = window.open("", "_blank", "width=380,height=560");
  if (!win) return;
  const rows = order.items.map((l) => `<tr><td>${escapeHtml(l.name)} × ${l.qty}</td><td style="text-align:right">₹${(l.price * l.qty).toFixed(2)}</td></tr>`).join("");
  win.document.write(`<!doctype html><title>${escapeHtml(order.orderNo)}</title>
<body style="font-family:monospace;font-size:13px;padding:12px">
<h2 style="margin:0">${escapeHtml(order.orderNo)}</h2>
<p style="margin:4px 0">${escapeHtml(order.customerName || "Guest")}<br>${escapeHtml(order.movieTitle)}<br>${escapeHtml(order.screenName)} · ${order.showStartsAt ? escapeHtml(fmtDate(order.showStartsAt)) : ""}</p>
<hr><table style="width:100%">${rows}</table><hr>
<p><b>Total ₹${order.totalAmount.toFixed(2)}</b></p>
<p>Booking ${escapeHtml(order.bookingId)}</p></body>`);
  win.document.close();
  win.focus();
  win.print();
}

const NEXT: Partial<Record<FoodOrderStatus, { to: "ready" | "completed"; label: string }>> = {
  pending: { to: "ready", label: "Mark as Ready" },
  ready: { to: "completed", label: "Mark as Completed" },
};

/* ------------------------------------------------------------------ */
/* Food Orders                                                         */
/* ------------------------------------------------------------------ */

export function FoodOrdersPanel() {
  const { orgFetch, can, active } = useOrganizer();
  const canFulfil = can("food.fulfil");
  const canExport = can("food.report");

  const [status, setStatus] = useState<FoodOrderStatus>("pending");
  const [theatre, setTheatre] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [sound, setSound] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);

  const theatres = useOrgLoad<{ theatres: Theatre[] }>("/organizer/food/theatres");

  const filters = new URLSearchParams({ status, page: String(page), limit: "20" });
  if (theatre) filters.set("theatreId", theatre);
  if (q.trim()) filters.set("q", q.trim());
  if (from) filters.set("from", from);
  if (to) filters.set("to", to);
  const { data, error, loading, reload } = useOrgLoad<OrdersResponse>(`/organizer/food/orders?${filters}`);

  // Orders that arrive while the screen is open get a NEW tag until the next change.
  const knownIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!data) return;
    const incoming = data.orders.filter((o) => !knownIds.current.has(o.id) && knownIds.current.size > 0).map((o) => o.id);
    data.orders.forEach((o) => knownIds.current.add(o.id));
    if (incoming.length) {
      const timer = window.setTimeout(() => setFresh((prev) => new Set([...prev, ...incoming])), 0);
      return () => window.clearTimeout(timer);
    }
  }, [data]);

  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);
  const onNew = useCallback(() => {
    if (soundRef.current) beep();
  }, []);
  useFoodLive(reload, onNew);

  async function advance(order: FoodOrder) {
    const step = NEXT[order.status];
    if (!step) return;
    setBusyId(order.id);
    setActionError("");
    try {
      await orgFetch(`/organizer/food/orders/${order.id}/status`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ status: step.to }) });
      setFresh((prev) => {
        const next = new Set(prev);
        next.delete(order.id);
        return next;
      });
      reload();
    } catch (err) {
      setActionError(errorText(err));
      reload();
    } finally {
      setBusyId("");
    }
  }

  async function exportCsv() {
    if (!from || !to) {
      setActionError("Choose a From and To date to export.");
      return;
    }
    setExporting(true);
    setActionError("");
    try {
      const params = new URLSearchParams({ from, to });
      if (theatre) params.set("theatreId", theatre);
      const { blob } = await apiDownload(`/organizer/food/orders/export?${params}`, { headers: { "x-organization-id": active?.organization.id || "" }, notifyOnError: false });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "food-orders.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setExporting(false);
    }
  }

  const tabs: { key: FoodOrderStatus; label: string }[] = [
    { key: "pending", label: "Pending" },
    { key: "ready", label: "Ready" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];
  const pages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 40, maxWidth: 1100 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: "var(--admin-text)" }}>Food orders</h1>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--admin-text-muted)" }}>⟳ live</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label={sound ? "Mute new order sound" : "Turn on new order sound"}>
            {sound ? <Bell size={14} /> : <BellOff size={14} />}
          </Btn>
          {canExport && (
            <Btn onClick={exportCsv} busy={exporting}>
              <Download size={13} style={{ verticalAlign: -2 }} /> Export CSV
            </Btn>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
        <select aria-label="Theatre" value={theatre} onChange={(e) => { setTheatre(e.target.value); setPage(1); }}>
          <option value="">All theatres</option>
          {theatres.data?.theatres.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: 12, color: "var(--admin-text-muted)" }} />
          <input aria-label="Search by order or booking number" placeholder="Order / booking no." style={{ ...input, paddingLeft: 30 }} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <input aria-label="From date" type="date" style={input} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <input aria-label="To date" type="date" style={input} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
      </div>

      <div role="tablist" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {tabs.map((t) => (
          <Btn key={t.key} variant={status === t.key ? "primary" : "ghost"} role="tab" aria-selected={status === t.key} onClick={() => { setStatus(t.key); setPage(1); }}>
            {t.label} ({data?.counts[t.key] ?? 0})
          </Btn>
        ))}
      </div>

      {(error || actionError) && <Notice>{actionError || error}</Notice>}

      {loading && !data ? (
        <Spinner />
      ) : !data?.orders.length ? (
        <div style={card}><Empty>No {status} orders.</Empty></div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {data.orders.map((order) => {
            const step = NEXT[order.status];
            return (
              <article key={order.id} style={{ ...card, padding: 14, display: "grid", gap: 8 }} aria-label={`Order ${order.orderNo}`}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {fresh.has(order.id) && <Badge tone="blue">NEW</Badge>}
                  <strong style={{ color: "var(--admin-text)" }}>Order {order.orderNo}</strong>
                  <span style={{ fontSize: 12, color: "var(--admin-text-secondary)" }}>· Booking {order.bookingId.slice(-8)}</span>
                  <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--admin-text-secondary)" }}>{fmtDate(order.createdAt)}</span>
                </div>
                <div style={{ fontSize: 12.5, color: "var(--admin-text-secondary)", fontWeight: 600 }}>
                  {order.customerName || "Guest"} · {order.movieTitle} · {order.screenName}{order.showStartsAt ? ` · ${fmtDate(order.showStartsAt)}` : ""}
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--admin-text)" }}>
                  {order.items.map((l) => <li key={l.foodItemId}>{l.name} × {l.qty}</li>)}
                </ul>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <strong style={{ color: "var(--admin-text)" }}>Total {inr(order.totalAmount)}</strong>
                  <Badge status={order.status} />
                  <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                    <Btn onClick={() => printSlip(order)} aria-label={`Print slip for ${order.orderNo}`}><Printer size={13} style={{ verticalAlign: -2 }} /> Print</Btn>
                    {canFulfil && step && (
                      <Btn variant="primary" busy={busyId === order.id} onClick={() => advance(order)}>{step.label}</Btn>
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Pager page={page} pages={pages} onPage={setPage} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Food Menu                                                           */
/* ------------------------------------------------------------------ */

type ItemForm = { id?: string; name: string; category: FoodCategory; price: string; image: string; stock: string; description: string; theatreIds: string[] };
const EMPTY_FORM: ItemForm = { name: "", category: "snacks", price: "", image: "", stock: "", description: "", theatreIds: [] };

/** Pick one or more theatres. Hidden when the organization has only one. */
function TheatreChecklist({ theatres, value, onChange }: { theatres: Theatre[]; value: string[]; onChange: (ids: string[]) => void }) {
  if (theatres.length < 2) return null;
  const all = value.length === theatres.length;
  return (
    <fieldset style={{ border: "1px solid var(--admin-border)", borderRadius: 12, padding: "8px 12px", margin: 0 }}>
      <legend style={{ fontSize: 11, fontWeight: 800, color: "var(--admin-text-secondary)", padding: "0 6px" }}>Add to theatres</legend>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", maxHeight: 96, overflowY: "auto" }}>
        <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, fontWeight: 800, color: "var(--admin-text)" }}>
          <input type="checkbox" checked={all} onChange={() => onChange(all ? value.slice(0, 1) : theatres.map((t) => t.id))} /> All theatres
        </label>
        {theatres.map((t) => (
          <label key={t.id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12.5, fontWeight: 600, color: "var(--admin-text)" }}>
            <input
              type="checkbox"
              checked={value.includes(t.id)}
              // At least one theatre must stay ticked.
              onChange={() => onChange(value.includes(t.id) ? (value.length > 1 ? value.filter((x) => x !== t.id) : value) : [...value, t.id])}
            />
            {t.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FoodMenuPanel() {
  const { orgFetch, can } = useOrganizer();
  const canManage = can("food.manage");

  const theatres = useOrgLoad<{ theatres: Theatre[] }>("/organizer/food/theatres");
  const [pickedTheatre, setPickedTheatre] = useState("");
  const theatre = pickedTheatre || theatres.data?.theatres[0]?.id || "";

  const { data, error, loading, reload } = useOrgLoad<{ items: FoodItem[] }>(theatre ? `/organizer/food/items?theatreId=${encodeURIComponent(theatre)}` : null);
  const [form, setForm] = useState<ItemForm | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [group, setGroup] = useState<"all" | FoodGroup>("all");

  const stockText = (item: FoodItem) => edits[item.id] ?? (item.stock === null ? "" : String(item.stock));

  async function run(fn: () => Promise<unknown>) {
    setActionError("");
    try {
      await fn();
      reload();
    } catch (err) {
      setActionError(errorText(err));
    }
  }

  const toggle = (item: FoodItem) =>
    run(() => orgFetch(`/organizer/food/items/${item.id}/stock`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ isAvailable: !item.isAvailable }) }));
  const soldOut = (item: FoodItem) =>
    run(() => orgFetch(`/organizer/food/items/${item.id}/stock`, { method: "PATCH", notifyOnError: false, body: JSON.stringify({ outOfStock: true }) }));
  const remove = (item: FoodItem) => {
    if (!window.confirm(`Delete ${item.name}? Past orders keep their details.`)) return;
    void run(() => orgFetch(`/organizer/food/items/${item.id}`, { method: "DELETE", notifyOnError: false }));
  };

  async function saveBulk() {
    const updates = Object.entries(edits).map(([id, stock]) => ({ id, stock: stock.trim() === "" ? null : Number(stock) }));
    setBulkBusy(true);
    await run(async () => {
      await orgFetch("/organizer/food/items-stock", { method: "PATCH", notifyOnError: false, body: JSON.stringify({ updates }) });
      setEdits({});
    });
    setBulkBusy(false);
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    setFormError("");
    try {
      const body = {
        name: form.name,
        category: form.category,
        price: form.price,
        image: form.image,
        description: form.description,
        stock: form.stock.trim() === "" ? null : Number(form.stock),
        ...(form.id ? {} : { theatreIds: form.theatreIds.length ? form.theatreIds : [theatre] }),
      };
      await orgFetch(form.id ? `/organizer/food/items/${form.id}` : "/organizer/food/items", {
        method: form.id ? "PATCH" : "POST",
        notifyOnError: false,
        body: JSON.stringify(body),
      });
      setForm(null);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  const edit = (item: FoodItem) =>
    setForm({ id: item.id, name: item.name, category: item.category, price: String(item.price), image: item.image, stock: item.stock === null ? "" : String(item.stock), description: item.description, theatreIds: [item.theatreId] });

  const dirty = Object.keys(edits).length;

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 40, maxWidth: 1100 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: "var(--admin-text)" }}>Food menu</h1>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select aria-label="Theatre" value={theatre} onChange={(e) => { setPickedTheatre(e.target.value); setEdits({}); }}>
            {theatres.data?.theatres.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          {canManage && theatre && <Btn onClick={() => setShowTemplates(true)}>Add from templates</Btn>}
          {canManage && theatre && <Btn variant="primary" onClick={() => { setFormError(""); setForm({ ...EMPTY_FORM, theatreIds: [theatre] }); }}>Add item</Btn>}
        </div>
      </div>

      {theatres.data && theatres.data.theatres.length === 0 && (
        <Notice tone="amber">No theatre is assigned to your organization yet. Ask EpicShow support to link your theatre.</Notice>
      )}
      {(error || actionError) && <Notice>{actionError || error}</Notice>}
      {dirty > 0 && (
        <Notice tone="blue">
          {dirty} unsaved stock {dirty === 1 ? "change" : "changes"}{" "}
          <Btn variant="primary" busy={bulkBusy} onClick={saveBulk} style={{ marginLeft: 8 }}>Save stock</Btn>{" "}
          <Btn onClick={() => setEdits({})}>Discard</Btn>
        </Notice>
      )}

      <div role="tablist" aria-label="Menu group" style={{ display: "flex", gap: 8 }}>
        {([["all", "All"], ["food", "Food"], ["beverage", "Beverages"]] as const).map(([key, text]) => (
          <Btn key={key} variant={group === key ? "primary" : "ghost"} role="tab" aria-selected={group === key} onClick={() => setGroup(key)}>{text}</Btn>
        ))}
      </div>

      {loading && !data ? (
        <Spinner />
      ) : !data?.items.length ? (
        theatre ? (
          <div style={card}>
            <Empty>No items yet.</Empty>
            {canManage && <div style={{ textAlign: "center", paddingBottom: 24 }}><Btn variant="primary" onClick={() => setShowTemplates(true)}>Start from templates</Btn></div>}
          </div>
        ) : null
      ) : (
        <div style={{ ...card, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Item</th><th style={th}>Category</th><th style={th}>Price</th><th style={th}>Stock</th><th style={th}>Available</th>
                {canManage && <th style={th}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.items.filter((item) => group === "all" || foodGroupOf(item.category) === group).map((item) => (
                <tr key={item.id}>
                  <td style={td}>
                    <strong>{item.name}</strong>
                    {item.disabledByAdmin && <div style={{ fontSize: 11, color: "var(--status-failed)" }}>Disabled by EpicShow{item.disabledReason ? `: ${item.disabledReason}` : ""}</div>}
                  </td>
                  <td style={td}>{FOOD_CATEGORY_LABEL[item.category]}</td>
                  <td style={td}>{inr(item.price)}</td>
                  <td style={td}>
                    {canManage ? (
                      <input aria-label={`Stock for ${item.name}`} placeholder="∞" inputMode="numeric" style={{ ...input, width: 80 }} value={stockText(item)} onChange={(e) => setEdits((p) => ({ ...p, [item.id]: e.target.value.replace(/[^\d]/g, "") }))} />
                    ) : item.stock === null ? "Unlimited" : item.stock}
                  </td>
                  <td style={td}>
                    {canManage ? (
                      <Btn onClick={() => toggle(item)} disabled={item.disabledByAdmin} aria-pressed={item.isAvailable}>{item.isAvailable ? "On" : "Off"}</Btn>
                    ) : <Badge tone={item.isAvailable ? "green" : "grey"}>{item.isAvailable ? "On" : "Off"}</Badge>}
                  </td>
                  {canManage && (
                    <td style={td}>
                      <span style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => soldOut(item)} disabled={item.soldOut}>Out of stock</Btn>
                        <Btn onClick={() => edit(item)}>Edit</Btn>
                        <Btn variant="danger" onClick={() => remove(item)}>Delete</Btn>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showTemplates && theatre && (
        <TemplatePicker
          theatre={theatre}
          theatres={theatres.data?.theatres ?? []}
          onClose={() => setShowTemplates(false)}
          onAdded={() => {
            setShowTemplates(false);
            reload();
          }}
        />
      )}

      {form && (
        <Modal title={form.id ? "Edit item" : "Add item"} onClose={() => setForm(null)}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Name" span><input style={input} value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FoodCategory })}>
                {(Object.keys(FOOD_CATEGORY_LABEL) as (FoodCategory | "all")[]).filter((c): c is FoodCategory => c !== "all").map((c) => <option key={c} value={c}>{FOOD_CATEGORY_LABEL[c]}</option>)}
              </select>
            </Field>
            <Field label="Price (₹)"><input style={input} inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
            <Field label="Stock" hint="Leave blank for unlimited"><input style={input} inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value.replace(/[^\d]/g, "") })} /></Field>
            <Field label="Image URL"><input style={input} placeholder="https://" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /></Field>
            <Field label="Description" span hint="For a combo, list what is included."><textarea style={{ ...input, minHeight: 64 }} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            {!form.id && (
              <div style={{ gridColumn: "1 / -1" }}>
                <TheatreChecklist theatres={theatres.data?.theatres ?? []} value={form.theatreIds} onChange={(ids) => setForm({ ...form, theatreIds: ids })} />
              </div>
            )}
          </div>
          {formError && <div style={{ marginTop: 12 }}><Notice>{formError}</Notice></div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <Btn onClick={() => setForm(null)}>Cancel</Btn>
            <Btn variant="primary" busy={saving} onClick={save}>Save</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Template picker                                                     */
/* ------------------------------------------------------------------ */

function TemplatePicker({ theatre, theatres, onClose, onAdded }: { theatre: string; theatres: Theatre[]; onClose: () => void; onAdded: () => void }) {
  const { orgFetch } = useOrganizer();
  const { data, error, loading } = useOrgLoad<{ templates: FoodTemplate[] }>(`/organizer/food/templates?theatreId=${encodeURIComponent(theatre)}`);
  const [group, setGroup] = useState<"all" | FoodGroup>("all");
  const [category, setCategory] = useState<"all" | FoodCategory>("all");
  const [q, setQ] = useState("");
  // templateId -> price text. Presence in the map means the template is ticked.
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [targets, setTargets] = useState<string[]>([theatre]);

  const all = data?.templates ?? [];
  const inGroup = all.filter((t) => group === "all" || foodGroupOf(t.category) === group);
  const categories = Array.from(new Set(inGroup.map((t) => t.category)));
  const visible = inGroup
    .filter((t) => category === "all" || t.category === category)
    .filter((t) => !q.trim() || t.name.toLowerCase().includes(q.trim().toLowerCase()));
  const selectable = visible.filter((t) => !t.added);
  const count = Object.keys(picked).length;

  const toggle = (t: FoodTemplate) =>
    setPicked((p) => {
      const next = { ...p };
      if (t.id in next) delete next[t.id];
      else next[t.id] = String(t.suggestedPrice);
      return next;
    });
  const toggleAll = () =>
    setPicked((p) => {
      const everySelected = selectable.length > 0 && selectable.every((t) => t.id in p);
      const next = { ...p };
      selectable.forEach((t) => (everySelected ? delete next[t.id] : (next[t.id] = next[t.id] ?? String(t.suggestedPrice))));
      return next;
    });

  async function add() {
    setBusy(true);
    setMessage("");
    try {
      const items = Object.entries(picked).map(([templateId, price]) => ({ templateId, price }));
      await orgFetch("/organizer/food/items/from-templates", { method: "POST", notifyOnError: false, body: JSON.stringify({ theatreIds: targets, items }) });
      onAdded();
    } catch (err) {
      setMessage(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Add from templates" onClose={onClose} wide>
      <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "var(--admin-text-secondary)" }}>
        Tick the items you sell, set your price, and add them in one go. You can edit or remove each item afterwards.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        {([["all", "All"], ["food", "Food"], ["beverage", "Beverages"]] as const).map(([key, text]) => (
          <Btn key={key} variant={group === key ? "primary" : "ghost"} onClick={() => { setGroup(key); setCategory("all"); }}>{text}</Btn>
        ))}
        <input aria-label="Search templates" placeholder="Search…" style={{ ...input, maxWidth: 200, marginLeft: "auto" }} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "nowrap", overflowX: "auto", paddingBottom: 6, marginBottom: 8 }}>
        <Btn variant={category === "all" ? "primary" : "ghost"} onClick={() => setCategory("all")}>All categories</Btn>
        {categories.map((c) => <Btn key={c} variant={category === c ? "primary" : "ghost"} onClick={() => setCategory(c)}>{FOOD_CATEGORY_LABEL[c]}</Btn>)}
      </div>

      <div style={{ marginBottom: 10 }}>
        <TheatreChecklist theatres={theatres} value={targets} onChange={setTargets} />
      </div>
      {(error || message) && <Notice>{message || error}</Notice>}
      {/* Fixed height: filtering never resizes the dialog. */}
      <div style={{ height: "38vh", minHeight: 220, overflow: "auto", border: "1px solid var(--admin-border)", borderRadius: 12 }}>
        {loading && !data ? <Spinner /> : !visible.length ? <Empty>No templates match.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 480 }}>
            <thead>
              <tr>
                <th style={{ ...th, width: 36, position: "sticky", top: 0, background: "var(--admin-surface)" }}>
                  <input type="checkbox" aria-label="Select all shown" checked={selectable.length > 0 && selectable.every((t) => t.id in picked)} onChange={toggleAll} disabled={!selectable.length} />
                </th>
                {["Item", "Category", "Your price (₹)"].map((h) => <th key={h} style={{ ...th, position: "sticky", top: 0, background: "var(--admin-surface)" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => (
                <tr key={t.id} style={{ opacity: t.added ? 0.55 : 1 }}>
                  <td style={td}><input type="checkbox" aria-label={`Select ${t.name}`} checked={t.id in picked} disabled={t.added} onChange={() => toggle(t)} /></td>
                  <td style={td}>
                    <strong>{t.name}</strong> {t.added && <Badge tone="green">Added</Badge>}
                    {t.description && <div style={{ fontSize: 11.5, color: "var(--admin-text-secondary)" }}>{t.description}</div>}
                  </td>
                  <td style={td}>{FOOD_CATEGORY_LABEL[t.category]}</td>
                  <td style={td}>
                    <input aria-label={`Price for ${t.name}`} inputMode="decimal" style={{ ...input, width: 90 }} disabled={!(t.id in picked)} value={picked[t.id] ?? String(t.suggestedPrice)} onChange={(e) => setPicked((p) => ({ ...p, [t.id]: e.target.value.replace(/[^\d.]/g, "") }))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, marginTop: 14 }}>
        <span style={{ marginRight: "auto", fontSize: 12.5, fontWeight: 700, color: "var(--admin-text-secondary)" }}>{count} selected{targets.length > 1 ? ` · ${targets.length} theatres` : ""}</span>
        <Btn onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" busy={busy} disabled={count === 0} onClick={add}>Add {count || ""} {count === 1 ? "item" : "items"}</Btn>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Overview widget                                                     */
/* ------------------------------------------------------------------ */

export function FoodSummaryWidget() {
  const { can } = useOrganizer();
  const allowed = can("food.view");
  const { data, reload } = useOrgLoad<{ orders: number; pendingNow: number; revenue: number; topItems: { name: string; qty: number }[] }>(allowed ? "/organizer/food/summary" : null);
  useFoodLive(reload);
  if (!allowed || !data) return null;
  return (
    <section aria-label="Food today" style={{ display: "grid", gap: 10 }}>
      <h2 style={{ margin: 0, fontSize: 15, fontWeight: 900, color: "var(--admin-text)" }}>Food today</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
        <Stat label="Orders" value={data.orders} />
        <Stat label="Pending now" value={data.pendingNow} />
        <Stat label="Food revenue" value={inr(data.revenue)} />
        <Stat label="Top items" value={<span style={{ fontSize: 13 }}>{data.topItems.map((t) => `${t.name} ×${t.qty}`).join(", ") || "—"}</span>} />
      </div>
    </section>
  );
}
