"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Gamepad2, LayoutTemplate, Mic, Music, Plus, Trash2, Trophy, Wrench, type LucideIcon } from "lucide-react";
import { Badge, Btn, Field, Modal, Notice, Spinner, errorText, input, label } from "@/components/marketplace/ui";
import { ListingPreview, type ListingDetail } from "@/components/marketplace/ListingPreview";
import { useOrganizer } from "./OrganizerContext";

type Kind = "event" | "sports" | "gaming" | "movie";
type Tier = { key?: string; name: string; description: string; price: string; totalSeats: string };

type Form = {
  listingType: Kind;
  category: string;
  title: string;
  description: string;
  venue: string;
  city: string;
  address: string;
  startDateTime: string;
  endDateTime: string;
  bookingOpensAt: string;
  bookingClosesAt: string;
  publishAt: string;
  bannerImage: string;
  galleryImages: string;
  trailerUrl: string;
  language: string;
  ageLimit: string;
  lineup: string;
  highlights: string;
  rules: string;
  refundPolicy: string;
  terms: string;
  supportContact: string;
  bookingOpen: boolean;
  tiers: Tier[];
  details: Record<string, string | boolean>;
};

const EVENT_CATEGORIES = ["concert", "festival", "comedy", "workshop", "conference", "gaming", "other"];

const KIND_LABEL: Record<Kind, string> = { event: "Event or concert", sports: "Sports match or tournament", gaming: "Gaming & esports", movie: "Movie screening" };

/** The category-specific fields. Names match the server's validators. */
const DETAIL_FIELDS: Record<Kind, { key: string; label: string; type?: "text" | "number" | "select" | "checkbox" | "textarea"; options?: string[]; hint?: string }[]> = {
  event: [
    { key: "eventType", label: "Event type" },
    { key: "performer", label: "Performer or host" },
    { key: "info", label: "Event information", type: "textarea" },
  ],
  sports: [
    { key: "sportType", label: "Sport" },
    { key: "tournament", label: "Tournament or league" },
    { key: "matchFormat", label: "Match format" },
    { key: "teams", label: "Teams or participants", hint: "Separate with commas. At least two." },
    { key: "entryRules", label: "Capacity and entry rules", type: "textarea" },
  ],
  gaming: [
    { key: "game", label: "Game title" },
    { key: "tournamentFormat", label: "Tournament format" },
    { key: "participation", label: "Participation", type: "select", options: ["solo", "team"] },
    { key: "registrationLimit", label: "Registration limit", type: "number" },
    { key: "online", label: "Played online", type: "checkbox" },
    { key: "joinInfo", label: "Venue or online joining details", type: "textarea" },
    { key: "prize", label: "Prize information" },
  ],
  movie: [
    { key: "theatre", label: "Theatre" },
    { key: "screen", label: "Screen or auditorium" },
    { key: "language", label: "Language" },
    { key: "format", label: "Format", hint: "2D, 3D, IMAX…" },
    { key: "showtimes", label: "Showtimes", hint: "Separate with commas, e.g. 10:00 AM, 01:30 PM" },
  ],
};

const empty = (kind: Kind = "event"): Form => ({
  listingType: kind, category: kind === "event" ? "concert" : "", title: "", description: "", venue: "", city: "", address: "",
  startDateTime: "", endDateTime: "", bookingOpensAt: "", bookingClosesAt: "", publishAt: "", bannerImage: "", galleryImages: "", trailerUrl: "",
  language: "", ageLimit: "", lineup: "", highlights: "", rules: "", refundPolicy: "", terms: "", supportContact: "", bookingOpen: true,
  tiers: [{ name: "", description: "", price: "", totalSeats: "" }], details: {},
});

// datetime-local works in the browser's zone; the API stores ISO instants.
const toLocal = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : "");
const lines = (v: string) => v.split("\n").map((s) => s.trim()).filter(Boolean);
const commas = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);

function fromListing(l: ListingDetail & Record<string, unknown>): Form {
  const kind = (l.listingType as Kind) || "event";
  const details: Form["details"] = {};
  for (const [k, v] of Object.entries((l.details as Record<string, unknown>) || {})) details[k] = Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? v : String(v ?? "");
  return {
    ...empty(kind),
    listingType: kind,
    category: l.category,
    title: l.title || "",
    description: l.description || "",
    venue: l.venue || "",
    city: l.city || "",
    address: l.address || "",
    startDateTime: toLocal(l.startDateTime),
    endDateTime: toLocal(l.endDateTime),
    bookingOpensAt: toLocal(l.bookingOpensAt),
    bookingClosesAt: toLocal(l.bookingClosesAt),
    publishAt: toLocal(l.publishAt),
    bannerImage: l.bannerImage || "",
    galleryImages: (l.galleryImages || []).join("\n"),
    trailerUrl: l.trailerUrl || "",
    language: l.language || "",
    ageLimit: l.ageLimit || "",
    lineup: (l.lineup || []).join("\n"),
    highlights: ((l.highlights as string[]) || []).join("\n"),
    rules: (l.rules || []).join("\n"),
    refundPolicy: l.refundPolicy || "",
    terms: l.terms || "",
    supportContact: l.supportContact || "",
    bookingOpen: l.bookingOpen !== false,
    tiers: l.ticketTypes?.length ? l.ticketTypes.map((t) => ({ key: t.key, name: t.name, description: t.description || "", price: String(t.price), totalSeats: String(t.totalSeats) })) : empty().tiers,
    details,
  };
}

