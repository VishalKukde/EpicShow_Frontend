/**
 * Notices when a request is hanging because the server is asleep (the free hosting plan sleeps after a quiet
 * spell), so the page can say so instead of looking broken.
 */
const SLOW_MS = 4000;
const ASLEEP_AFTER_MS = 10 * 60 * 1000;

let waiting = false;
let lastReply = 0;
let pending = 0;
const listeners = new Set<() => void>();

const set = (value: boolean) => {
  if (waiting === value) return;
  waiting = value;
  listeners.forEach((l) => l());
};

export const subscribeServerWaiting = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const isServerWaiting = () => waiting;

/** Call when a request starts; call the returned function when it ends. */
export function trackRequest(path: string) {
  // The assistant is slow because it is thinking, not because the server is asleep.
  if (typeof window === "undefined" || /\/(user-)?ai\b|ask-ai|\/chat/i.test(path)) return () => {};
  pending += 1;
  const timer = window.setTimeout(() => {
    if (!lastReply || Date.now() - lastReply > ASLEEP_AFTER_MS) set(true);
  }, SLOW_MS);
  return (answered: boolean) => {
    window.clearTimeout(timer);
    pending -= 1;
    if (answered) lastReply = Date.now();
    if (answered || pending <= 0) set(false);
  };
}
