import { apiFetch } from "@/lib/api";
import { STORES, idbClear, idbCount, idbReplaceAll } from "@/lib/idb";

export const OFFLINE_TICKETS_KEY = "epicshow:offline-tickets";

export type SavedTicket = {
  bookingId: string;
  category: string;
  title: string;
  venue: string;
  date: string;
  time: string;
  seats: string;
  startsAt: string | null;
  qr: string;
};

/** On unless the customer turned it off in Preferences. */
export const offlineTicketsEnabled = () => {
  try {
    return localStorage.getItem(OFFLINE_TICKETS_KEY) !== "off";
  } catch {
    return true;
  }
};

export const setOfflineTicketsEnabled = (on: boolean) => {
  try {
    localStorage.setItem(OFFLINE_TICKETS_KEY, on ? "on" : "off");
  } catch {
    /* private mode: nothing to store */
  }
};

/** Keeps a copy of the signed-in customer's upcoming tickets on this phone. Returns how many were saved. */
export async function syncOfflineTickets(): Promise<number> {
  const data = await apiFetch<{ tickets: SavedTicket[] }>("/tickets/upcoming", { notifyOnError: false });
  const tickets = data.tickets || [];
  await idbReplaceAll(STORES.tickets, tickets);
  return tickets.length;
}

export const clearOfflineTickets = () => idbClear(STORES.tickets).catch(() => undefined);
export const countOfflineTickets = () => idbCount(STORES.tickets).catch(() => 0);