function toPayload(f: Form) {
  const details: Record<string, unknown> = {};
  for (const field of DETAIL_FIELDS[f.listingType]) {
    const v = f.details[field.key];
    if (v === undefined || v === "") continue;
    details[field.key] = field.key === "teams" || field.key === "showtimes" ? commas(String(v)) : field.type === "number" ? Number(v) : v;
  }
  if (f.listingType === "movie" && f.details.movieId) details.movieId = f.details.movieId;
  return {
    listingType: f.listingType,
    category: f.category,
    title: f.title,
    description: f.description,
    venue: f.venue,
    city: f.city,
    address: f.address,
    startDateTime: toIso(f.startDateTime),
    endDateTime: toIso(f.endDateTime),
    bookingOpensAt: toIso(f.bookingOpensAt),
    bookingClosesAt: toIso(f.bookingClosesAt),
    publishAt: toIso(f.publishAt),
    bannerImage: f.bannerImage,
    galleryImages: lines(f.galleryImages),
    trailerUrl: f.trailerUrl,
    language: f.language,
    ageLimit: f.ageLimit,
    lineup: lines(f.lineup),
    highlights: lines(f.highlights),
    rules: lines(f.rules),
    refundPolicy: f.refundPolicy,
    terms: f.terms,
    supportContact: f.supportContact,
    bookingOpen: f.bookingOpen,
    details,
    ticketTypes: f.tiers.filter((t) => t.name || t.price || t.totalSeats).map((t) => ({ key: t.key, name: t.name, description: t.description, price: Number(t.price), totalSeats: Number(t.totalSeats) })),
  };
}

type Movie = { _id: string; name: string; language?: string };

function MoviePicker({ value, onPick }: { value: string; onPick: (movie: Movie) => void }) {
  const { orgFetch } = useOrganizer();
  const [q, setQ] = useState("");
  const [movies, setMovies] = useState<Movie[]>([]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      orgFetch<{ movies: Movie[] }>(`/organizer/movies?q=${encodeURIComponent(q)}`, { notifyOnError: false }).then((d) => setMovies(d.movies)).catch(() => setMovies([]));
    }, 250);
    return () => window.clearTimeout(t);
  }, [q, orgFetch]);
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <input style={input} placeholder="Search the EpicShow movie catalogue…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search movies" />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {movies.map((m) => (
          <Btn key={m._id} variant={value === m._id ? "primary" : "ghost"} onClick={() => onPick(m)}>{m.name}</Btn>
        ))}
        {!movies.length && <span style={{ fontSize: 12, color: "var(--admin-text-secondary)" }}>No movies found. Movies are added by EpicShow admins.</span>}
      </div>
    </div>
  );
}

