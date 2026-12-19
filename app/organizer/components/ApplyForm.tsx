"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarPlus, ShieldCheck, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Btn, Field, Notice, errorText, input } from "@/components/marketplace/ui";
import { useOrganizer } from "./OrganizerContext";

/** Shown to a signed-in account that has no organization yet. An admin must verify it. */
export default function ApplyForm() {
  const { refresh } = useOrganizer();
  const [f, setF] = useState({ name: "", description: "", contactEmail: "", contactPhone: "", website: "", city: "", legalName: "", businessType: "", taxId: "", docLabel: "", docUrl: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/organizer/apply", {
        method: "POST",
        notifyOnError: false,
        body: JSON.stringify({
          name: f.name, description: f.description, contactEmail: f.contactEmail, contactPhone: f.contactPhone, website: f.website,
          address: { city: f.city },
          kyc: { legalName: f.legalName, businessType: f.businessType, taxId: f.taxId, documents: f.docUrl ? [{ label: f.docLabel || "Business document", url: f.docUrl }] : [] },
        }),
      });
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { Icon: BadgeCheck, title: "Apply & verify", text: "Share your business details. Our team reviews every organizer." },
    { Icon: CalendarPlus, title: "Publish listings", text: "Create events, screenings, sports and gaming listings." },
    { Icon: Wallet, title: "Sell & get paid", text: "Track bookings, check-ins, commission and payouts." },
  ];
  const section = (n: number, title: string, hint: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 12, gridColumn: "1 / -1", marginTop: n > 1 ? 10 : 0 }}>
      <span style={{ display: "grid", placeItems: "center", width: 26, height: 26, borderRadius: 999, fontSize: 12, fontWeight: 900, color: "var(--admin-primary)", background: "var(--admin-primary-soft)", border: "1px solid var(--admin-primary-border)" }}>{n}</span>
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: "var(--admin-text)" }}>{title}</div>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--admin-text-muted)" }}>{hint}</div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell org-apply-root" style={{ height: "100dvh", position: "relative", overflow: "hidden" }}>
      <style>{`
        @media(max-width:900px){.org-apply-root{height:auto!important;min-height:100dvh;overflow:visible!important}}
        .org-apply{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:28px;max-width:1120px;margin:0 auto;padding:40px 24px;height:100%;box-sizing:border-box;grid-template-rows:minmax(0,1fr);align-items:stretch}
        .org-aside{align-self:start;max-height:100%;overflow-y:auto;scrollbar-width:none}
        .org-aside::-webkit-scrollbar{display:none}
        .org-form{min-height:0;max-height:100%;overflow-y:auto;overscroll-behavior:contain;align-self:start}
        .org-apply input:focus,.org-apply textarea:focus{border-color:var(--admin-primary);box-shadow:0 0 0 3px var(--admin-primary-soft)}
        .org-apply input,.org-apply textarea{transition:border-color .15s,box-shadow .15s;font-family:inherit}
        @media(max-width:900px){.org-apply{grid-template-columns:1fr;grid-template-rows:none;height:auto;padding:24px 16px 32px}.org-aside{position:static!important;max-height:none;overflow:visible}.org-form{max-height:none;overflow:visible}}
      `}</style>
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(55% 40% at 15% 0%, var(--admin-primary-soft), transparent 70%), radial-gradient(45% 35% at 100% 10%, var(--admin-secondary-soft), transparent 70%)" }} />
      <div className="org-apply" style={{ position: "relative" }}>
        <aside className="org-aside" style={{ display: "grid", gap: 22 }}>
          <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, color: "var(--admin-text-secondary)", textDecoration: "none" }}>
            <ArrowLeft size={14} /> Back to EpicShow
          </Link>
          <div>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--admin-primary)" }}>Host on EpicShow</span>
            <h1 style={{ margin: "10px 0 12px", fontSize: 34, lineHeight: 1.15, fontWeight: 900, letterSpacing: "-.02em", color: "var(--admin-text)" }}>
              Become an <span style={{ background: "linear-gradient(120deg,var(--admin-primary-strong),var(--admin-secondary))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>organizer</span>
            </h1>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, fontWeight: 500, color: "var(--admin-text-secondary)" }}>
              Tell us about your business. Once verified you can publish listings and sell tickets to the EpicShow audience.
            </p>
          </div>
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
            {steps.map(({ Icon, title, text }) => (
              <li key={title} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: 14, borderRadius: 16, background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}>
                <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 36, height: 36, borderRadius: 11, color: "var(--admin-primary)", background: "var(--admin-primary-soft)" }}><Icon size={18} /></span>
                <span>
                  <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: "var(--admin-text)" }}>{title}</span>
                  <span style={{ display: "block", marginTop: 2, fontSize: 12.5, lineHeight: 1.5, fontWeight: 500, color: "var(--admin-text-secondary)" }}>{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p style={{ display: "flex", gap: 8, alignItems: "center", margin: 0, fontSize: 12, fontWeight: 600, color: "var(--admin-text-muted)" }}>
            <ShieldCheck size={15} /> Your details are only used for verification.
          </p>
        </aside>

        <form className="org-form" onSubmit={submit} style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 24, padding: 28, display: "grid", gap: 16, boxShadow: "0 30px 60px -40px rgba(15,23,42,.35)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
            {section(1, "Organization", "How attendees will see you")}
            <Field label="Organization name" span><input required style={input} value={f.name} onChange={set("name")} maxLength={120} /></Field>
            <Field label="About your organization" span><textarea style={{ ...input, minHeight: 84, resize: "vertical" }} value={f.description} onChange={set("description")} maxLength={2000} /></Field>
            <Field label="Contact email"><input required type="email" style={input} value={f.contactEmail} onChange={set("contactEmail")} /></Field>
            <Field label="Contact phone"><input required style={input} value={f.contactPhone} onChange={set("contactPhone")} /></Field>
            <Field label="Website"><input style={input} value={f.website} onChange={set("website")} placeholder="https://" /></Field>
            <Field label="City"><input style={input} value={f.city} onChange={set("city")} /></Field>

            {section(2, "Business verification", "Used by our team to verify you")}
            <Field label="Registered legal name"><input required style={input} value={f.legalName} onChange={set("legalName")} /></Field>
            <Field label="Business type"><input required style={input} value={f.businessType} onChange={set("businessType")} placeholder="Company, LLP, sole proprietor…" /></Field>
            <Field label="GSTIN / PAN" span><input required style={input} value={f.taxId} onChange={set("taxId")} /></Field>
            <Field label="Document name"><input style={input} value={f.docLabel} onChange={set("docLabel")} placeholder="Certificate of incorporation" /></Field>
            <Field label="Document link (https)" hint="A link to a shared file our team can open"><input style={input} value={f.docUrl} onChange={set("docUrl")} placeholder="https://" /></Field>
          </div>
          {error && <Notice>{error}</Notice>}
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", paddingTop: 14, borderTop: "1px solid var(--admin-border)" }}>
            <Btn type="submit" variant="primary" busy={busy} style={{ padding: "11px 22px", fontSize: 13, borderRadius: 12 }}>Submit application</Btn>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--admin-text-muted)" }}>Reviews usually take a short while. You can save drafts after applying.</span>
          </div>
        </form>
      </div>
    </div>
  );
}
