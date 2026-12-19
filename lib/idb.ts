/** A tiny IndexedDB helper shared by offline tickets and offline scanning (no extra package needed). */
export const DB_NAME = "epicshow-offline";
export const STORES = { tickets: "tickets", queue: "scanQueue", pack: "scanPack" } as const;
type StoreName = (typeof STORES)[keyof typeof STORES];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB is not available"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.tickets)) db.createObjectStore(STORES.tickets, { keyPath: "bookingId" });
      if (!db.objectStoreNames.contains(STORES.queue)) db.createObjectStore(STORES.queue, { keyPath: "id" });
      if (!db.objectStoreNames.contains(STORES.pack)) db.createObjectStore(STORES.pack, { keyPath: "key" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const request = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve((request ? request.result : undefined) as T);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

export const idbAll = <T,>(store: StoreName) => run<T[]>(store, "readonly", (s) => s.getAll());
export const idbGet = <T,>(store: StoreName, key: IDBValidKey) => run<T | undefined>(store, "readonly", (s) => s.get(key));
export const idbPut = (store: StoreName, value: unknown) => run<void>(store, "readwrite", (s) => s.put(value));
export const idbDelete = (store: StoreName, key: IDBValidKey) => run<void>(store, "readwrite", (s) => s.delete(key));
export const idbClear = (store: StoreName) => run<void>(store, "readwrite", (s) => s.clear());
export const idbCount = (store: StoreName) => run<number>(store, "readonly", (s) => s.count());
export const idbReplaceAll = (store: StoreName, values: unknown[]) =>
  openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        const s = tx.objectStore(store);
        s.clear();
        values.forEach((v) => s.put(v));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