function Section({ title, sub, n, children }: { title: string; sub?: string; n?: number; children: React.ReactNode }) {
  return (
    <section className="lf-section">
      <header className="lf-head">
        {n !== undefined && <span className="lf-num">{String(n).padStart(2, "0")}</span>}
        <div>
          <h3>{title}</h3>
          {sub && <p>{sub}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

const STEPS = [
  { title: "Basics", sub: "Type, title, story" },
  { title: "Details", sub: "Type-specific info" },
  { title: "Venue & schedule", sub: "Where and when" },
  { title: "Tickets", sub: "Prices and stock" },
  { title: "Media", sub: "Banner and gallery" },
  { title: "Policies", sub: "Entry and refunds" },
  { title: "Review", sub: "Check and submit" },
];

const LUXE_CSS = `
.lf-layout{display:grid;gap:14px}
.lf-timeline{display:flex;padding:14px 10px 12px;border-radius:16px;background:var(--admin-surface);border:1px solid var(--admin-border);box-shadow:0 24px 50px -40px rgba(15,23,42,.4);overflow-x:auto}
.lf-step{position:relative;flex:1 1 0;min-width:104px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 6px;border:none;background:none;cursor:pointer;color:inherit;font:inherit;text-align:center}
.lf-step:not(:last-child)::after{content:"";position:absolute;top:13px;left:calc(50% + 20px);right:calc(-50% + 20px);height:2px;border-radius:2px;background:var(--admin-border)}
.lf-step.done:not(:last-child)::after{background:var(--admin-primary)}
.lf-dot{display:grid;place-items:center;width:27px;height:27px;border-radius:999px;font-size:11.5px;font-weight:800;color:var(--admin-text-muted);background:var(--admin-surface);border:2px solid var(--admin-border);transition:all .18s}
.lf-step:hover .lf-dot{border-color:var(--admin-primary)}
.lf-step.current .lf-dot{color:#fff;background:var(--admin-primary-strong);border-color:var(--admin-primary-strong);box-shadow:0 0 0 4px var(--admin-primary-soft)}
.lf-step.done .lf-dot{color:var(--admin-primary);background:var(--admin-primary-soft);border-color:var(--admin-primary)}
.lf-step-text{display:grid;gap:1px;min-width:0}
.lf-step-text b{font-size:11.5px;font-weight:700;color:var(--admin-text-secondary)}
.lf-step.current .lf-step-text b{color:var(--admin-text);font-weight:800}
.lf-step-text small{font-size:10px;font-weight:500;color:var(--admin-text-muted)}
.lf-actions button,.lf-add{display:inline-flex!important;align-items:center;justify-content:center;gap:8px}
.lf-actions button svg,.lf-add svg{display:inline-block;flex-shrink:0}
@media(max-width:700px){.lf-step{min-width:92px}.lf-step-text small{display:none}}

.lf{--gold:var(--admin-primary);--gold-soft:var(--admin-primary-soft);--gold-line:var(--admin-primary-border)}
.lf-title{margin:0;font-size:22px;font-weight:900;letter-spacing:-.025em;color:var(--admin-text)}
.lf-eyebrow{font-size:10px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:var(--admin-primary)}
.lf-section{position:relative;display:grid;gap:16px;padding:20px 22px;border-radius:18px;background:var(--admin-surface);border:1px solid var(--admin-border);box-shadow:0 30px 60px -44px rgba(15,23,42,.35)}
.lf-head{display:flex;align-items:center;gap:12px}
.lf-head h3{margin:0;font-size:14.5px;font-weight:800;letter-spacing:-.01em;color:var(--admin-text)}
.lf-head p{margin:1px 0 0;font-size:11.5px;font-weight:500;color:var(--admin-text-secondary)}
.lf-num{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;font-size:11.5px;font-weight:900;letter-spacing:.04em;color:var(--gold);background:var(--gold-soft);border:1px solid var(--gold-line);flex-shrink:0}
.lf input:not([type=checkbox]),.lf textarea,.lf select{border-radius:10px!important;font-size:12.5px!important;font-weight:600!important;padding:0 12px!important;height:38px;background:var(--admin-soft)!important;border:1px solid var(--admin-border)!important;transition:border-color .15s,box-shadow .15s,background .15s}
.lf textarea{padding:9px 12px!important;height:auto;line-height:1.55;resize:vertical}
.lf input:not([type=checkbox]):hover,.lf textarea:hover{border-color:var(--gold-line)!important}
.lf input:not([type=checkbox]):focus,.lf textarea:focus,.lf select:focus{outline:none;border-color:var(--gold)!important;box-shadow:0 0 0 3px var(--gold-soft);background:var(--admin-surface)!important}
.lf label>span:first-child{font-size:11px!important;letter-spacing:.01em}
.lf-tier-head,.lf-tier{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,.8fr) minmax(0,.8fr) minmax(0,2fr) 38px;gap:10px;align-items:center}
.lf-tier-head{padding:0 4px;font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--admin-text-muted)}
.lf-tier{padding:10px;border-radius:14px;border:1px solid var(--admin-border);background:var(--admin-bg)}
.lf-tier:hover{border-color:var(--gold-line)}
.lf-del{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;border:1px solid var(--status-failed-border);background:var(--status-failed-bg);color:var(--status-failed);cursor:pointer;transition:transform .12s,opacity .12s}
.lf-del:hover:not(:disabled){transform:scale(1.05)}.lf-del:disabled{opacity:.4;cursor:not-allowed}
.lf-add{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:10px;border:1px dashed var(--gold-line);background:var(--gold-soft);color:var(--gold);font-size:12px;font-weight:800;cursor:pointer}
.lf-add:disabled{opacity:.5;cursor:not-allowed}
.lf-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:4px 2px}
.lf-actions button{height:38px;padding:0 16px!important;border-radius:10px!important;font-size:12.5px!important}
@media(max-width:900px){.lf-tier-head{display:none}.lf-tier{grid-template-columns:1fr 1fr}.lf-tier>:nth-child(4){grid-column:1/-1}.lf-del{width:100%}.lf-section{padding:18px}}
`;

type Template = { id: string; name: string; blurb: string; Icon: LucideIcon; kind: Kind; fill: Partial<Form> };

const STD_REFUND = "Tickets are non-refundable once booked, except when the organizer cancels or reschedules the event. In that case the full ticket amount is refunded to the original payment method.";
const STD_TERMS = "Entry is only with a valid e-ticket QR code. The organizer reserves the right of admission. Outside food, drinks and prohibited items are not allowed. Tickets cannot be resold.";

/** One-click starting points. Prices, dates and venue are left for the organizer to fill in. */
const TEMPLATES: Template[] = [
  {
    id: "concert", name: "Live concert", blurb: "Music show with general, premium and VIP tickets", Icon: Music, kind: "event",
    fill: {
      category: "concert", description: "An unforgettable live music night featuring [artist name]. Doors open early so you can settle in before the show begins.",
      language: "English, Hindi", ageLimit: "All ages",
      highlights: "Live performance\nPremium sound and lighting\nFood and beverage stalls", lineup: "Headliner: \nSupport act: ",
      rules: "Doors open 90 minutes before the show\nNo outside food or drinks\nNo professional cameras", refundPolicy: STD_REFUND, terms: STD_TERMS,
      details: { eventType: "Live concert", performer: "", info: "Gates open at [time]. Show starts at [time]." },
      tiers: [
        { name: "General", description: "Standing entry", price: "", totalSeats: "" },
        { name: "Premium", description: "Priority entry and better view", price: "", totalSeats: "" },
        { name: "VIP", description: "Front zone with dedicated entry", price: "", totalSeats: "" },
      ],
    },
  },
  {
    id: "comedy", name: "Stand-up comedy night", blurb: "Seated show with regular and front-row tickets", Icon: Mic, kind: "event",
    fill: {
      category: "comedy", description: "A night of stand-up comedy with [comedian name] and guests. Expect an evening of laughs in an intimate setting.",
      language: "Hindi, English", ageLimit: "16+", highlights: "Headline stand-up set\nGuest comedians\nIntimate seating",
      rules: "Be seated 20 minutes before showtime\nNo recording of the show\nLate entry may not be permitted", refundPolicy: STD_REFUND, terms: STD_TERMS,
      details: { eventType: "Stand-up comedy", performer: "", info: "Runs for about 90 minutes with no interval." },
      tiers: [
        { name: "Regular", description: "Open seating", price: "", totalSeats: "" },
        { name: "Front row", description: "Closest seats to the stage", price: "", totalSeats: "" },
      ],
    },
  },
  {
    id: "match", name: "Sports match", blurb: "Stadium match with stand and pavilion tickets", Icon: Trophy, kind: "sports",
    fill: {
      description: "Watch [Team A] take on [Team B] live. Bring your friends and cheer your team on.", ageLimit: "All ages",
      highlights: "Live match action\nFamily-friendly stands\nFood counters inside the venue",
      rules: "Carry a valid photo ID\nNo glass bottles, sharp objects or banners with offensive content\nBags are checked at the gate", refundPolicy: STD_REFUND, terms: STD_TERMS,
      details: { sportType: "Cricket", tournament: "", matchFormat: "T20", teams: "", entryRules: "Gates open 2 hours before the start. Entry with e-ticket QR only." },
      tiers: [
        { name: "General stand", description: "Open stand seating", price: "", totalSeats: "" },
        { name: "Premium stand", description: "Covered seats with better view", price: "", totalSeats: "" },
        { name: "Pavilion", description: "Best view with lounge access", price: "", totalSeats: "" },
      ],
    },
  },
  {
    id: "esports", name: "Esports tournament", blurb: "Gaming event with spectator and participant passes", Icon: Gamepad2, kind: "gaming",
    fill: {
      description: "Compete or watch the best players battle it out in [game name]. Open registration with a live audience.", ageLimit: "13+",
      highlights: "Live commentary\nBig-screen gameplay\nPrize pool for winners",
      rules: "Players must report 45 minutes before their match\nBring your own peripherals unless stated\nFair-play rules apply and cheating means disqualification", refundPolicy: STD_REFUND, terms: STD_TERMS,
      details: { game: "", tournamentFormat: "Single elimination", participation: "team", registrationLimit: "", online: false, joinInfo: "Venue address and check-in details.", prize: "" },
      tiers: [
        { name: "Spectator", description: "Watch the tournament live", price: "", totalSeats: "" },
        { name: "Player entry", description: "Registration for one player or team", price: "", totalSeats: "" },
      ],
    },
  },
  {
    id: "workshop", name: "Workshop or meetup", blurb: "Small, single-ticket session with limited seats", Icon: Wrench, kind: "event",
    fill: {
      category: "workshop", description: "A hands-on session led by [host name]. You will learn [topic] and leave with practical skills you can use right away.",
      language: "English", ageLimit: "18+", highlights: "Hands-on practice\nSmall group\nCertificate of participation",
      rules: "Arrive 15 minutes early\nBring a laptop or notebook if needed", refundPolicy: STD_REFUND, terms: STD_TERMS,
      details: { eventType: "Workshop", performer: "", info: "Duration: [x] hours. Materials are provided." },
      tiers: [{ name: "Participant", description: "One seat in the session", price: "", totalSeats: "" }],
    },
  },
];

function TemplatePicker({ onPick }: { onPick: (tpl: Template) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Btn variant="primary" onClick={() => setOpen(true)} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 38, padding: "0 16px", borderRadius: 10, fontSize: 12.5 }}><LayoutTemplate size={15} /> Choose template</Btn>
      {open && (
        <Modal title="Choose a template" wide onClose={() => setOpen(false)}>
          <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "var(--admin-text-secondary)" }}>Selecting one fills the form. Your title, venue, city, address and dates are kept. You only add prices, seats and the banner.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 10 }}>
            {TEMPLATES.map((tpl) => (
              <button key={tpl.id} type="button" onClick={() => { setOpen(false); onPick(tpl); }}
                style={{ display: "flex", gap: 12, alignItems: "flex-start", textAlign: "left", padding: 14, borderRadius: 14, cursor: "pointer", background: "var(--admin-soft)", border: "1px solid var(--admin-border)", color: "inherit", font: "inherit" }}>
                <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 36, height: 36, borderRadius: 10, color: "var(--admin-primary)", background: "var(--admin-primary-soft)" }}><tpl.Icon size={18} /></span>
                <span>
                  <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: "var(--admin-text)" }}>{tpl.name}</span>
                  <span style={{ display: "block", marginTop: 2, fontSize: 12, lineHeight: 1.45, fontWeight: 500, color: "var(--admin-text-secondary)" }}>{tpl.blurb}</span>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

