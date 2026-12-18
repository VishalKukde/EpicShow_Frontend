"use client";

import { useState } from "react";
import { Btn, Empty, Modal, Notice, Pager, Spinner, card, fmtDate, input, td, th, useLoad } from "@/components/marketplace/ui";

type Log = {
  _id: string;
  actorName: string;
  actorRole: string;
  organizationId?: { _id: string; name: string } | null;
  resourceType: string;
  resourceLabel: string;
  action: string;
  before: unknown;
  after: unknown;
  meta: unknown;
  createdAt: string;
};

export default function AdminAuditPanel() {
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Log | null>(null);

  const params = new URLSearchParams({ page: String(page), limit: "25" });
  if (q.trim()) params.set("q", q.trim());
  if (action.trim()) params.set("action", action.trim());
  if (resourceType) params.set("resourceType", resourceType);
  if (from) params.set("from", from);
  if (to) params.set("to", `${to}T23:59:59`);
  const { data, error, loading } = useLoad<{ logs: Log[]; pages: number }>(`/admin/marketplace/audit-logs?${params}`);

  const reset = (fn: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { fn(e.target.value); setPage(1); };

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <input aria-label="Search resource" style={{ ...input, maxWidth: 220 }} placeholder="Search resource name…" value={q} onChange={reset(setQ)} />
        <input aria-label="Action prefix" style={{ ...input, maxWidth: 190 }} placeholder="Action, e.g. listing." value={action} onChange={reset(setAction)} />
        <select aria-label="Resource type" style={{ ...input, maxWidth: 170 }} value={resourceType} onChange={reset(setResourceType)}>
          <option value="">All resources</option>
          {["listing", "organization", "payout", "team", "settings", "report"].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input aria-label="From" type="date" style={{ ...input, maxWidth: 150 }} value={from} onChange={reset(setFrom)} />
        <input aria-label="To" type="date" style={{ ...input, maxWidth: 150 }} value={to} onChange={reset(setTo)} />
      </div>
      {error && <Notice>{error}</Notice>}
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : !data?.logs.length ? <Empty>No audit entries match.</Empty> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["When", "Actor", "Role", "Organization", "Action", "Resource", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.logs.map((l) => (
                <tr key={l._id}>
                  <td style={td}>{fmtDate(l.createdAt)}</td>
                  <td style={{ ...td, fontWeight: 700 }}>{l.actorName || "System"}</td>
                  <td style={td}>{l.actorRole}</td>
                  <td style={td}>{l.organizationId?.name || "—"}</td>
                  <td style={{ ...td, fontFamily: "monospace" }}>{l.action}</td>
                  <td style={td}>{l.resourceType}: {l.resourceLabel || "—"}</td>
                  <td style={td}>{(l.before || l.after || l.meta) ? <Btn onClick={() => setOpen(l)}>Details</Btn> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} pages={data.pages} onPage={setPage} />}
      </div>
      {open && (
        <Modal title={open.action} onClose={() => setOpen(null)}>
          {(["before", "after", "meta"] as const).map((k) => open[k] ? (
            <div key={k} style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: 11, textTransform: "uppercase", color: "var(--admin-text-secondary)" }}>{k}</strong>
              <pre style={{ margin: "4px 0 0", padding: 10, background: "var(--admin-soft)", borderRadius: 10, fontSize: 11.5, color: "var(--admin-text)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{JSON.stringify(open[k], null, 2)}</pre>
            </div>
          ) : null)}
        </Modal>
      )}
    </div>
  );
}
