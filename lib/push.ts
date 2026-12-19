import { apiFetch } from "@/lib/api";

export type PushState = "unsupported" | "denied" | "on" | "off";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext;

const toKey = (base64: string) => {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function currentSubscription() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function getPushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const sub = await currentSubscription();
    if (!sub) return "off";
    const status = await apiFetch<{ enabled: boolean }>(`/push/status?endpoint=${encodeURIComponent(sub.endpoint)}`, { notifyOnError: false });
    return status.enabled ? "on" : "off";
  } catch {
    return "off";
  }
}

/** Asks permission (only called from a tap), subscribes this device and tells the server. */
export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";

  const { publicKey } = await apiFetch<{ publicKey: string }>("/push/public-key", { notifyOnError: false, publicRequest: true });
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) }));
  await apiFetch("/push/subscribe", { method: "POST", body: JSON.stringify({ subscription: sub.toJSON() }), notifyOnError: false });
  return "on";
}

export async function disablePush(): Promise<PushState> {
  try {
    const sub = await currentSubscription();
    if (sub) {
      await apiFetch("/push/subscribe", { method: "DELETE", body: JSON.stringify({ endpoint: sub.endpoint }), notifyOnError: false }).catch(() => undefined);
      await sub.unsubscribe();
    }
  } catch {
    /* already gone */
  }
  return "off";
}

export const sendTestPush = () => apiFetch<{ sent: number }>("/push/test", { method: "POST", notifyOnError: false });