export default function ListingForm({ listingId }: { listingId?: string }) {
  const { orgFetch, can, active } = useOrganizer();
  const router = useRouter();
  const [form, setForm] = useState<Form>(empty());
  const [movieName, setMovieName] = useState("");
  const [loaded, setLoaded] = useState<(ListingDetail & Record<string, unknown>) | null>(null);
  const [loading, setLoading] = useState(Boolean(listingId));
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ tone: "red" | "green" | "amber"; text: string } | null>(null);
  const [step, setStep] = useState(0);
  const [ask, setAsk] = useState<{ title: string; text: string; confirm: string; tone?: "danger" | "primary"; run: () => void } | null>(null);
  const go = (n: number) => { setStep(n); window.scrollTo?.({ top: 0 }); document.querySelector("main")?.scrollTo?.({ top: 0, behavior: "smooth" }); };

  useEffect(() => {
    if (!listingId) return;
    orgFetch<{ listing: ListingDetail & Record<string, unknown> }>(`/organizer/listings/${listingId}`, { notifyOnError: false })
      .then(({ listing }) => {
        setLoaded(listing);
        setForm(fromListing(listing));
        setMovieName(String((listing.details as Record<string, unknown> | undefined)?.movieName || ""));
      })
      .catch((e) => setMsg({ tone: "red", text: errorText(e) }))
      .finally(() => setLoading(false));
  }, [listingId, orgFetch]);

  const lifecycle = loaded?.lifecycle || "draft";
  const live = ["published", "scheduled", "disabled"].includes(lifecycle);
  const locked = ["submitted", "under_review", "cancelled", "completed", "archived"].includes(lifecycle);
  const canEdit = can("listing.update") && !locked && active?.organization.status !== "deactivated" && active?.organization.status !== "suspended";

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setDetail = (key: string, value: string | boolean) => setForm((f) => ({ ...f, details: { ...f.details, [key]: value } }));
  const previewListing = useMemo(
    () => ({
      ...(loaded || {}),
      ...toPayload(form),
      _id: listingId || "new",
      lifecycle,
      reviewHistory: loaded?.reviewHistory || [],
      hasPendingChanges: false,
      ticketTypes: toPayload(form).ticketTypes.map((t) => ({ ...t, name: t.name || "—" })),
      details: { ...toPayload(form).details, ...(movieName && { movieName }) },
    }) as unknown as ListingDetail,
    [form, loaded, lifecycle, listingId, movieName]
  );

  const applyTemplate = (tpl: Template) =>
    setForm((f) => ({ ...empty(tpl.kind), ...tpl.fill, title: f.title, venue: f.venue, city: f.city, address: f.address, startDateTime: f.startDateTime, endDateTime: f.endDateTime, tiers: tpl.fill.tiers || empty().tiers }));

  async function save(thenSubmit = false) {
    setBusy(thenSubmit ? "submit" : "save");
    setMsg(null);
    try {
      let id = listingId;
      const body = JSON.stringify(toPayload(form));
      if (!id) {
        const created = await orgFetch<{ listing: { _id: string } }>("/organizer/listings", { method: "POST", notifyOnError: false, body });
        id = created.listing._id;
      } else {
        const saved = await orgFetch<{ listing: ListingDetail & Record<string, unknown>; needsReview?: boolean; fields?: string[] }>(`/organizer/listings/${id}`, { method: "PUT", notifyOnError: false, body });
        setLoaded(saved.listing);
        if (saved.needsReview) {
          setMsg({ tone: "amber", text: `Saved. Changes to ${saved.fields?.join(", ")} need admin approval. Customers keep seeing the last approved version until then.` });
          return;
        }
      }
      if (thenSubmit) {
        await orgFetch(`/organizer/listings/${id}/action`, { method: "POST", notifyOnError: false, body: JSON.stringify({ action: "submit" }) });
        router.push("/organizer/approvals");
        return;
      }
      if (!listingId) router.replace(`/organizer/listings/${id}`);
      else setMsg({ tone: "green", text: live ? "Changes saved and live." : "Draft saved." });
    } catch (err) {
      setMsg({ tone: "red", text: errorText(err) });
    } finally {
      setBusy("");
    }
  }

  if (loading) return <Spinner />;
  const kind = form.listingType;
  const done = [
    Boolean(form.title.trim() && form.description.trim() && (kind !== "movie" || form.details.movieId)),
    DETAIL_FIELDS[kind].some((d) => form.details[d.key]),
    Boolean(form.venue.trim() && form.city.trim() && form.startDateTime && form.endDateTime),
    form.tiers.some((t) => t.name.trim() && Number(t.price) >= 0 && t.price !== "" && Number(t.totalSeats) > 0),
    Boolean(form.bannerImage.trim()),
    Boolean(form.refundPolicy.trim() && form.terms.trim()),
    false,
  ];
  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16 } as const;

  return (
    <div className="lf" style={{ display: "grid", gap: 14, paddingBottom: 32, minWidth: 0 }}>
      <style>{LUXE_CSS}</style>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <div className="lf-eyebrow">{listingId ? "Listing editor" : "New listing"}</div>
          <h1 className="lf-title">{listingId ? "Edit listing" : "Create a listing"}</h1>
          <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 500, color: "var(--admin-text-secondary)" }}>{done.slice(0, 6).filter(Boolean).length} of 6 sections complete. Your changes are kept as you move between steps.</p>
        </div>
        {listingId && <Badge status={lifecycle} />}
        {!listingId && canEdit && <div style={{ marginLeft: "auto" }}><TemplatePicker onPick={applyTemplate} /></div>}
      </div>

      {loaded?.review?.comment && ["changes_requested", "rejected"].includes(lifecycle) && <Notice tone="amber">EpicShow review: {loaded.review.comment}</Notice>}
      {locked && <Notice tone="amber">{["submitted", "under_review"].includes(lifecycle) ? "This listing is being reviewed and cannot be edited right now." : `A ${lifecycle} listing cannot be edited.`}</Notice>}
      {live && <Notice tone="blue">This listing is live. Changes to dates, venue, tickets, line-up, age limit, refund policy or terms are sent for review and the last approved version stays public until then.</Notice>}
      {loaded?.hasPendingChanges && <Notice tone="amber">You have edits waiting for EpicShow review.</Notice>}

      <div className="lf-layout">
        <nav className="lf-timeline" aria-label="Listing steps">
          {STEPS.map((st, i) => {
            const state = i === step ? "current" : done[i] ? "done" : "todo";
            return (
              <button key={st.title} type="button" className={`lf-step ${state}`} aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
                <span className="lf-dot">{state === "done" ? <Check size={14} /> : i + 1}</span>
                <span className="lf-step-text"><b>{st.title}</b><small>{st.sub}</small></span>
              </button>
            );
          })}
        </nav>
        <fieldset className="lf-body" disabled={!canEdit} style={{ border: "none", padding: 0, margin: 0, display: "grid", gap: 20, minWidth: 0, alignContent: "start" }}>

      {step === 0 && (
      <Section n={1} title="Basics" sub="What are you hosting?">
        <div style={grid}>
          <Field label="Listing type">
            <select style={input} value={kind} disabled={Boolean(listingId)} onChange={(e) => setForm({ ...empty(e.target.value as Kind), title: form.title, description: form.description })}>
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </Field>
          {kind === "event" && (
            <Field label="Category">
              <select style={input} value={form.category} onChange={(e) => set("category", e.target.value)}>{EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select>
            </Field>
          )}
          <Field label="Title" span><input style={input} value={form.title} maxLength={120} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Description" span><textarea style={{ ...input, minHeight: 90 }} value={form.description} maxLength={5000} onChange={(e) => set("description", e.target.value)} /></Field>
        </div>
        {kind === "movie" && (
          <Field label={`Movie${movieName ? `: ${movieName}` : ""}`} hint="Screenings use movies from the EpicShow catalogue. You cannot add new movies.">
            <MoviePicker value={String(form.details.movieId || "")} onPick={(m) => { setDetail("movieId", m._id); setMovieName(m.name); if (!form.title) set("title", m.name); }} />
          </Field>
        )}
      </Section>
      )}

      {step === 1 && (
      <Section n={2} title={`${KIND_LABEL[kind]} details`} sub="Specifics for this type of listing">
        <div style={grid}>
          {DETAIL_FIELDS[kind].map((d) => (
            <Field key={d.key} label={d.label} hint={d.hint} span={d.type === "textarea"}>
              {d.type === "textarea" ? <textarea style={{ ...input, minHeight: 70 }} value={String(form.details[d.key] || "")} onChange={(e) => setDetail(d.key, e.target.value)} />
                : d.type === "select" ? <select style={input} value={String(form.details[d.key] || d.options?.[0])} onChange={(e) => setDetail(d.key, e.target.value)}>{d.options?.map((o) => <option key={o} value={o}>{label(o)}</option>)}</select>
                : d.type === "checkbox" ? <input type="checkbox" checked={Boolean(form.details[d.key])} onChange={(e) => setDetail(d.key, e.target.checked)} />
                : <input style={input} inputMode={d.type === "number" ? "numeric" : undefined} value={String(form.details[d.key] ?? "")} onChange={(e) => setDetail(d.key, e.target.value)} />}
            </Field>
          ))}
        </div>
      </Section>
      )}

      {step === 2 && (
      <Section n={3} title="Venue & schedule" sub="Where and when it happens">
        <div style={grid}>
          <Field label="Venue"><input style={input} value={form.venue} maxLength={120} onChange={(e) => set("venue", e.target.value)} /></Field>
          <Field label="City"><input style={input} value={form.city} maxLength={60} onChange={(e) => set("city", e.target.value)} /></Field>
          <Field label="Address" span><input style={input} value={form.address} maxLength={300} onChange={(e) => set("address", e.target.value)} /></Field>
          <Field label="Starts"><input type="datetime-local" style={input} value={form.startDateTime} onChange={(e) => set("startDateTime", e.target.value)} /></Field>
          <Field label="Ends"><input type="datetime-local" style={input} value={form.endDateTime} onChange={(e) => set("endDateTime", e.target.value)} /></Field>
          <Field label="Bookings open" hint="Optional. Blank means as soon as it is live."><input type="datetime-local" style={input} value={form.bookingOpensAt} onChange={(e) => set("bookingOpensAt", e.target.value)} /></Field>
          <Field label="Bookings close" hint="Optional. Blank means until the start."><input type="datetime-local" style={input} value={form.bookingClosesAt} onChange={(e) => set("bookingClosesAt", e.target.value)} /></Field>
          <Field label="Publish at" hint="Optional. After approval it goes live at this time."><input type="datetime-local" style={input} value={form.publishAt} onChange={(e) => set("publishAt", e.target.value)} /></Field>
        </div>
      </Section>
      )}

      {step === 3 && (
      <Section n={4} title="Tickets & inventory" sub="Categories, prices and how many you will sell">
        <div className="lf-tier-head" aria-hidden><span>Category</span><span>Price (₹)</span><span>Quantity</span><span>Description</span><span /></div>
        {form.tiers.map((t, i) => {
          const upd = (patch: Partial<Tier>) => set("tiers", form.tiers.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="lf-tier">
              <input aria-label="Category name" placeholder="e.g. VIP" style={input} value={t.name} maxLength={40} onChange={(e) => upd({ name: e.target.value })} />
              <input aria-label="Price in rupees" placeholder="0" style={input} inputMode="decimal" value={t.price} onChange={(e) => upd({ price: e.target.value })} />
              <input aria-label="Quantity" placeholder="0" style={input} inputMode="numeric" value={t.totalSeats} onChange={(e) => upd({ totalSeats: e.target.value })} />
              <input aria-label="Description" placeholder="What is included" style={input} value={t.description} maxLength={200} onChange={(e) => upd({ description: e.target.value })} />
              <button type="button" className="lf-del" aria-label="Remove ticket category" title="Remove" disabled={form.tiers.length === 1} onClick={() => setAsk({ title: "Remove this ticket category?", text: `“${t.name || "Untitled category"}” will be removed from the listing.`, confirm: "Remove", tone: "danger", run: () => set("tiers", form.tiers.filter((_, j) => j !== i)) })}><Trash2 size={16} /></button>
            </div>
          );
        })}
        <div><button type="button" className="lf-add" disabled={form.tiers.length >= 10} onClick={() => set("tiers", [...form.tiers, { name: "", description: "", price: "", totalSeats: "" }])}><Plus size={15} /> Add ticket category</button></div>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12.5, fontWeight: 700, color: "var(--admin-text)" }}>
          <input type="checkbox" checked={form.bookingOpen} onChange={(e) => set("bookingOpen", e.target.checked)} /> Accept bookings while live
        </label>
      </Section>
      )}

      {step === 4 && (
      <Section n={5} title="Media" sub="Banner, trailer and gallery">
        <div style={grid}>
          <Field label="Banner image link" hint="https:// link"><input style={input} value={form.bannerImage} onChange={(e) => set("bannerImage", e.target.value)} /></Field>
          <Field label="Trailer or media link"><input style={input} value={form.trailerUrl} onChange={(e) => set("trailerUrl", e.target.value)} /></Field>
          <Field label="Gallery image links" hint="One https:// link per line, up to 12" span><textarea style={{ ...input, minHeight: 60 }} value={form.galleryImages} onChange={(e) => set("galleryImages", e.target.value)} /></Field>
        </div>
      </Section>
      )}

      {step === 5 && (
      <Section n={6} title="Entry, policies & contact" sub="What attendees need to know">
        <div style={grid}>
          <Field label="Language"><input style={input} value={form.language} onChange={(e) => set("language", e.target.value)} /></Field>
          <Field label="Age limit"><input style={input} value={form.ageLimit} onChange={(e) => set("ageLimit", e.target.value)} placeholder="e.g. 18+" /></Field>
          <Field label="Line-up or cast" hint="One per line" span><textarea style={{ ...input, minHeight: 60 }} value={form.lineup} onChange={(e) => set("lineup", e.target.value)} /></Field>
          <Field label="Highlights" hint="One per line"><textarea style={{ ...input, minHeight: 60 }} value={form.highlights} onChange={(e) => set("highlights", e.target.value)} /></Field>
          <Field label="Entry requirements" hint="One per line"><textarea style={{ ...input, minHeight: 60 }} value={form.rules} onChange={(e) => set("rules", e.target.value)} /></Field>
          <Field label="Cancellation & refund policy" span><textarea style={{ ...input, minHeight: 70 }} value={form.refundPolicy} onChange={(e) => set("refundPolicy", e.target.value)} /></Field>
          <Field label="Terms & conditions" span><textarea style={{ ...input, minHeight: 70 }} value={form.terms} onChange={(e) => set("terms", e.target.value)} /></Field>
          <Field label="Support contact" span><input style={input} value={form.supportContact} onChange={(e) => set("supportContact", e.target.value)} placeholder="Email or phone attendees can reach" /></Field>
        </div>
      </Section>
      )}

      {step === 6 && (
        <section className="lf-section">
          <header className="lf-head"><span className="lf-num">07</span><div><h3>Review</h3><p>This is how your listing will look. Go back to any step to change something.</p></div></header>
          <ListingPreview listing={previewListing} />
        </section>
      )}
        </fieldset>
      </div>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="lf-actions">
        <Btn disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft size={14} /> Back</Btn>
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text-muted)" }}>Step {step + 1} of {STEPS.length}</span>
        <div style={{ flex: 1 }} />
        {canEdit && (
          <Btn variant="ghost" busy={busy === "save"} disabled={Boolean(busy)} onClick={() => setAsk({ title: live ? "Save changes?" : "Save this draft?", text: live ? "Changes to reviewed fields will be sent to EpicShow for approval." : "Your progress is saved. You can keep editing and submit later.", confirm: live ? "Save changes" : "Save draft", tone: "primary", run: () => save(false) })}>{live ? "Save changes" : "Save draft"}</Btn>
        )}
        {step < STEPS.length - 1 ? (
          <Btn variant="primary" onClick={() => go(step + 1)}>Continue <ArrowRight size={14} /></Btn>
        ) : (
          canEdit && !live && can("listing.submit") && <Btn variant="primary" busy={busy === "submit"} disabled={Boolean(busy)} onClick={() => setAsk({ title: "Submit for review?", text: "EpicShow will review your listing. You will not be able to edit it while it is under review.", confirm: "Submit for review", tone: "primary", run: () => save(true) })}>Save &amp; submit for review</Btn>
        )}
      </div>
      {ask && (
        <Modal title={ask.title} onClose={() => setAsk(null)}>
          <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.6, color: "var(--admin-text-secondary)" }}>{ask.text}</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Btn onClick={() => setAsk(null)}>Cancel</Btn>
            <Btn variant={ask.tone === "danger" ? "danger" : "primary"} onClick={() => { const run = ask.run; setAsk(null); run(); }}>{ask.confirm}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
