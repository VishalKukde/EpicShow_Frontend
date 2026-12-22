// Carries out a booking command with the same steps a person would take. It never pays.
import { cinemas } from "@/app/movies/[id]/components/Cinemas";
import { hasMatchStarted, toSportBookingItem, type SportMatch } from "@/app/sports/data";
import { apiFetch } from "@/lib/api";
import { useBookingStore } from "@/store/bookingStore";
import { useSportBookingStore } from "@/store/sportBookingStore";
import { useVoiceBookingStore, pageControls, type Draft } from "@/store/voiceBookingStore";
import type { Event } from "@/types/Event";
import type { Gaming } from "@/types/Gaming";
import type { Movie } from "@/types/Movie";
import { isoDay, parseCommand, type Command, type NavTarget } from "./parse";
import { findShows, matchMovies, type Show } from "./plan";

type Context = {
  pathname: string;
  loggedIn: boolean;
  push: (href: string) => void;
  back: () => void;
  /** A page action is about to move on by itself; keep the field open. */
  stay: () => void;
};

const PAGES: Record<Exclude<NavTarget, "back">, [string, string]> = {
  home: ["/", "Going home."],
  tickets: ["/profile/bookings/movies", "Here are your tickets."],
  movies: ["/movies", "Here are the movies."],
  wallet: ["/profile/wallet", "Opening your wallet."],
  favorites: ["/profile/favorite", "Here are your favourites."],
  profile: ["/profile/menu", "Opening your profile."],
};

type Item = { id: string; name: string; teams?: string[] } & (
  | { kind: "movie"; data: Movie }
  | { kind: "event"; data: Event }
  | { kind: "sport"; data: SportMatch }
  | { kind: "gaming"; data: Gaming }
);

// Loaded once, and again after a few minutes so new listings are found.
let cache: { at: number; items: Item[] } | null = null;

async function loadCatalogue() {
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.items;
  const get = <T>(path: string) =>
    apiFetch<T[]>(path, { publicRequest: true, notifyOnError: false }).then((data) => (Array.isArray(data) ? data : [])).catch(() => [] as T[]);
  const [movies, events, sports, gaming] = await Promise.all([get<Movie>("/movies"), get<Event>("/events"), get<SportMatch>("/sports"), get<Gaming>("/gaming")]);
  const items: Item[] = [
    ...movies.map((data): Item => ({ kind: "movie", id: data._id, name: data.name, data })),
    ...events.map((data): Item => ({ kind: "event", id: data._id, name: data.title, data })),
    ...sports
      .filter((data) => !hasMatchStarted(data.date, data.time))
      .map((data): Item => ({ kind: "sport", id: data._id, name: `${data.teamA} vs ${data.teamB}`, teams: [data.teamA, data.teamB], data })),
    ...gaming
      .filter((data) => new Date(data.startDateTime).getTime() > Date.now())
      .map((data): Item => ({ kind: "gaming", id: data._id, name: data.title, data })),
  ];
  cache = { at: Date.now(), items };
  return items;
}

const dayLabel = (date: string) =>
  date === isoDay(new Date())
    ? "today"
    : new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });

const listShows = (shows: Show[]) => shows.slice(0, 6).map((show) => `${show.cinema} ${show.slot}`).join(", ");

