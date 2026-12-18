"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Btn, Empty, Modal, Notice, Pager, Spinner, card, errorText, fmtDate, input, label, td, th } from "@/components/marketplace/ui";
import { ListingPreview, type ListingDetail } from "@/components/marketplace/ListingPreview";
import { useOrganizer } from "./OrganizerContext";
import { useOrgLoad } from "./useOrgLoad";

type Row = ListingDetail & { _id: string; sold?: number; availableSeats: number; totalSeats: number };

const REVIEW_STATES = ["submitted", "under_review", "changes_requested", "rejected"];

export default function ListingsPanel({ mode }: { mode: "all" | "approvals" }) {
  const { orgFetch, can, active } = useOrganizer();
  const [lifecycle, setLifecycle] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Row | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ tone: "red" | "green"; text: string } | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "15" });
  if (mode === "all" && lifecycle) params.set("lifecycle", lifecycle);
  if (mode === "approvals" && lifecycle) params.set("lifecycle", lifecycle);
  if (q.trim()) params.set("q", q.trim());
  const { data, error, loading, reload } = useOrgLoad<{ listings: Row[]; pages: number }>(`/organizer/listings?${params}`);
  const rows = (data?.listings || []).filter((l) => mode === "all" || REVIEW_STATES.includes(l.lifecycle) || l.hasPendingChanges || l.cancellationRequest);
  const writable = active?.organization.status === "active";

  async function act(id: string, action: string, ask?: string) {
    let comment = "";
    if (ask) {
      const answer = window.prompt(ask);
      if (answer === null) return;
      comment = answer;
    }
    setBusy(`${id}:${action}`);
    setMsg(null);
    try {
      await orgFetch(`/organizer/listings/${id}/action`, { method: "POST", notifyOnError: false, body: JSON.stringify({ action, comment }) });
      setMsg({ tone: "green", text: "Done." });
      reload();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy("");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this draft? This cannot be undone.")) return;
    try {
      await orgFetch(`/organizer/listings/${id}`, { method: "DELETE", notifyOnError: false });
      reload();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    }
  }

  const actions = (l: Row) => {
    const out: React.ReactNode[] = [];
    const id = l._id;
    const b = (key: string, text: string, fn: () => void, variant: "ghost" | "primary" | "danger" = "ghost") => (
      <Btn key={key} variant={variant} busy={busy === `${id}:${key}`} disabled={Boolean(busy) || !writable} onClick={fn}>{text}</Btn>
    );
    if (can("listing.update") && !["submitted", "under_review", "cancelled", "completed", "archived"].includes(l.lifecycle)) out.push(<Link key="edit" href={`/organizer/listings/${id}`}><Btn>Edit</Btn></Link>);
    if (can("listing.submit")) {
      if (["draft", "changes_requested", "rejected"].includes(l.lifecycle)) out.push(b("submit", l.lifecycle === "draft" ? "Submit" : "Resubmit", () => act(id, "submit"), "primary"));
      if (["published", "scheduled"].includes(l.lifecycle)) out.push(b("disable", "Pause", () => act(id, "disable", "Why are you pausing this listing? (optional)")));
      if (l.lifecycle === "disabled" && l.disabledBy !== "admin") out.push(b("enable", "Resume", () => act(id, "enable")));
      if (["published", "scheduled", "disabled"].includes(l.lifecycle) && !l.cancellationRequest) out.push(b("request_cancel", "Request cancellation", () => act(id, "request_cancel", "Why does this listing need to be cancelled?"), "danger"));
      if (["completed", "cancelled", "rejected"].includes(l.lifecycle)) out.push(b("archive", "Archive", () => act(id, "archive")));
    }
    if (l.lifecycle === "draft" && can("listing.update")) out.push(<Btn key="del" variant="danger" disabled={!writable} onClick={() => remove(id)}>Delete</Btn>);
    return out;
  };

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>{mode === "all" ? "My listings" : "Approval status"}</h1>
        {can("listing.create") && mode === "all" && <Link href="/organizer/listings/new" style={{ marginLeft: "auto" }}><Btn variant="primary">Create listing</Btn></Link>}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input aria-label="Search listings" style={{ ...input, maxWidth: 240 }} placeholder="Search title…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="Status" style={{ ...input, maxWidth: 190 }} value={lifecycle} onChange={(e) => { setLifecycle(e.target.value); setPage(1); }}>
          <option value="">Any status</option>
          {["draft", "submitted", "under_review", "changes_requested", "rejected", "scheduled", "published", "disabled", "cancelled", "completed", "archived"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {error && <Notice>{error}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !rows.length ? <Empty>{mode === "all" ? "No listings yet. Create your first one." : "Nothing is waiting on review."}</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Listing", "Type", "Status", "Starts", mode === "all" ? "Sold" : "Review note", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l._id}>
                  <td style={{ ...td, fontWeight: 800 }}>{l.title}{l.hasPendingChanges && <> <Badge tone="amber">Edit in review</Badge></>}{l.cancellationRequest && <> <Badge tone="red">Cancel requested</Badge></>}</td>
                  <td style={td}>{label(l.listingType)}</td>
                  <td style={td}><Badge status={l.lifecycle} />{l.disabledBy === "admin" && <div style={{ fontSize: 10.5, color: "var(--status-failed)" }}>Disabled by EpicShow</div>}</td>
                  <td style={td}>{fmtDate(l.startDateTime)}</td>
                  <td style={{ ...td, maxWidth: 260 }}>{mode === "all" ? `${l.totalSeats - l.availableSeats} / ${l.totalSeats}` : l.review?.comment || "—"}</td>
                  <td style={{ ...td, display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <Btn onClick={() => setDetail(l)}>{mode === "all" ? "Preview" : "History"}</Btn>
                    {actions(l)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} pages={data.pages} onPage={setPage} />}
      </div>
      {detail && <Modal title={detail.title} wide onClose={() => setDetail(null)}><ListingPreview listing={detail} /></Modal>}
    </div>
  );
}
