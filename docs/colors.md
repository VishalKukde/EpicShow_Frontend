# EpicShow — Colour System

Every colour the app actually ships, where it comes from, and when to use it.

> **Swatches:** the coloured blocks below are inline HTML. They render in the VS Code Markdown preview
> (`Ctrl+Shift+V`) and most doc tools. GitHub strips inline styles, so there you'll see the hex values only —
> those are the source of truth either way.

**Source files**

| What | File |
|---|---|
| Theme tokens (light + dark) | [`app/globals.css`](../app/globals.css) |
| Landing v2 tokens | [`components/landing/v2/landingV2.module.css`](../components/landing/v2/landingV2.module.css) |
| Ticket modal tokens | [`app/profile/bookings/[type]/@modal/(.)ticket/[id]/components/ticketModal.module.css`](../app/profile/bookings/%5Btype%5D/@modal/(.)ticket/%5Bid%5D/components/ticketModal.module.css) |
| Admin chart palette | [`app/admin/components/adminDashboard/constants.ts`](../app/admin/components/adminDashboard/constants.ts) |

---

## 1. How theming works

- The theme is a class on `<html>`: **`theme-light`** or **`theme-dark`** (set by the inline script in `app/layout.tsx`).
- Tailwind's `dark:` variant is wired to that class in `app/globals.css`:
  ```css
  @custom-variant dark (&:where(.theme-dark, .theme-dark *));
  ```
- Colours come from **CSS variables** re-declared per theme (89 in light, 98 in dark). Components read them as
  `var(--surface)`, `var(--text-muted)`, … or use Tailwind utilities with a `dark:` variant.

**Rule of thumb:** use a token (`var(--surface)`) for anything structural — background, text, border. Use a brand
hex or Tailwind utility only for accents, badges and illustrations.

---

## 2. Brand palette

### Primary — Indigo

The action colour: primary buttons, links, focus rings, active nav, admin accents.

<table>
<tr><td width="90" style="background:#818cf8">&nbsp;</td><td><b>Indigo 400</b></td><td><code>#818cf8</code></td><td>Dark-mode accent text, Movies category, soft glows</td></tr>
<tr><td style="background:#6366f1">&nbsp;</td><td><b>Indigo 500 — PRIMARY</b></td><td><code>#6366f1</code></td><td>The brand colour. Buttons, gradients, active states, focus rings</td></tr>
<tr><td style="background:#4f46e5">&nbsp;</td><td><b>Indigo 600</b></td><td><code>#4f46e5</code></td><td>Hover/pressed state, gradient mid-stop</td></tr>
<tr><td style="background:#4338ca">&nbsp;</td><td><b>Indigo 700</b></td><td><code>#4338ca</code></td><td>Fourth chart series (deep primary)</td></tr>
</table>

### Secondary — Sky

Pairs with indigo in every gradient; used for informational highlights.

<table>
<tr><td width="90" style="background:#38bdf8">&nbsp;</td><td><b>Sky 400 — SECONDARY</b></td><td><code>#38bdf8</code></td><td>Gradient end-stop, secondary highlights</td></tr>
<tr><td style="background:#0284c7">&nbsp;</td><td><b>Sky 600</b></td><td><code>#0284c7</code></td><td>Dark-mode chart step for the secondary</td></tr>
<tr><td style="background:#06b6d4">&nbsp;</td><td><b>Cyan 500</b></td><td><code>#06b6d4</code></td><td>Trains category accent — storefront only, never in admin</td></tr>
</table>

### Accent — Gold / Amber

Ratings, Pro membership, "coming soon" warnings.

<table>
<tr><td width="90" style="background:#fcd34d">&nbsp;</td><td><b>Amber 300</b></td><td><code>#fcd34d</code></td><td>Pro gradient highlight, gold text</td></tr>
<tr><td style="background:#f59e0b">&nbsp;</td><td><b>Amber 500 — ACCENT</b></td><td><code>#f59e0b</code></td><td>Star ratings, Gaming category, Pro badge, warning banners</td></tr>
<tr><td style="background:#d97706">&nbsp;</td><td><b>Amber 600</b></td><td><code>#d97706</code></td><td>Gold gradient end-stop</td></tr>
</table>

### Signature gradients

| Name | Definition | Used for |
|---|---|---|
| Brand gradient | `linear-gradient(120deg, #6366f1 0%, #818cf8 45%, #38bdf8 100%)` | Headline accent words, logo badge |
| Primary button | `linear-gradient(135deg, #6366f1 0%, #4f46e5 50%, #38bdf8 140%)` | Landing v2 "Book tickets" |
| Gold (Pro) | `linear-gradient(120deg, #fcd34d 0%, #f59e0b 55%, #fbbf24 100%)` | EpicShow Pro band and pills |

