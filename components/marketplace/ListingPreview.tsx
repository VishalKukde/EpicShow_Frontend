"use client";

// Read-only view of a listing as submitted: used by admin review and organizer preview.
import { Badge, card, fmtDate, inr, label, td, th } from "./ui";

type Tier = { key?: string; name: string; description?: string; price: number; totalSeats: number; availableSeats?: number };
type HistoryEntry = { action: string; from?: string; to?: string; byName?: string; role?: string; comment?: string; at?: string };

export type ListingDetail = {
  _id: string;
  title: string;
  description: string;
  listingType: string;
  category: string;
  lifecycle: string;
  city: string;
  venue: string;
  address: string;
  startDateTime?: string;
  endDateTime?: string;
  bannerImage?: string;
  galleryImages?: string[];
  trailerUrl?: string;
  ticketTypes: Tier[];
  details?: Record<string, unknown>;
  refundPolicy?: string;
  terms?: string;
  supportContact?: string;
  ageLimit?: string;
  language?: string;
  organizerName?: string;
  lineup?: string[];
  rules?: string[];
  highlights?: string[];
  publishAt?: string | null;
  bookingOpensAt?: string | null;
  bookingClosesAt?: string | null;
  review?: { submittedAt?: string; reviewedAt?: string; comment?: string };
  reviewHistory: HistoryEntry[];
  hasPendingChanges: boolean;
  pendingChanges?: Partial<ListingDetail> | null;
  cancellationRequest?: { reason: string; at: string } | null;
  disabledBy?: string | null;
};

const row = (k: string, v: React.ReactNode) =>
  v ? (
    <div key={k} style={{ display: "grid", gridTemplateColumns: "150px 1fr", gap: 8, padding: "5px 0", fontSize: 12.5 }}>
      <span style={{ color: "var(--admin-text-secondary)", fontWeight: 700 }}>{k}</span>
      <span style={{ color: "var(--admin-text)", fontWeight: 600, wordBreak: "break-word", whiteSpace: "pre-wrap" }}>{v}</span>
    </div>
  ) : null;

const show = (v: unknown): string => (Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v ?? ""));

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ ...card, padding: 14 }}>
      <h4 style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 900, color: "var(--admin-text)", textTransform: "uppercase", letterSpacing: ".04em" }}>{title}</h4>
      {children}
    </section>
  );
}

export function ListingPreview({ listing: l, reviewFields = [] }: { listing: ListingDetail; reviewFields?: string[] }) {
  const changed = l.pendingChanges ? reviewFields.filter((f) => JSON.stringify((l as never)[f]) !== JSON.stringify((l.pendingChanges as never)[f])) : [];
  const next = l.pendingChanges as ListingDetail | null | undefined;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {l.review?.comment && ["changes_requested", "rejected"].includes(l.lifecycle) && (
        <div style={{ background: "var(--status-pending-bg)", color: "var(--status-pending)", borderRadius: 12, padding: "10px 14px", fontSize: 12.5, fontWeight: 700 }}>
          Reviewer comment: {l.review.comment}
        </div>
      )}

      {l.bannerImage && (
        // eslint-disable-next-line @next/next/no-img-element -- previews show organizer-supplied URLs of any host
        <img src={l.bannerImage} alt="Banner" style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 12 }} />
      )}

      <Section title="Overview">
        {row("Title", l.title)}
        {row("Type", `${label(l.listingType)} · ${label(l.category)}`)}
        {row("Description", l.description)}
        {row("Organizer name", l.organizerName)}
        {row("Language", l.language)}
        {row("Age limit", l.ageLimit)}
        {row("Line-up", (l.lineup || []).join(", "))}
        {row("Highlights", (l.highlights || []).join(" • "))}
        {row("Entry rules", (l.rules || []).join(" • "))}
      </Section>

      <Section title="Schedule & venue">
        {row("Starts", fmtDate(l.startDateTime))}
        {row("Ends", fmtDate(l.endDateTime))}
        {row("Venue", [l.venue, l.city].filter(Boolean).join(", "))}
        {row("Address", l.address)}
        {row("Bookings open", l.bookingOpensAt ? fmtDate(l.bookingOpensAt) : "")}
        {row("Bookings close", l.bookingClosesAt ? fmtDate(l.bookingClosesAt) : "")}
        {row("Publish at", l.publishAt ? fmtDate(l.publishAt) : "")}
      </Section>

      <Section title="Tickets">
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{["Category", "Price", "Capacity", "Description"].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {l.ticketTypes.map((t) => (
                <tr key={t.key || t.name}><td style={td}>{t.name}</td><td style={td}>{inr(t.price)}</td><td style={td}>{t.totalSeats}</td><td style={td}>{t.description}</td></tr>
              ))}
              {!l.ticketTypes.length && <tr><td style={td} colSpan={4}>No ticket categories yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Section>

      {l.details && Object.keys(l.details).length > 0 && (
        <Section title={`${label(l.listingType)} details`}>
          {Object.entries(l.details).map(([k, v]) => row(label(k.replace(/([A-Z])/g, " $1")), show(v)))}
        </Section>
      )}

      <Section title="Policies & contact">
        {row("Refund policy", l.refundPolicy)}
        {row("Terms", l.terms)}
        {row("Support contact", l.supportContact)}
        {l.trailerUrl && row("Trailer / media", l.trailerUrl)}
        {!!l.galleryImages?.length && row("Gallery", `${l.galleryImages.length} image(s)`)}
      </Section>

      {next && (
        <Section title="Edits waiting for review">
          {changed.length === 0 ? <span style={{ fontSize: 12.5, color: "var(--admin-text-secondary)" }}>Only fields that need no review changed.</span> : changed.map((f) => (
            <div key={f} style={{ padding: "6px 0", fontSize: 12.5 }}>
              <strong style={{ color: "var(--admin-text)" }}>{label(f.replace(/([A-Z])/g, " $1"))}</strong>
              <div style={{ color: "var(--status-failed)" }}>Now: {f === "ticketTypes" ? l.ticketTypes.map((t) => `${t.name} ${inr(t.price)} ×${t.totalSeats}`).join("; ") : show((l as never)[f])}</div>
              <div style={{ color: "var(--status-paid)" }}>Proposed: {f === "ticketTypes" ? (next.ticketTypes || []).map((t) => `${t.name} ${inr(t.price)} ×${t.totalSeats}`).join("; ") : show((next as never)[f])}</div>
            </div>
          ))}
        </Section>
      )}

      <Section title="Review history">
        {!l.reviewHistory.length && <span style={{ fontSize: 12.5, color: "var(--admin-text-secondary)" }}>No activity yet.</span>}
        {[...l.reviewHistory].reverse().map((h, i) => (
          <div key={i} style={{ display: "flex", gap: 10, padding: "6px 0", borderBottom: "1px solid var(--admin-border)", fontSize: 12.5, flexWrap: "wrap" }}>
            <Badge status={h.to}>{label(h.action)}</Badge>
            <span style={{ color: "var(--admin-text)", fontWeight: 700 }}>{h.byName || "System"}</span>
            <span style={{ color: "var(--admin-text-muted)" }}>{label(h.role)}</span>
            <span style={{ color: "var(--admin-text-muted)", marginLeft: "auto" }}>{fmtDate(h.at)}</span>
            {h.comment && <div style={{ flexBasis: "100%", color: "var(--admin-text-secondary)" }}>{h.comment}</div>}
          </div>
        ))}
      </Section>
    </div>
  );
}