/** A movie still needs a day, cinema and time before there are seats to pick. */
function bookMovie(movie: Movie, command: Command, draft: Draft, context: Context) {
  const store = useVoiceBookingStore.getState();
  const page = `/movies/${movie._id}`;
  const open = () => {
    if (context.pathname !== page) context.push(page);
  };
  if (movie.releaseDate && new Date(movie.releaseDate).getTime() > Date.now()) {
    open();
    return `${movie.name} isn't open for booking yet.`;
  }

  const next: Draft = {
    ...draft,
    date: command.date ?? draft.date,
    cinema: command.cinema ?? draft.cinema,
    time: command.time ?? draft.time,
    seats: command.seats ? { ...draft.seats, ...command.seats } : draft.seats,
  };
  const today = isoDay(new Date());
  const date = next.date ?? today;
  const shows = findShows(cinemas, date, today, new Date(), next.cinema, next.time);
  const specific = Boolean(next.cinema || next.time);
  const chosen = specific && shows.length && (shows.length === 1 || (next.cinema && next.time)) ? shows[0] : null;

  if (!chosen) {
    store.setDraft(next);
    open();
    if (specific && !shows.length) {
      store.setDraft({ ...next, time: undefined });
      const all = findShows(cinemas, date, today, new Date(), next.cinema);
      return all.length ? `No show matches that ${dayLabel(date)}. There is ${listShows(all)}.` : `No shows left ${dayLabel(date)}. Try tomorrow.`;
    }
    if (next.cinema) return `${movie.name} at ${shows[0].cinema}, ${dayLabel(date)}: ${shows.map((show) => show.slot).join(", ")}. Which time?`;
    if (next.time) return `${movie.name}, ${dayLabel(date)}: ${listShows(shows)}. Which cinema?`;
    return `${movie.name} is open. Which day, cinema and time? For example “tonight at PVR at 9”.`;
  }

  store.setDraft({ ...next, date, cinemaId: chosen.cinemaId, cinemaName: chosen.cinema, slot: chosen.slot });
  if (!context.loggedIn) {
    open();
    return "Please log in first, then say that again to choose seats.";
  }
  useBookingStore.getState().setItem("movie", movie);
  useBookingStore.getState().setShow(chosen.cinemaId, chosen.cinema, date, chosen.slot);
  context.push(`${page}/seat-layout`);
  const summary = `${movie.name}, ${chosen.cinema}, ${dayLabel(date)} at ${chosen.slot}.`;
  return next.seats ? `${summary} Finding your seats...` : `${summary} How many seats, and where? For example “two in the middle”.`;
}

/** Events, matches and games already have their date and place, so go to the choosing step. */
function bookListing(item: Exclude<Item, { kind: "movie" }>, command: Command, draft: Draft, context: Context) {
  const store = useVoiceBookingStore.getState();
  const go = (path: string) => {
    if (context.pathname !== path) context.push(path);
  };

  if (item.kind === "event") {
    const event = item.data;
    if (!event.bookable) {
      go(`/events/${item.id}`);
      return `${item.name} can't be booked right now.`;
    }
    const asked = Boolean(command.seats) || (event.ticketTypes ?? []).some((tier) => command.text.includes(tier.name.toLowerCase()));
    store.setDraft({ ...draft, tickets: asked ? command.text : undefined });
    go(`/events/${item.id}/tickets`);
    const offer = (event.ticketTypes ?? []).filter((tier) => tier.availableSeats > 0).map((tier) => `${tier.name} ₹${tier.price}`).join(" or ");
    return asked ? `${item.name}. Adding your tickets...` : `${item.name}. Which tickets and how many? There is ${offer}.`;
  }

  if (item.kind === "sport") {
    const match = item.data;
    store.setDraft({ ...draft, seats: command.seats ? { ...draft.seats, ...command.seats } : draft.seats });
    if (!context.loggedIn) {
      go(`/sports/${item.id}`);
      return "Please log in first, then say that again to choose seats.";
    }
    useSportBookingStore.getState().setItem("sport", toSportBookingItem(match));
    useSportBookingStore.getState().setShow(match.venueId, match.venue, match.date, match.time);
    go(`/sports/${item.id}/seat-layout`);
    const summary = `${item.name}, ${match.venue}, ${dayLabel(match.date)} at ${match.time}.`;
    return command.seats ? `${summary} Finding your seats...` : `${summary} How many seats? You can say VIP, premium or standard.`;
  }

  store.setDraft(draft);
  go(`/gaming/${item.id}`);
  const many = (command.seats?.count ?? 1) > 1 ? " It is one pass per booking." : "";
  return `${item.name}, ₹${item.data.price} a pass.${many} Say “continue” to book it.`;
}

