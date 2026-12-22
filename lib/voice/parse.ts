// Turns a spoken or typed sentence into a booking command. No network and no browser APIs.

export type TimeWish = { at?: number; after?: number; before?: number };
export type SeatWish = {
  count?: number;
  zone?: "front" | "middle" | "back";
  /** Most to pay for all the seats together, or for each one. */
  maxTotal?: number;
  maxEach?: number;
  ids?: string[];
  /** Stadium only. */
  tier?: "vip" | "premium" | "standard";
  stand?: string;
};
export type NavTarget = "home" | "tickets" | "movies" | "wallet" | "favorites" | "profile" | "back";

export type Command = {
  question: boolean;
  /** The sentence asks to select, open or book something. */
  verb: boolean;
  thisMovie: boolean;
  /** The kind of thing named, when the sentence says so. */
  kind?: "movie" | "event" | "sport" | "gaming";
  nav?: NavTarget;
  date?: string;
  cinema?: "pvr" | "inox" | "cinepolis";
  time?: TimeWish;
  seats?: SeatWish;
  clearSeats: boolean;
  proceed: boolean;
  text: string;
};

const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2 };
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const addDays = (now: Date, days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);

function parseDate(text: string, now: Date) {
  if (/\bday after tomorrow\b/.test(text)) return isoDay(addDays(now, 2));
  if (/\btomorrow\b/.test(text)) return isoDay(addDays(now, 1));
  if (/\b(today|tonight)\b/.test(text)) return isoDay(now);
  const weekday = WEEKDAYS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(text));
  if (weekday >= 0) return isoDay(addDays(now, (weekday - now.getDay() + 7) % 7));
  const ordinal = /\b([0-2]?\d|3[01])(st|nd|rd|th)\b/.exec(text);
  if (ordinal) {
    // Only the coming week can be booked.
    for (let i = 0; i < 7; i += 1) {
      const day = addDays(now, i);
      if (day.getDate() === Number(ordinal[1])) return isoDay(day);
    }
  }
  return undefined;
}

/** Minutes from midnight. Without am or pm, a small hour means the evening. */
const toMinutes = (hour: number, minute: number, meridiem: string | undefined, morning: boolean) => {
  let h = hour % 12;
  if (meridiem ? meridiem.startsWith("p") : !morning) h += 12;
  return h * 60 + minute;
};

function parseTime(text: string): TimeWish | undefined {
  const morning = /\bmorning\b/.test(text);
  const clock = String.raw`(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?|o'?clock)?`;
  const read = (match: RegExpExecArray) => {
    const meridiem = match[3]?.startsWith("o") ? undefined : match[3];
    return toMinutes(Number(match[1]), Number(match[2] ?? 0), meridiem, morning);
  };
  const after = new RegExp(String.raw`\bafter\s+${clock}`).exec(text);
  if (after) return { after: read(after) };
  const before = new RegExp(String.raw`\bbefore\s+${clock}`).exec(text);
  if (before) return { before: read(before) };
  const at =
    new RegExp(String.raw`\b(?:at|around)\s+${clock}(?!\s*(?:rupees|rs|seats?|tickets?))`).exec(text) ??
    /\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?\b|p\.?m\.?\b|o'?clock)/.exec(text) ??
    /\b(\d{1,2})[:.](\d{2})()\b/.exec(text);
  if (at && Number(at[1]) <= 23) return { at: read(at) };
  if (morning) return { before: 12 * 60 };
  if (/\bafternoon\b/.test(text)) return { after: 12 * 60 - 1, before: 17 * 60 };
  if (/\bevening\b/.test(text)) return { after: 17 * 60 - 1, before: 21 * 60 };
  if (/\b(tonight|night)\b/.test(text)) return { after: 18 * 60 - 1 };
  return undefined;
}

