// Chooses the movie, show and seats that match a command. No network and no browser APIs.
import type { SeatRow } from "@/types/Seat";
import type { SeatWish, TimeWish } from "./parse";

export type Cinema = { id: string; name: string; slots: string[] };
export type Show = { cinemaId: string; cinema: string; slot: string; minutes: number };

const DIGITS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5" };
const IGNORED = new Set(["event", "match", "game", "ticket", "tickets", "seat", "seats", "pass", "vs", "vip", "row", "front", "stand", "the", "a", "an", "of", "and", "part", "movie", "film", "new", "day", "to", "in", "on", "at", "for", "my", "me", "this", "that", "show", "book", "select", "open"]);

const words = (value: string) =>
  (value.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((word) => DIGITS[word] ?? word);

// Everyday words, which must not be mistaken for a title that is one letter off ("like" and "Live").
const EVERYDAY = new Set(["like", "love", "hate", "want", "have", "what", "when", "time", "some", "good", "nice", "well", "will", "here", "there", "about", "more", "most", "make", "take", "come", "came", "look", "tell", "talk", "know", "need", "help", "hello", "does", "done", "gone", "come", "home", "food", "life", "line", "mine", "fine", "nine", "five", "just", "with", "then", "them", "they", "your", "please", "thank", "today", "night", "right", "light", "sing", "king", "wait", "went", "were", "where"]);

// One wrong, missing or extra letter still counts: speech recognition is rarely exact with titles.
const close = (a: string, b: string) => {
  if (a === b) return true;
  if (EVERYDAY.has(b)) return false;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};

export type Named = { name: string; teams?: string[] };

function score(said: string[], item: Named) {
    const joined = said.join("");
    // A match is named by either team, in full or by its initials (CSK).
    if (item.teams) {
      const hits = item.teams.filter((team) => {
        const parts = words(team);
        const initials = parts.map((part) => part[0]).join("");
        return joined.includes(parts.join("")) || (parts.length > 1 && said.includes(initials)) || (parts.length === 1 && said.includes(parts[0]));
      }).length;
      return hits ? 1 + hits : 0;
    }
    const title = words(item.name);
    const main = title.filter((word) => !IGNORED.has(word));
    const hits = main.filter((word) => word.length > 2 && said.some((other) => close(word, other)));
    const wholeTitle = title.join("").length > 4 && joined.includes(title.join(""));
    // "spiderman" for "Spider-Man"
    const compound = main.length > 1 && joined.includes(main[0] + main[1]);
    return wholeTitle ? 2 : compound ? 1.5 : hits.length ? hits.length / main.length + hits.length / 10 : 0;
}

/** What the sentence names, best first. More than one means it is ambiguous. */
export function matchMovies<T extends Named>(text: string, items: T[]): T[] {
  const said = words(text);
  const scored = items.map((item) => ({ item, score: score(said, item) }));
  const best = Math.max(0, ...scored.map((entry) => entry.score));
  return best ? scored.filter((entry) => entry.score === best).map((entry) => entry.item) : [];
}

export type Tier = { key: string; name: string; price: number; availableSeats: number };

/** Ticket types and how many of each, from a sentence. A string means something has to be asked. */
export function pickTickets(text: string, tiers: Tier[], wish: SeatWish | undefined): Record<string, number> | string {
  const open = tiers.filter((tier) => tier.availableSeats > 0);
  if (!open.length) return "These tickets are sold out.";
  const offer = open.map((tier) => `${tier.name} ₹${tier.price}`).join(" or ");
  const said = words(text).join(" ");
  const chosen: Record<string, number> = {};

  for (const tier of tiers) {
    // "front row" may arrive as "frontrow", and the other way round.
    const name = words(tier.name).join(" ?");
    if (!name) continue;
    const match = new RegExp(`(?:\\b(\\d{1,2}) )?\\b${name}\\b`).exec(said);
    if (match) chosen[tier.key] = Number(match[1] ?? wish?.count ?? 1);
  }

  if (!Object.keys(chosen).length) {
    if (!wish?.count && !wish?.maxTotal && !wish?.maxEach) return `Which tickets and how many? There is ${offer}.`;
    const byPrice = [...open].sort((a, b) => a.price - b.price);
    if (open.length > 1 && !wish.maxTotal && !wish.maxEach) return `Which type: ${offer}?`;
    chosen[byPrice[0].key] = wish.count ?? 1;
  }

  let total = 0;
  for (const [key, quantity] of Object.entries(chosen)) {
    const tier = tiers.find((item) => item.key === key)!;
    if (quantity > tier.availableSeats) return tier.availableSeats ? `Only ${tier.availableSeats} ${tier.name} tickets are left.` : `${tier.name} is sold out.`;
    if (wish?.maxEach && tier.price > wish.maxEach) return `${tier.name} is ₹${tier.price} each. There is ${offer}.`;
    total += tier.price * quantity;
  }
  if (wish?.maxTotal && total > wish.maxTotal) return `That comes to ₹${total}, over your budget. There is ${offer}.`;
  return chosen;
}

export type Stand = { id: string; tier: "vip" | "premium" | "standard"; code: string; label: string };

/** Seats side by side in a stadium: the stand or class asked for, otherwise the best the budget allows. */
export function pickStandSeats(layouts: Record<string, SeatRow[]>, stands: Stand[], wish: SeatWish): { standId: string; seats: { id: string; price: number }[] } | null {
  if (wish.ids?.length) {
    const all = stands.flatMap((stand) => (layouts[stand.id] ?? []).flatMap((row) => row.seats.map((seat) => ({ ...seat, standId: stand.id }))));
    const found = wish.ids.map((id) => all.find((seat) => seat.id === id && (seat.status === "available" || seat.status === "selected")));
    return found.every(Boolean) ? { standId: found[0]!.standId, seats: found.map((seat) => ({ id: seat!.id, price: seat!.price })) } : null;
  }
  // With nothing said about class or money, start with the cheapest.
  const order = wish.maxTotal || wish.maxEach ? ["vip", "premium", "standard"] : ["standard", "premium", "vip"];
  const candidates = stands
    .filter((stand) => (!wish.stand || stand.code === wish.stand) && (!wish.tier || stand.tier === wish.tier))
    .sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier));
  for (const stand of candidates) {
    const seats = pickSeats(layouts[stand.id] ?? [], { ...wish, ids: undefined }, "front");
    if (seats) return { standId: stand.id, seats };
  }
  return null;
}

