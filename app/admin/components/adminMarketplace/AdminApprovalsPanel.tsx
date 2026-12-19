"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import UnderlineTabs from "../shared/UnderlineTabs";
import { Badge, Btn, Empty, Modal, Notice, Pager, Spinner, card, errorText, fmtDate, inr, input, label, td, th, useLoad } from "@/components/marketplace/ui";
import { ListingPreview, type ListingDetail } from "@/components/marketplace/ListingPreview";

type Row = {
  id: string;
  title: string;
  listingType: string;
  lifecycle: string;
  submittedAt?: string;
  hasPendingChanges: boolean;
  cancellationRequested: boolean;
  organization: { id: string; name: string; status: string; kyc?: string } | null;
};
type Org = { id: string; name: string; status: string; contactEmail?: string; contactPhone?: string; kyc: { status: string; legalName?: string } } | null;
type Detail = { listing: ListingDetail; organization: Org; reapprovalFields: string[] };

const QUEUES = [
  { key: "pending", label: "Needs review" },
  { key: "edits", label: "Edits to live listings" },
  { key: "all", label: "All listings" },
] as const;

const LIFECYCLES = ["draft", "submitted", "under_review", "changes_requested", "rejected", "scheduled", "published", "disabled", "cancelled", "completed", "archived"];

/** Which decisions make sense for a listing in each state. The server checks them again. */
function decisions(listing: ListingDetail) {
  const l = listing.lifecycle;
  const out: { action: string; text: string; variant: "primary" | "success" | "danger" | "ghost"; needsComment?: boolean }[] = [];
  if (l === "submitted") out.push({ action: "start_review", text: "Start review", variant: "ghost" });
  if (l === "submitted" || l === "under_review") {
    out.push({ action: "approve", text: "Approve", variant: "success" });
    out.push({ action: "request_changes", text: "Request changes", variant: "ghost", needsComment: true });
    out.push({ action: "reject", text: "Reject", variant: "danger", needsComment: true });
  }
  if (listing.hasPendingChanges) {
    out.push({ action: "approve_changes", text: "Approve edits", variant: "success" });
    out.push({ action: "reject_changes", text: "Decline edits", variant: "danger", needsComment: true });
  }
  if (["published", "scheduled"].includes(l)) out.push({ action: "disable", text: "Disable listing", variant: "danger", needsComment: true });
  if (l === "disabled") out.push({ action: "enable", text: "Re-enable", variant: "success" });
  if (["published", "scheduled", "disabled"].includes(l)) out.push({ action: "cancel", text: "Cancel listing", variant: "danger", needsComment: true });
  if (listing.cancellationRequest) out.push({ action: "dismiss_cancellation", text: "Dismiss cancel request", variant: "ghost" });
  if (["completed", "cancelled", "rejected"].includes(l)) out.push({ action: "archive", text: "Archive", variant: "ghost" });
  return out;
}