---

## 3. Semantic colours

| Meaning | Colour | Hex | Where |
|---|---|---|---|
| <span style="background:#10b981">&nbsp;&nbsp;&nbsp;&nbsp;</span> Success / paid | Emerald 500 | `#10b981` | Paid & confirmed chips, Sports accent, positive stats |
| <span style="background:#047857">&nbsp;&nbsp;&nbsp;&nbsp;</span> Success text (light) | Emerald 700 | `#047857` | Chip text on light backgrounds |
| <span style="background:#f59e0b">&nbsp;&nbsp;&nbsp;&nbsp;</span> Warning / pending | Amber 500 | `#f59e0b` | Pending & refund-initiated chips, disabled-section banners |
| <span style="background:#fb7185">&nbsp;&nbsp;&nbsp;&nbsp;</span> Danger (soft) | Rose 400 | `#fb7185` | Cancel actions, "made with ♥" |
| <span style="background:#ef4444">&nbsp;&nbsp;&nbsp;&nbsp;</span> Danger (strong) | Red 500 | `#ef4444` | Destructive confirms, failed payments, logout confirm |
| <span style="background:#6366f1">&nbsp;&nbsp;&nbsp;&nbsp;</span> Info / refunded | Indigo 500 | `#6366f1` | Refunded chips, informational notices |
| <span style="background:#64748b">&nbsp;&nbsp;&nbsp;&nbsp;</span> Neutral / expired | Slate 500 | `#64748b` | Expired & inactive chips |

### Booking / payment status palette

Every state has its **own hue** — paid, pending, failed, cancelled and expired are never the same colour.
Defined once in `app/globals.css` as `--status-*` and consumed by the admin tables and the ticket modal,
so a status looks identical wherever it appears.

| Status | Hue | Light text | Dark text | Token |
|---|---|---|---|---|
| <span style="background:#059669">&nbsp;&nbsp;&nbsp;&nbsp;</span> `paid` / `confirmed` / `upcoming` | Emerald | `#059669` | `#34d399` | `--status-paid` |
| <span style="background:#b45309">&nbsp;&nbsp;&nbsp;&nbsp;</span> `pending` / `processing` | Amber | `#b45309` | `#fbbf24` | `--status-pending` |
| <span style="background:#dc2626">&nbsp;&nbsp;&nbsp;&nbsp;</span> `failed` | Red | `#dc2626` | `#f87171` | `--status-failed` |
| <span style="background:#db2777">&nbsp;&nbsp;&nbsp;&nbsp;</span> `cancelled` | Pink | `#db2777` | `#f472b6` | `--status-cancelled` |
| <span style="background:#475569">&nbsp;&nbsp;&nbsp;&nbsp;</span> `expired` | Slate | `#475569` | `#94a3b8` | `--status-expired` |
| <span style="background:#4f46e5">&nbsp;&nbsp;&nbsp;&nbsp;</span> `refunded` | Indigo | `#4f46e5` | `#a5b4fc` | `--status-refunded` |
| <span style="background:#0369a1">&nbsp;&nbsp;&nbsp;&nbsp;</span> `refund_initiated` | Sky | `#0369a1` | `#7dd3fc` | `--status-refund-initiated` |

Each token has `-bg` and `-border` companions for the chip tint and outline:

```jsx
style={{
  background: "var(--status-cancelled-bg)",
  color: "var(--status-cancelled)",
  boxShadow: "inset 0 0 0 1px var(--status-cancelled-border)",
}}
```

---

## 4. Theme tokens (light ↔ dark)

The structural palette. **Always prefer these over raw hex.**

### Core

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` | <span style="background:#f7f8fa">&nbsp;&nbsp;&nbsp;</span> `#f7f8fa` | <span style="background:#09090b">&nbsp;&nbsp;&nbsp;</span> `#09090b` | Page background (`body`) |
| `--surface` | <span style="background:#ffffff">&nbsp;&nbsp;&nbsp;</span> `#ffffff` | <span style="background:#18181b">&nbsp;&nbsp;&nbsp;</span> `#18181b` | Cards, modals, panels |
| `--border` | <span style="background:#e5e7eb">&nbsp;&nbsp;&nbsp;</span> `#e5e7eb` | `rgba(161,161,170,0.24)` | Dividers, card outlines |
| `--foreground` / `--text-primary` | <span style="background:#171717">&nbsp;&nbsp;&nbsp;</span> `#171717` | <span style="background:#f4f4f5">&nbsp;&nbsp;&nbsp;</span> `#f4f4f5` | Headings, primary copy |
| `--text-secondary` | <span style="background:#374151">&nbsp;&nbsp;&nbsp;</span> `#374151` | <span style="background:#d4d4d8">&nbsp;&nbsp;&nbsp;</span> `#d4d4d8` | Body copy |
| `--text-muted` | <span style="background:#6b7280">&nbsp;&nbsp;&nbsp;</span> `#6b7280` | <span style="background:#a1a1aa">&nbsp;&nbsp;&nbsp;</span> `#a1a1aa` | Labels, captions, meta |

