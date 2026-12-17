import type { Event, EventTicketLine } from "@/types/Event";

export const EVENT_CATEGORY_LABELS: Record<string, string> = {
  concert: "Concert",
  comedy: "Comedy",
  festival: "Festival",
  workshop: "Workshop",
  conference: "Conference",
  gaming: "Gaming",
  other: "Other",
};

export const EVENT_FALLBACK_IMAGE = "/assets/category/Event.png";

export const eventImage = (event?: Partial<Event> | null) =>
  event?.bannerImage?.trim() || event?.imageUrl?.trim() || EVENT_FALLBACK_IMAGE;

// Admins may paste a link from any host, which next/image cannot optimise.
export const isRemoteImage = (src: string) => /^https?:/i.test(src);

const format = (value: string, options: Intl.DateTimeFormatOptions) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options }).format(date);
};

export const formatEventDate = (value: string) =>
  format(value, { weekday: "short", day: "2-digit", month: "short", year: "numeric" });

export const formatEventTime = (value: string) =>
  format(value, { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();

export const isPastEvent = (event: Pick<Event, "startDateTime">) =>
  new Date(event.startDateTime).getTime() <= Date.now();

export const describeTickets = (lines: Pick<EventTicketLine, "name" | "quantity">[] = []) =>
  lines.map((line) => `${line.quantity} × ${line.name}`).join(", ");