function parseSeats(text: string): SeatWish | undefined {
  const wish: SeatWish = {};
  // Cinema seats are row and number (C5); stadium seats add the stand first (CA5).
  const ids = [...text.matchAll(/\b([a-j]|[a-h][a-d])(\d{1,2})\b/g)].map((m) => `${m[1].toUpperCase()}${Number(m[2])}`);
  if (ids.length) wish.ids = [...new Set(ids)];
  const tier = /\b(vip|premium|standard)\b/.exec(text);
  if (tier) wish.tier = tier[1] as SeatWish["tier"];
  const stand = /\bstand ([a-h])\b/.exec(text);
  if (stand) wish.stand = stand[1].toUpperCase();

  const count = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|couple)\s+(?:of\s+)?(?:more\s+)?(?:[a-z]+\s+){0,2}(?:seats?|tickets?|passes|pass|people|persons?)\b/.exec(text) ??
    /\bfor\s+(\d{1,2}|two|three|four|five|six)\b(?!\s*(?:pm|am|o'?clock|:))/.exec(text);
  if (count) wish.count = NUMBERS[count[1]] ?? Number(count[1]);
  else if (/\b(a|one) (seat|ticket|pass)\b/.test(text)) wish.count = 1;

  if (/\b(seats?|tickets?|row|rows|side)\b|\bin the (front|middle|back|centre|center)\b/.test(text)) {
    if (/\bfront\b/.test(text)) wish.zone = "front";
    else if (/\b(back|rear|last row)\b/.test(text)) wish.zone = "back";
    else if (/\b(middle|centre|center)\b/.test(text)) wish.zone = "middle";
  }

  const budget = /\b(?:under|below|within|less than|max(?:imum)?(?: of)?|up to)\s*(?:rs\.?|rupees|inr|₹)?\s*(\d{2,5})\b/.exec(text);
  if (budget) {
    const each = /\b(each|per seat|per ticket|a seat|a ticket)\b/.test(text);
    wish[each ? "maxEach" : "maxTotal"] = Number(budget[1]);
  }
  return Object.keys(wish).length ? wish : undefined;
}

function parseNav(text: string): NavTarget | undefined {
  if (/^(go )?back$|\bgo back\b|\bprevious page\b/.test(text)) return "back";
  if (!/\b(go to|open|take me to|show me the)\b/.test(text)) return undefined;
  if (/\b(home|landing)( page)?\b/.test(text)) return "home";
  if (/\bmy (tickets|bookings)\b/.test(text)) return "tickets";
  if (/\b(wallet)\b/.test(text)) return "wallet";
  if (/\bfavou?rites?\b|\bwish ?list\b/.test(text)) return "favorites";
  if (/\bprofile\b/.test(text)) return "profile";
  if (/\bmovies( page)?$/.test(text)) return "movies";
  return undefined;
}

/** Puts right the usual mishearings of booking words. */
export const tidySpeech = (said: string) =>
  said
    .toLowerCase()
    .replace(/\bp\.? ?v\.? ?r\b\.?/g, "pvr")
    .replace(/\b(i knox|eye ?nox|i nox|inbox)\b/g, "inox")
    .replace(/(?<!\b(go|back|me|up) )\b(to|too|tu) (seats|tickets)\b/g, "two $3");

export function parseCommand(input: string, now = new Date()): Command {
  const text = tidySpeech(input).replace(/[!,]/g, " ").replace(/\?/g, " ?").replace(/\s+/g, " ").trim().replace(/\.$/, "");
  const polite = text.replace(/^(hey |hi |ok |okay )?(epic( ai)? )?(please )?(can|could|will) you (please )?/, "");
  const kind = /\b(movie|film)\b/.test(text) ? "movie" : /\b(event|concert|comedy show)\b/.test(text) ? "event" : /\b(match|ipl|cricket)\b/.test(text) ? "sport" : /\b(gaming|game|tournament)\b/.test(text) ? "gaming" : undefined;
  const question = /^(what|which|when|why|how|who|where|is|are|does|do|did|can|could|tell me|show my|any)\b/.test(polite) || (text.endsWith("?") && polite === text);
  const verb = /\b(select|open|book|choose|pick|reserve|get me|i want|i'd like|take me|show me|go to|watch)\b/.test(polite);

  return {
    question,
    verb,
    kind,
    thisMovie: /\b(this|that|current) (movie|film|one|event|match|game|show|tournament)\b|\b(select|book|open|choose|watch) (this|it)\b/.test(text),
    nav: parseNav(polite),
    date: parseDate(text, now),
    cinema: /\bpvr\b/.test(text) ? "pvr" : /\b(inox|i nox)\b/.test(text) ? "inox" : /\b(cin[ei] ?polis)\b/.test(text) ? "cinepolis" : undefined,
    time: parseTime(text),
    seats: parseSeats(text),
    clearSeats: /\b(clear|remove|unselect|deselect|release)\b.*\b(seats?|selection)\b/.test(text),
    proceed: /\b(proceed|continue|checkout|check out|go to payment|make (the )?payment|pay( now)?|confirm (the )?(booking|seats)|book it|book now)\b/.test(polite),
    text: polite,
  };
}