### Landing / hero

| Token | Light | Dark | Use |
|---|---|---|---|
| `--hero-page-bg` | <span style="background:#eff4ff">&nbsp;&nbsp;&nbsp;</span> `#eff4ff` | <span style="background:#080a10">&nbsp;&nbsp;&nbsp;</span> `#080a10` | Landing page canvas |
| `--hero-header-text` | `#0f172a` | `#f8fafc` | Hero headline |
| `--hero-header-muted` | `rgba(51,65,85,0.7)` | `rgba(148,163,184,0.88)` | Hero sub-copy |
| `--hero-header-border` | `rgba(15,23,42,0.12)` | `rgba(148,163,184,0.22)` | Glass pill borders |
| `--hero-grid-line` | `rgba(148,163,184,0.18)` | `rgba(148,163,184,0.08)` | Background grid |
| `--bottom-nav-bg` | `rgba(255,255,255,0.84)` | `rgba(9,9,11,0.86)` | Mobile bottom nav |

### Profile, auth and admin

These build on the core tokens, so they flip with the theme automatically.

- `--profile-*` — profile shell, menus, stat cards, logout confirmation.
- `--auth-*` — login/register page background, cards, inputs, error states.
- `--admin-*` — admin shell. `--admin-bg`, `--admin-surface`, `--admin-border`, `--admin-text*` simply alias the
  core tokens; `--admin-hero-*`, `--admin-success-*` and `--admin-chart-muted` add dashboard-only shades.

---

## 5. Category accents

One colour per booking vertical — used on the landing tiles, category cards and section badges.

<table>
<tr><td width="90" style="background:#818cf8">&nbsp;</td><td><b>Movies</b></td><td><code>#818cf8</code></td><td>Indigo 400</td></tr>
<tr><td style="background:#10b981">&nbsp;</td><td><b>Sports</b></td><td><code>#10b981</code></td><td>Emerald 500</td></tr>
<tr><td style="background:#06b6d4">&nbsp;</td><td><b>Trains</b></td><td><code>#06b6d4</code></td><td>Cyan 500</td></tr>
<tr><td style="background:#f59e0b">&nbsp;</td><td><b>Gaming</b></td><td><code>#f59e0b</code></td><td>Amber 500</td></tr>
</table>

---

## 6. Admin section — strict three-colour rule

The whole admin area (`app/admin/**`) uses **one primary, one secondary, one accent** — nothing else,
whatever the screen or the category. Movies, Sports, Trains and Gaming panels all share this palette;
none of them keeps its storefront category colour.

<table>
<tr><td width="90" style="background:#6366f1">&nbsp;</td><td><b>Primary</b></td><td><code>#6366f1</code> · dark <code>#818cf8</code></td><td>Buttons, active tabs, section icons, links, focus, selected chips, chart series 1</td></tr>
<tr><td style="background:#38bdf8">&nbsp;</td><td><b>Secondary</b></td><td><code>#38bdf8</code> · dark <code>#7dd3fc</code></td><td>Supporting stat tiles, second chart series, subtle highlights</td></tr>
<tr><td style="background:#f59e0b">&nbsp;</td><td><b>Accent</b></td><td><code>#f59e0b</code> · dark <code>#fbbf24</code></td><td>Attention items: pending queues, "disabled" badges, third chart series</td></tr>
</table>

Tokens live in `app/globals.css` (`html` block for light, `html.theme-dark` for dark):

```css
--admin-primary / --admin-primary-strong / --admin-primary-soft / --admin-primary-border
--admin-secondary / --admin-secondary-soft
--admin-accent / --admin-accent-soft
```

### The only exception: status

Status colours stay, because an admin must read state at a glance. They are **never** used for decoration:

| State | Colour | Where |
|---|---|---|
| Success — confirmed, active, operational | Emerald `#10b981` (dark `#34d399`) | "Paid" KPI, online dots, success banners |
| Warning — deactivate, maintenance | Amber `#f59e0b` (dark `#fbbf24`) | Warning banners, deactivate confirm |
| Danger — blocked, delete | Red `#ef4444` (dark `#f87171`) | Delete buttons, error banners |

Booking and payment **status chips** use the seven-hue palette in §3 — each state has its own colour, so
paid, pending, failed, cancelled and expired are never confused.

Anything that is **not** reporting state — a page-header icon, a "Save" or "Download" button, a selected
tab, a price, a stat tile — uses primary / secondary / accent.

### Dark mode