function ReviewModal({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data, error, loading, reload } = useLoad<Detail>(`/admin/marketplace/listings/${id}`);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ tone: "red" | "green"; text: string } | null>(null);

  async function decide(action: string, needsComment?: boolean) {
    if (needsComment && !comment.trim()) {
      setMessage({ tone: "red", text: "Add a reason. The organizer will see it." });
      return;
    }
    if (["reject", "cancel", "disable"].includes(action) && !window.confirm(`Confirm: ${label(action)} this listing?`)) return;
    setBusy(action);
    setMessage(null);
    try {
      const res = await apiFetch<{ refunds?: { total: number; refunded: number; failed: number; amount: number } | null }>(`/admin/marketplace/listings/${id}/review`, { method: "POST", notifyOnError: false, body: JSON.stringify({ action, comment }) });
      setComment("");
      const r = res?.refunds;
      setMessage({ tone: r?.failed ? "red" : "green", text: r ? `Listing cancelled. ${r.refunded} of ${r.total} bookings were refunded to buyers' wallets (₹${r.amount}).${r.failed ? ` ${r.failed} failed. Retry from the listing.` : ""}` : "Decision saved and recorded in the audit log." });
      reload();
      onChanged();
    } catch (err) {
      setMessage({ tone: "red", text: errorText(err) });
    } finally {
      setBusy("");
    }
  }

  return (
    <Modal title={data?.listing.title || "Listing review"} onClose={onClose} wide>
      {loading && !data && <Spinner />}
      {error && <Notice>{error}</Notice>}
      {data && (
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ ...card, padding: "14px 16px", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--admin-text-muted)" }}>Submitted by</div>
              <Badge status={data.listing.lifecycle} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: "12px 20px" }}>
              {[
                ["Organizer", data.organization?.name || "—"],
                ["Legal name", data.organization?.kyc.legalName || "—"],
                ["Email", data.organization?.contactEmail || "—"],
                ["Phone", data.organization?.contactPhone || "—"],
              ].map(([k, v]) => (
                <div key={k} style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--admin-text-muted)", marginBottom: 2 }}>{k}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--admin-text)", overflowWrap: "anywhere" }}>{v}</div>
                </div>
              ))}
              {data.organization && (
                <>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--admin-text-muted)", marginBottom: 4 }}>Account</div>
                    <Badge status={data.organization.status} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--admin-text-muted)", marginBottom: 4 }}>KYC</div>
                    <Badge status={data.organization.kyc.status} />
                  </div>
                </>
              )}
            </div>
          </div>

          {data.listing.cancellationRequest && <Notice tone="amber">Organizer asked to cancel: {data.listing.cancellationRequest.reason}</Notice>}

          <ListingPreview listing={data.listing} reviewFields={data.reapprovalFields} />

          {message && <Notice tone={message.tone}>{message.text}</Notice>}
          <div style={{ ...card, padding: 16, display: "grid", gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "var(--admin-text)" }}>Your decision</div>
              <div style={{ fontSize: 12.5, color: "var(--admin-text-secondary)", marginTop: 2 }}>The organizer sees your note. It is required to reject, request changes, disable or cancel.</div>
            </div>
            <textarea aria-label="Review comment" style={{ ...input, minHeight: 84, resize: "vertical", fontSize: 13.5, lineHeight: 1.5, padding: 12 }} placeholder="Write a note to the organizer" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              {decisions(data.listing).map((d) => (
                <Btn key={d.action} variant={d.variant} busy={busy === d.action} disabled={Boolean(busy)} style={{ padding: "10px 18px", fontSize: 13.5, fontWeight: 700 }} onClick={() => decide(d.action, d.needsComment)}>{d.text}</Btn>
              ))}
              {!decisions(data.listing).length && <span style={{ fontSize: 13, color: "var(--admin-text-secondary)", fontWeight: 600 }}>No review decision is available in this state.</span>}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function AdminApprovalsPanel() {
  const [queue, setQueue] = useState<(typeof QUEUES)[number]["key"]>("pending");
  const [lifecycle, setLifecycle] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "15" });
  if (queue !== "all") params.set("queue", queue);
  else if (lifecycle) params.set("lifecycle", lifecycle);
  if (type) params.set("type", type);
  if (q.trim()) params.set("q", q.trim());
  if (from) params.set("from", from);
  if (to) params.set("to", `${to}T23:59:59`);

  const { data, error, loading, reload } = useLoad<{ listings: Row[]; total: number; pages: number }>(`/admin/marketplace/listings?${params}`);

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <UnderlineTabs tabs={QUEUES} value={queue} onChange={(k) => { setQueue(k); setPage(1); }} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <input aria-label="Search listings" style={{ ...input, maxWidth: 240 }} placeholder="Search title…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        {queue === "all" && (
          <select aria-label="Status" style={{ ...input, maxWidth: 170 }} value={lifecycle} onChange={(e) => { setLifecycle(e.target.value); setPage(1); }}>
            <option value="">Any status</option>
            {LIFECYCLES.map((l) => <option key={l} value={l}>{label(l)}</option>)}
          </select>
        )}
        <select aria-label="Category" style={{ ...input, maxWidth: 160 }} value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          <option value="event">Events & concerts</option>
          <option value="sports">Sports</option>
          <option value="gaming">Gaming & esports</option>
          <option value="movie">Movie screenings</option>
        </select>
        <input aria-label="Submitted from" type="date" style={{ ...input, maxWidth: 150 }} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <input aria-label="Submitted to" type="date" style={{ ...input, maxWidth: 150 }} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
      </div>

      {error && <Notice>{error}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !data?.listings.length ? <Empty>Nothing here. New submissions will appear in this queue.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Listing", "Category", "Organizer", "Status", "Submitted", "Flags", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.listings.map((r) => (
                <tr key={r.id}>
                  <td style={{ ...td, fontWeight: 800 }}>{r.title}</td>
                  <td style={td}>{label(r.listingType)}</td>
                  <td style={td}>{r.organization?.name || "—"} {r.organization && r.organization.kyc !== "verified" && <Badge status={r.organization.kyc}>KYC {r.organization.kyc}</Badge>}</td>
                  <td style={td}><Badge status={r.lifecycle} /></td>
                  <td style={td}>{fmtDate(r.submittedAt)}</td>
                  <td style={td}>{r.hasPendingChanges && <Badge tone="amber">Edit pending</Badge>} {r.cancellationRequested && <Badge tone="red">Cancel request</Badge>}</td>
                  <td style={td}><Btn onClick={() => setOpen(r.id)}>Review</Btn></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} pages={data.pages} onPage={setPage} />}
      </div>
      {open && <ReviewModal id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}

export { inr };