export const slotMinutes = (slot: string) => {
  const [time, period] = slot.split(" ");
  const [hour, minute] = time.split(":").map(Number);
  return ((hour % 12) + (period === "PM" ? 12 : 0)) * 60 + minute;
};

/** Shows that can still be booked on a day, narrowed to the cinema and time asked for. */
export function findShows(cinemas: Cinema[], date: string, today: string, now: Date, cinema?: string, time?: TimeWish): Show[] {
  if (date < today) return [];
  // Booking closes 15 minutes before the show, as on the movie page.
  const earliest = date === today ? now.getHours() * 60 + now.getMinutes() + 15 : -1;
  let shows = cinemas
    .filter((item) => !cinema || item.name.toLowerCase().includes(cinema))
    .flatMap((item) => item.slots.map((slot) => ({ cinemaId: item.id, cinema: item.name, slot, minutes: slotMinutes(slot) })))
    .filter((show) => show.minutes > earliest)
    .sort((a, b) => a.minutes - b.minutes);

  if (time?.after !== undefined) shows = shows.filter((show) => show.minutes > time.after!);
  if (time?.before !== undefined) shows = shows.filter((show) => show.minutes < time.before!);
  if (time?.at !== undefined) {
    const exact = shows.filter((show) => show.minutes === time.at);
    // Nothing at that minute: offer what is within an hour of it.
    shows = exact.length ? exact : shows.filter((show) => Math.abs(show.minutes - time.at!) <= 60);
  }
  return shows;
}

/** Seats side by side in the wanted part of the hall, or the exact seats named. Null when none fit. */
export function pickSeats(rows: SeatRow[], wish: SeatWish, preferred: "front" | "middle" | "back" = "middle"): { id: string; price: number }[] | null {
  const free = (status: string) => status === "available" || status === "selected";

  if (wish.ids?.length) {
    const all = rows.flatMap((row) => row.seats);
    const found = wish.ids.map((id) => all.find((seat) => seat.id.toUpperCase() === id && free(seat.status)));
    return found.every(Boolean) ? found.map((seat) => ({ id: seat!.id, price: seat!.price })) : null;
  }

  const count = wish.count ?? 1;
  const zone = wish.zone ?? preferred;
  const target = (rows.length - 1) * (zone === "front" ? 0.15 : zone === "back" ? 0.9 : 0.55);
  let best: { score: number; seats: { id: string; price: number }[] } | null = null;

  rows.forEach((row, rowIndex) => {
    const cols = row.seats.map((seat, index) => seat.col ?? index);
    const centre = (Math.min(...cols) + Math.max(...cols)) / 2;
    for (let start = 0; start + count <= row.seats.length; start += 1) {
      const block = row.seats.slice(start, start + count);
      const together = block.every((seat, i) => free(seat.status) && cols[start + i] === cols[start] + i);
      if (!together) continue;
      // A walkway inside the block would split the group.
      if (row.aisles?.some((aisle) => aisle >= cols[start] && aisle < cols[start + count - 1])) continue;
      if (wish.maxEach && block.some((seat) => seat.price > wish.maxEach!)) continue;
      if (wish.maxTotal && block.reduce((sum, seat) => sum + seat.price, 0) > wish.maxTotal) continue;
      const score = Math.abs(rowIndex - target) * 10 + Math.abs(cols[start] + (count - 1) / 2 - centre);
      if (!best || score < best.score) best = { score, seats: block.map((seat) => ({ id: seat.id, price: seat.price })) };
    }
  });

  return (best as { seats: { id: string; price: number }[] } | null)?.seats ?? null;
}
