import { STORES, idbAll, idbClear, idbDelete, idbGet, idbPut } from "@/lib/idb";

/** One paid ticket as the phone knows it offline: a fingerprint, never the ticket itself. */
export type PackTicket = { h: string; l: string; n: string; c: string; t: number; ci: boolean };
export type Pack = { key: "pack"; owner: string; generatedAt: string; listings: { id: string; title: string }[]; tickets: PackTicket[] };
/** A scan taken without a signal, waiting to be sent. */
export type QueuedScan = { id: string; token: string; at: string; fp: string; name: string; verified: boolean };

/** The QR holds a verify URL; the signed token is its last segment. */
export const tokenOf = (raw: string) => raw.trim().split("/").pop()!.split("?")[0];

/** Same fingerprint the server puts in the offline pack: first 16 hex characters of SHA-256. */
export async function fingerprint(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

export const loadPack = async (owner: string) => {
  const pack = await idbGet<Pack>(STORES.pack, "pack").catch(() => undefined);
  return pack && pack.owner === owner ? pack : null;
};
export const savePack = (pack: Pack) => idbPut(STORES.pack, pack);
export const clearPack = () => idbClear(STORES.pack).catch(() => undefined);

export const listQueue = async () => (await idbAll<QueuedScan>(STORES.queue).catch(() => [])).sort((a, b) => a.at.localeCompare(b.at));
export const queueScan = (scan: QueuedScan) => idbPut(STORES.queue, scan);
export const dropQueued = (id: string) => idbDelete(STORES.queue, id).catch(() => undefined);