Dark steps are chosen for the dark surface, not flipped from light. Accent **text** at 500/600 is too dim on
`#18181b`, so admin components pair it with a lighter dark step:

```jsx
className="text-indigo-500 dark:text-indigo-400"   // same for amber and sky
```

### What was removed

Purple, violet, fuchsia, pink, cyan, blue and teal no longer appear anywhere in the admin, and the second
indigo (`#6C63FF`) was folded into the brand `#6366f1`.

---

## 7. Admin dashboard charts

Fixed order from `adminDashboard/constants.ts` — one hue per category, never cycled:

<table>
<tr><td width="90" style="background:#6366F1">&nbsp;</td><td><code>#6366F1</code></td><td>Series 1 — Movies (primary)</td></tr>
<tr><td style="background:#F59E0B">&nbsp;</td><td><code>#F59E0B</code></td><td>Series 2 — Gaming (accent)</td></tr>
<tr><td style="background:#38BDF8">&nbsp;</td><td><code>#38BDF8</code></td><td>Series 3 — Sports (secondary)</td></tr>
<tr><td style="background:#4338CA">&nbsp;</td><td><code>#4338CA</code></td><td>Series 4 — Trains (deep primary)</td></tr>
</table>

Dark-mode steps (`--admin-chart-1..4` under `html.theme-dark`): `#6366F1`, `#D97706`, `#0284C7`, `#4F46E5`.
Both sets were checked with the palette validator for lightness band, chroma, colour-blind separation and
contrast against their own surface — re-run it if you change a series colour.

Axis and gridlines use `--admin-chart-muted` → `rgba(148,163,184,0.78)` light, `rgba(63,63,70,1)` dark.

---

## 8. Scoped palettes

### Landing v2 (`landingV2.module.css`)

Re-exports the theme tokens under `--lx-*` so the landing page can be restyled without touching the app:

| Token | Value |
|---|---|
| `--lx-bg` / `--lx-text` / `--lx-muted` / `--lx-line` | alias `--hero-*` tokens |
| `--lx-accent` | `#6366f1` |
| `--lx-accent-soft` | `#818cf8` |
| `--lx-sky` | `#38bdf8` |
| `--lx-gold` | `#f59e0b` |
| `--lx-rose` | `#fb7185` |
| `--lx-card` | `rgba(255,255,255,0.72)` light · `rgba(17,20,31,0.72)` dark |
| `--lx-glow` | `rgba(99,102,241,0.22)` light · `rgba(99,102,241,0.32)` dark |

Category tiles and the Pro band stay dark in both themes, on `#0b0d16`–`#111427`.

### Ticket modal (`ticketModal.module.css`)

`--tk-surface`, `--tk-line`, `--tk-text`, `--tk-muted` alias the core tokens; `--tk-accent` is `#6366f1`.
The ticket stub is always dark: `linear-gradient(160deg, #111427, #0b0d16)`.

---

## 9. Neutral scales in use

The app leans on three Tailwind neutral families. Keep them consistent per area rather than mixing:

| Family | Used in | Most-used steps |
|---|---|---|
| **slate** | Landing, sports, trains, checkout | `slate-200`, `slate-900`, `slate-500`, `slate-400` |
| **zinc** | Profile, dark surfaces | `zinc-800`, `zinc-400`, `zinc-700`, `zinc-100` |
| **gray** | Older movie/booking screens, ticket modal | `gray-200`, `gray-900`, `gray-500` |

---

## 10. Practical rules

1. **Structure uses tokens.** Backgrounds, text and borders → `var(--surface)`, `var(--text-muted)`, `var(--border)`.
   Never hard-code `#fff` or `#18181b` for a surface.
2. **Accents may use hex or Tailwind.** `#6366f1` / `indigo-500` for primary actions; `#f59e0b` / `amber-500` for
   ratings and warnings.
3. **Every new colour needs both themes.** If you add a token, add it to `html.theme-light` **and**
   `html.theme-dark` in `app/globals.css`.
4. **Status colours come from the table in §3** — don't invent a new green or red for a chip.
5. **One neutral family per screen** (see §8). Mixing slate and zinc in one card is the usual cause of "slightly
   off" greys.
6. **Toasts are not themed here.** `lib/toast.ts` wraps SweetAlert2; its success/error/warning/info icons use
   SweetAlert2 defaults, so they will not match these tokens exactly.
7. **Contrast:** body copy uses `--text-secondary`, never `--text-muted`, on `--surface`. Muted is for labels and
   captions only.

### Changing the brand colour

Indigo appears in three places: the theme tokens in `app/globals.css`, the `--lx-*` tokens in
`landingV2.module.css`, and Tailwind `indigo-*` utilities across components. Update the first two, then
search for `indigo-` and `#6366f1` to catch the rest.
