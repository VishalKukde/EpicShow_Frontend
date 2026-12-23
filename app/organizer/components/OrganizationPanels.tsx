"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge, Btn, Empty, Field, Modal, Notice, Pager, Spinner, card, errorText, fmtDate, input, label, td, th } from "@/components/marketplace/ui";
import { useOrganizer } from "./OrganizerContext";
import { useOrgLoad } from "./useOrgLoad";

type Member = { id: string; role: string; status: string; listingIds: string[]; user: { id: string; name: string; email: string; lastLogin?: string } };
type DoorStaff = { staffId: string | null; id: string; name: string; enabled: boolean; listingIds: string[]; lastUsedAt?: string | null };

export function TeamPanel() {
  const { orgFetch, active } = useOrganizer();
  const { data, error, loading, reload } = useOrgLoad<{ roles: string[]; members: Member[] }>("/organizer/team");
  const door = useOrgLoad<{ scanCode: string; staff: DoorStaff[] }>("/organizer/scanner-staff");
  const listings = useOrgLoad<{ listings: { _id: string; title: string }[] }>("/organizer/listings?limit=50");
  const [activityPage, setActivityPage] = useState(1);
  const activity = useOrgLoad<{ logs: { _id: string; action: string; actorName: string; actorRole: string; createdAt: string }[]; total: number; pages: number }>(`/organizer/activity?page=${activityPage}&limit=10`);
  const [shown, setShown] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ tone: "red" | "green"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const writable = active?.organization.status === "active";
  const [issued, setIssued] = useState<{ name: string; staffId: string } | null>(null);
  const [editing, setEditing] = useState<DoorStaff | null>(null);
  const [editIds, setEditIds] = useState<string[]>([]);
  const [newStaff, setNewStaff] = useState({ name: "", listingIds: [] as string[] });
  const [copied, setCopied] = useState("");
  const scanUrl = door.data?.scanCode && typeof window !== "undefined" ? `${window.location.origin}/scan/${door.data.scanCode}` : "";
  const copy = (text: string, key: string) => navigator.clipboard?.writeText(text).then(() => { setCopied(key); window.setTimeout(() => setCopied(""), 1800); });

  async function doorCall(path: string, method: string, body?: object, show?: (res: { staffId?: string; staff?: DoorStaff }) => void) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await orgFetch<{ staffId?: string; staff?: DoorStaff }>(path, { method, notifyOnError: false, ...(body && { body: JSON.stringify(body) }) });
      show?.(res);
      door.reload();
      activity.reload();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }
  async function call(path: string, method: string, body?: object) {
    setBusy(true);
    setMsg(null);
    try {
      await orgFetch(path, { method, notifyOnError: false, ...(body && { body: JSON.stringify(body) }) });
      setMsg({ tone: "green", text: "Team updated." });
      reload();
      activity.reload();
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32 }}>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Team & staff access</h1>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {error && <Notice>{error}</Notice>}
      <section style={{ ...card, padding: 18, display: "grid", gap: 14 }}>
        <div>
          <strong style={{ fontSize: 14, color: "var(--admin-text)" }}>Door scanners</strong>
          <p style={{ margin: "4px 0 0", fontSize: 12.5, lineHeight: 1.55, color: "var(--admin-text-secondary)" }}>
            Add door staff by name. They do not need an EpicShow account. Give them their staff ID; on a phone they tap “Door staff: open ticket scanner” on the sign-in page (or open the link below), enter their name and ID, scan tickets and mark entry. They can open nothing else.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input readOnly aria-label="Scanner link" value={scanUrl} onFocus={(e) => e.currentTarget.select()} style={{ ...input, flex: 1, minWidth: 240 }} />
          <Btn variant="primary" disabled={!scanUrl} onClick={() => copy(scanUrl, "link")}>{copied === "link" ? "Copied" : "Copy link"}</Btn>
          <Btn disabled={!writable || busy} onClick={() => window.confirm("Reset the scanner link? Door staff will need the new link.") && doorCall("/organizer/scanner-link/reset", "POST")}>Reset link</Btn>
        </div>

        <div style={{ display: "grid", gap: 10, padding: 14, borderRadius: 14, background: "var(--admin-soft)", border: "1px solid var(--admin-border)" }}>
          <strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Add door staff</strong>
          <Field label="Full name" hint="They type this exactly when they sign in."><input style={input} maxLength={80} value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} /></Field>
          <Field label="Assigned listings" hint="They can only scan tickets for these. You can change this later.">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {listings.data?.listings.map((l) => (
                <label key={l._id} style={{ display: "flex", gap: 6, fontSize: 12.5, fontWeight: 700, color: "var(--admin-text)" }}>
                  <input type="checkbox" checked={newStaff.listingIds.includes(l._id)} onChange={(e) => setNewStaff({ ...newStaff, listingIds: e.target.checked ? [...newStaff.listingIds, l._id] : newStaff.listingIds.filter((x) => x !== l._id) })} />{l.title}
                </label>
              ))}
              {!listings.data?.listings.length && <span style={{ fontSize: 12, color: "var(--admin-text-muted)" }}>No listings yet.</span>}
            </div>
          </Field>
          <div><Btn variant="primary" busy={busy} disabled={!writable || newStaff.name.trim().length < 2} onClick={() => doorCall("/organizer/scanner-staff", "POST", newStaff, (res) => { if (res.staffId && res.staff) setIssued({ name: res.staff.name, staffId: res.staffId }); setNewStaff({ name: "", listingIds: [] }); })}>Add and create staff ID</Btn></div>
        </div>

        {door.loading && !door.data ? <Spinner /> : !door.data?.staff.length ? <Empty>No door staff yet.</Empty> : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>{["Name", "Staff ID", "Status", "Listings", "Last used", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {door.data.staff.map((d) => (
                  <tr key={d.id}>
                    <td style={td}><strong>{d.name}</strong></td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>
                      {d.staffId ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span style={{ minWidth: 70, fontFamily: "ui-monospace, monospace", fontWeight: 800, letterSpacing: ".12em" }}>{shown.includes(d.id) ? d.staffId : "•••••"}</span>
                          <button type="button" onClick={() => setShown((list) => (list.includes(d.id) ? list.filter((x) => x !== d.id) : [...list, d.id]))} aria-label={`${shown.includes(d.id) ? "Hide" : "Show"} staff ID for ${d.name}`} aria-pressed={shown.includes(d.id)} style={{ display: "inline-grid", placeItems: "center", width: 30, height: 30, borderRadius: 8, border: "1px solid var(--admin-border)", background: "transparent", color: "var(--admin-text-secondary)", cursor: "pointer" }}>
                            {shown.includes(d.id) ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </span>
                      ) : (
                        <span style={{ fontSize: 11.5, color: "var(--admin-text-muted)" }}>Press “New ID” to see it</span>
                      )}
                    </td>
                    <td style={td}><Badge tone={d.enabled ? "green" : "grey"}>{d.enabled ? "Active" : "Disabled"}</Badge></td>
                    <td style={td}>{d.listingIds.length} listing(s)</td>
                    <td style={td}>{d.lastUsedAt ? fmtDate(d.lastUsedAt) : "Never"}</td>
                    <td style={{ ...td, display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <Btn disabled={!writable || busy} onClick={() => { setEditing(d); setEditIds(d.listingIds); }}>Listings</Btn>
                      <Btn disabled={!writable || busy} onClick={() => window.confirm(`Create a new staff ID for ${d.name}? Their old ID and any signed-in phone stop working.`) && doorCall(`/organizer/scanner-staff/${d.id}`, "PATCH", { newId: true }, (res) => res.staffId && setIssued({ name: d.name, staffId: res.staffId }))}>New ID</Btn>
                      <Btn disabled={!writable || busy} onClick={() => doorCall(`/organizer/scanner-staff/${d.id}`, "PATCH", { enabled: !d.enabled })}>{d.enabled ? "Disable" : "Enable"}</Btn>
                      <Btn variant="danger" disabled={!writable || busy} onClick={() => window.confirm(`Remove ${d.name}?`) && doorCall(`/organizer/scanner-staff/${d.id}`, "DELETE")}>Remove</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div style={{ ...card, overflowX: "auto" }}>
        {loading && !data ? <Spinner /> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Member", "Role", "Access", "Last sign-in", ""].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data?.members.map((m) => (
                <tr key={m.id}>
                  <td style={td}><strong>{m.user.name}</strong><div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{m.user.email}</div></td>
                  <td style={td}>
                    {m.role === "owner" ? "Owner" : (
                      <select aria-label={`Role for ${m.user.name}`} style={{ ...input, maxWidth: 160 }} value={m.role} disabled={!writable || busy} onChange={(e) => call(`/organizer/team/${m.id}`, "PATCH", { role: e.target.value })}>
                        {data.roles.filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{label(r)}</option>)}
                      </select>
                    )}
                  </td>
                  <td style={td}><Badge status={m.status === "active" ? "active" : "disabled"} />{["event_manager", "checkin_staff"].includes(m.role) && <div style={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{m.listingIds.length} listing(s)</div>}</td>
                  <td style={td}>{fmtDate(m.user.lastLogin)}</td>
                  <td style={{ ...td, display: "flex", gap: 6 }}>
                    {m.role !== "owner" && <>
                      <Btn disabled={!writable || busy} onClick={() => call(`/organizer/team/${m.id}`, "PATCH", { status: m.status === "active" ? "disabled" : "active" })}>{m.status === "active" ? "Disable" : "Enable"}</Btn>
                      <Btn variant="danger" disabled={!writable || busy} onClick={() => window.confirm(`Remove ${m.user.name}?`) && call(`/organizer/team/${m.id}`, "DELETE")}>Remove</Btn>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {issued && (
        <Modal title="Staff ID created" onClose={() => setIssued(null)}>
          <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.55, color: "var(--admin-text-secondary)" }}>Share these with <strong>{issued.name}</strong>. You can see the ID again in the list below with the eye button.</p>
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ padding: 14, borderRadius: 14, background: "var(--admin-primary-soft)", textAlign: "center" }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--admin-text-muted)" }}>Staff ID</div>
              <div style={{ marginTop: 4, fontSize: 28, fontWeight: 900, letterSpacing: ".14em", color: "var(--admin-primary)", fontFamily: "ui-monospace, monospace" }}>{issued.staffId}</div>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--admin-text-secondary)" }}>Sign-in name: <strong style={{ color: "var(--admin-text)" }}>{issued.name}</strong></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Btn variant="primary" onClick={() => copy(`Scanner link: ${scanUrl}\nName: ${issued.name}\nStaff ID: ${issued.staffId}`, "all")}>{copied === "all" ? "Copied" : "Copy link, name and ID"}</Btn>
              <Btn onClick={() => copy(issued.staffId, "id")}>{copied === "id" ? "Copied" : "Copy ID only"}</Btn>
            </div>
          </div>
        </Modal>
      )}
      {editing && (
        <Modal title={`Listings for ${editing.name}`} onClose={() => setEditing(null)}>
          <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
            {listings.data?.listings.map((l) => (
              <label key={l._id} style={{ display: "flex", gap: 8, fontSize: 13, fontWeight: 700, color: "var(--admin-text)" }}>
                <input type="checkbox" checked={editIds.includes(l._id)} onChange={(e) => setEditIds(e.target.checked ? [...editIds, l._id] : editIds.filter((x) => x !== l._id))} />{l.title}
              </label>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Btn onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn variant="primary" busy={busy} onClick={() => { const d = editing; doorCall(`/organizer/scanner-staff/${d.id}`, "PATCH", { listingIds: editIds }, () => setEditing(null)); }}>Save</Btn>
          </div>
        </Modal>
      )}

      <section style={{ ...card, padding: 14 }}>
        <strong style={{ fontSize: 12.5, color: "var(--admin-text)" }}>Team activity</strong>
        {activity.loading && !activity.data ? <Spinner /> : !activity.data?.logs.length ? (
          <p style={{ fontSize: 12.5, color: "var(--admin-text-secondary)" }}>No activity yet.</p>
        ) : (
          <div style={{ marginTop: 10, maxHeight: 360, overflow: "auto", border: "1px solid var(--admin-border)", borderRadius: 12 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
              <thead>
                <tr>
                  {["Date & time", "Member", "Role", "Action"].map((h) => (
                    <th key={h} style={{ ...th, position: "sticky", top: 0, background: "var(--admin-surface)", zIndex: 1 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activity.data.logs.map((l) => (
                  <tr key={l._id}>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{fmtDate(l.createdAt)}</td>
                    <td style={td}>{l.actorName || "System"}</td>
                    <td style={td}><Badge tone="grey">{l.actorRole || "system"}</Badge></td>
                    <td style={td}><code style={{ fontSize: 11.5 }}>{l.action}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={activityPage} pages={activity.data?.pages ?? 1} onPage={setActivityPage} />
      </section>
    </div>
  );
}

export function ProfilePanel() {
  const { active, can, refresh, orgFetch } = useOrganizer();
  const org = active!.organization;
  const [f, setF] = useState({ name: org.name, description: org.description || "", contactEmail: org.contactEmail || "", contactPhone: org.contactPhone || "", website: org.website || "", logo: org.logo || "", city: org.address?.city || "", line: org.address?.line || "", state: org.address?.state || "", pincode: org.address?.pincode || "" });
  const [kyc, setKyc] = useState({ legalName: org.kyc.legalName || "", businessType: org.kyc.businessType || "", taxId: "", docLabel: "", docUrl: "" });
  const [msg, setMsg] = useState<{ tone: "red" | "green"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const canEdit = can("org.update") && ["active", "pending"].includes(org.status);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const resubmit = org.kyc.status !== "verified" && kyc.taxId;
      await orgFetch("/organizer/organization", {
        method: "PUT",
        notifyOnError: false,
        body: JSON.stringify({
          ...f,
          address: { line: f.line, city: f.city, state: f.state, pincode: f.pincode },
          ...(resubmit && { kyc: { legalName: kyc.legalName, businessType: kyc.businessType, taxId: kyc.taxId, documents: kyc.docUrl ? [{ label: kyc.docLabel, url: kyc.docUrl }] : org.kyc.documents || [] } }),
        }),
      });
      await refresh();
      setMsg({ tone: "green", text: resubmit ? "Saved. Your verification details were sent for review." : "Saved." });
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 } as const;
  return (
    <fieldset disabled={!canEdit} style={{ border: "none", padding: 0, margin: 0, display: "grid", gap: 14, paddingBottom: 32, minWidth: 0, width: "100%" }}>
      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Organization profile</h1>
      <section style={{ ...card, padding: 16, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        Account <Badge status={org.status} /> Verification <Badge status={org.kyc.status} />
        {org.kyc.note && <span style={{ fontSize: 12.5, color: "var(--admin-text-secondary)", fontWeight: 600 }}>Reviewer note: {org.kyc.note}</span>}
      </section>
      <section style={{ ...card, padding: 16, display: "grid", gap: 12 }}>
        <div style={grid}>
          <Field label="Organization name"><input style={input} value={f.name} onChange={set("name")} /></Field>
          <Field label="Logo link"><input style={input} value={f.logo} onChange={set("logo")} /></Field>
          <Field label="Description" span><textarea style={{ ...input, minHeight: 70 }} value={f.description} onChange={set("description")} /></Field>
          <Field label="Contact email"><input style={input} value={f.contactEmail} onChange={set("contactEmail")} /></Field>
          <Field label="Contact phone"><input style={input} value={f.contactPhone} onChange={set("contactPhone")} /></Field>
          <Field label="Website"><input style={input} value={f.website} onChange={set("website")} /></Field>
          <Field label="Address"><input style={input} value={f.line} onChange={set("line")} /></Field>
          <Field label="City"><input style={input} value={f.city} onChange={set("city")} /></Field>
          <Field label="State"><input style={input} value={f.state} onChange={set("state")} /></Field>
          <Field label="Pincode"><input style={input} value={f.pincode} onChange={set("pincode")} /></Field>
        </div>
      </section>
      {org.kyc.status !== "verified" && (
        <section style={{ ...card, padding: 16, display: "grid", gap: 12 }}>
          <strong style={{ fontSize: 13, color: "var(--admin-text)" }}>Verification details {org.kyc.taxId && <span style={{ color: "var(--admin-text-muted)" }}>(on file: {org.kyc.taxId})</span>}</strong>
          <div style={grid}>
            <Field label="Registered legal name"><input style={input} value={kyc.legalName} onChange={(e) => setKyc({ ...kyc, legalName: e.target.value })} /></Field>
            <Field label="Business type"><input style={input} value={kyc.businessType} onChange={(e) => setKyc({ ...kyc, businessType: e.target.value })} /></Field>
            <Field label="GSTIN / PAN" hint="Enter to resubmit for review"><input style={input} value={kyc.taxId} onChange={(e) => setKyc({ ...kyc, taxId: e.target.value })} /></Field>
            <Field label="Document name"><input style={input} value={kyc.docLabel} onChange={(e) => setKyc({ ...kyc, docLabel: e.target.value })} /></Field>
            <Field label="Document link (https)" span><input style={input} value={kyc.docUrl} onChange={(e) => setKyc({ ...kyc, docUrl: e.target.value })} /></Field>
          </div>
        </section>
      )}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {canEdit && <div><Btn variant="primary" busy={busy} onClick={save}>Save profile</Btn></div>}
    </fieldset>
  );
}

type Note = { id: string; title: string; message: string; readAt: string | null; createdAt: string; metadata?: { deepLink?: string } };

/** Reuses the platform notification feed; marketplace messages are addressed to this account. */
export function NotificationsPanel() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch<{ notifications: Note[] }>("/notifications?limit=50", { notifyOnError: false })
      .then((d) => setNotes(d.notifications))
      .catch((e) => { setError(errorText(e)); setNotes([]); });
  }, []);
  async function markRead() {
    await apiFetch("/notifications/read", { method: "PATCH", notifyOnError: false, body: JSON.stringify({ all: true }) }).catch(() => undefined);
    setNotes((n) => (n || []).map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() })));
  }
  return (
    <div style={{ display: "grid", gap: 14, paddingBottom: 32, width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "var(--admin-text)" }}>Notifications</h1>
        <Btn style={{ marginLeft: "auto" }} onClick={markRead}>Mark all read</Btn>
      </div>
      {error && <Notice>{error}</Notice>}
      {notes === null ? <Spinner /> : !notes.length ? <Empty>You are all caught up.</Empty> : notes.map((n) => (
        <div key={n.id} style={{ ...card, padding: 14, borderLeft: n.readAt ? undefined : "3px solid var(--admin-primary)" }}>
          <div style={{ fontWeight: 800, color: "var(--admin-text)", fontSize: 13 }}>{n.title}</div>
          <div style={{ fontSize: 12.5, color: "var(--admin-text-secondary)", marginTop: 2 }}>{n.message}</div>
          <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 4 }}>{fmtDate(n.createdAt)}</div>
        </div>
      ))}
    </div>
  );
}

export function SoonPanel({ title }: { title: string }) {
  return (
    <div style={{ ...card, padding: 36, textAlign: "center", maxWidth: 560 }}>
      <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "var(--admin-text)" }}>{title}</h1>
      <p style={{ color: "var(--admin-text-secondary)", fontSize: 13, fontWeight: 600 }}>This part of the organizer workspace is not available yet. Your listings, bookings, inventory, check-in, earnings and team tools are ready.</p>
    </div>
  );
}