/** Returns the reply to show, or null when the sentence is not a command (it then goes to the chat). */
export async function runCommand(input: string, context: Context): Promise<string | null> {
  const command = parseCommand(input);
  const store = useVoiceBookingStore.getState();
  const { pathname } = context;
  const pageItem = /^\/(?:movies|events|sports|gaming)\/([a-f0-9]{24})/i.exec(pathname)?.[1];
  const draft = store.activeDraft();

  if (command.question || /\b(cancel|refund)\b/.test(command.text)) return null;

  if (command.nav) {
    if (command.nav === "back") {
      context.back();
      return "Going back.";
    }
    const [href, reply] = PAGES[command.nav];
    context.push(href);
    return reply;
  }

  // Act on what is on screen.
  if (pageControls.seats) {
    if (command.clearSeats) return pageControls.seats.clear();
    if (command.seats) return pageControls.seats.choose(command.seats);
    if (command.proceed) {
      context.stay();
      return pageControls.seats.proceed();
    }
  }
  if (pageControls.tickets) {
    if (command.clearSeats || /\b(clear|remove)\b.*\btickets?\b/.test(command.text)) return pageControls.tickets.clear();
    if (command.proceed) {
      context.stay();
      return pageControls.tickets.proceed();
    }
  }
  if (command.proceed) {
    if (pageControls.review) return pageControls.review.proceed();
    if (pageControls.pass) {
      context.stay();
      return pageControls.pass.book();
    }
  }

  const items = await loadCatalogue();
  const pool = command.kind ? items.filter((item) => item.kind === command.kind) : items;
  const startsBooking = command.verb || command.thisMovie || Boolean(draft) || Boolean(pageItem);
  let matches = startsBooking ? matchMovies(command.text, pool) : [];

  if (command.thisMovie) {
    const shown = pageItem ?? document.querySelector<HTMLElement>("[data-voice-movie]")?.dataset.voiceMovie;
    matches = items.filter((item) => item.id === shown);
    if (!matches.length) return "I can't tell which one you mean. Say its name.";
  }

  // Ticket types on screen ("two front row"), unless another listing was named.
  const aboutTickets = Boolean(command.seats) || Boolean(pageControls.tickets?.mentions(command.text));
  if (pageControls.tickets && aboutTickets && (!matches.length || matches.some((item) => item.id === pageItem))) {
    return pageControls.tickets.choose(command.text);
  }

  // The same name listed twice is not a real choice; different names are.
  if (new Set(matches.map((item) => item.name.toLowerCase())).size > 1) {
    return `Which one: ${matches.slice(0, 4).map((item) => item.name).join(" or ")}?`;
  }

  const wantsShow = Boolean(command.date || command.cinema || command.time || command.seats);
  const id = matches[0]?.id ?? pageItem ?? draft?.itemId;
  const item = items.find((entry) => entry.id === id);

  if (!matches.length && !(wantsShow && (item || command.verb))) return command.proceed && draft ? "Choose your seats or tickets first, then say “continue”." : null;
  if (!item) return "What would you like to book? Say its name, for example “book Dune”.";

  // Keep what was already said about this one.
  const kept: Draft = draft?.itemId === item.id ? draft : { itemId: item.id, at: 0 };
  return item.kind === "movie" ? bookMovie(item.data, command, kept, context) : bookListing(item, command, kept, context);
}

/** True when the person wants to leave voice booking. */
export const wantsToClose = (said: string) =>
  /^(please )?(close|exit|stop|quit|cancel|never ?mind)( (it|this|now|the|voice|booking|please))*$/.test(said.toLowerCase().replace(/[^a-z ]/g, "").trim());

/** Said during voice booking when a sentence is not about booking: turn it down and point to the next step. */
export function keepBooking(said: string, pathname: string) {
  const command = parseCommand(said);
  const draft = useVoiceBookingStore.getState().activeDraft();
  const next = pageControls.seats
    ? "say how many seats and where, or “continue”."
    : pageControls.tickets
      ? "say your tickets, like “two regular”, or “continue”."
      : pageControls.review || pageControls.pass
        ? "say “continue” when you are ready."
        : draft && /^\/movies\//.test(pathname)
          ? "tell me the day, cinema and time."
          : "say what to book, for example “book Dune”.";
  // "Book a ticket" without a name is still booking, so just ask which one.
  if (!command.question && (command.verb || command.kind)) return `Sure, ${next}`;
  return `Sorry, booking only. To carry on, ${next}`;
}

/** Of the ways a sentence could have been heard, the one that makes most sense as a booking step. */
export async function bestHeard(alternatives: string[]) {
  if (alternatives.length < 2) return alternatives[0] ?? "";
  const items = await loadCatalogue();
  const worth = (said: string) => {
    const command = parseCommand(said);
    return (
      (wantsToClose(said) ? 6 : 0) +
      (matchMovies(command.text, items).length ? 3 : 0) +
      (command.seats ? 2 : 0) +
      (command.proceed ? 2 : 0) +
      (pageControls.tickets?.mentions(command.text) ? 2 : 0) +
      [command.date, command.cinema, command.time].filter(Boolean).length +
      (command.verb ? 1 : 0)
    );
  };
  // A later guess has to be clearly better than the first one.
  return alternatives.reduce((best, said) => (worth(said) > worth(best) ? said : best), alternatives[0]);
}
