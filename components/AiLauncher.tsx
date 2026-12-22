"use client";

import { FormEvent, ReactNode, RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Loader2, MessageSquare, Mic, MoreVertical, Plus, SlidersHorizontal, Sparkles, Ticket, Volume2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isSpeaking, speakReply, stopSpeaking, useVoiceInput } from "@/hooks/useVoiceInput";
import { bestHeard, keepBooking, runCommand, wantsToClose } from "@/lib/voice/run";
import { useVoiceBookingStore } from "@/store/voiceBookingStore";
import AiSparkles from "@/components/AiSparkles";
import { useAskEpicAiStore } from "@/store/askEpicAiStore";
import { useThemeStore } from "@/store/themeStore";

const SPEAK_KEY = "epicshow:ask-ai:speak";
const SUGGESTIONS = [
  "Which movies are coming soon?",
  "Show my upcoming tickets",
  "What events are on this week?",
  "What is my wallet balance?",
  "Book a ticket",
  "Cancel a booking",
];

// Typed out one after another in the empty field; short enough to fit a phone.
const PLACEHOLDERS = ["Ask Epic AI", "Tap the mic to book", "What's on today?", "Where are my tickets?", "Cancel a booking", "Check wallet balance"];

// Pages where a floating launcher would be in the way, or that have their own assistant.
// The launcher stays at the bottom, and only moves up while a page shows a bar there (marked data-bottom-bar).
const ABOVE_BAR = "[body:has([data-bottom-bar])_&]:bottom-24";
// Where the phone's bottom bar (and its Ask AI button) is not shown.
const noBottomBar = (pathname: string) => /^\/(movies|sports)\/[^/]+\/seat-layout|^\/(movies|events|sports|gaming)\/[^/]+\/review|^\/events\/[^/]+\/tickets/i.test(pathname);

const isHidden = (pathname: string) =>
  ["/login", "/register", "/forgot-password", "/reset-password", "/profile/chat"].includes(pathname) ||
  /^\/(admin|organizer|scan|ticket|split)(\/|$)/.test(pathname) ||
  (/\/(seat-layout|payment|review)(\/|$)/.test(pathname) && !noBottomBar(pathname));

// True at the very end of a long page, so the pill does not sit on the footer links.
const subscribeScroll = (notify: () => void) => {
  window.addEventListener("scroll", notify, { passive: true });
  window.addEventListener("resize", notify);
  return () => {
    window.removeEventListener("scroll", notify);
    window.removeEventListener("resize", notify);
  };
};
const atPageEnd = () => {
  const { scrollHeight } = document.documentElement;
  return scrollHeight > window.innerHeight + 200 && window.scrollY + window.innerHeight > scrollHeight - 90;
};

export default function AiLauncher() {
  const pathname = usePathname();
  const dark = useThemeStore((s) => s.mode) === "dark";
  const barOpen = useAskEpicAiStore((state) => state.barOpen);
  const chatOpen = useAskEpicAiStore((state) => state.isOpen);
  const openBar = useAskEpicAiStore((state) => state.openBar);
  const closeBar = useAskEpicAiStore((state) => state.closeBar);
  const voiceMode = useAskEpicAiStore((state) => state.voiceMode);
  const nearEnd = useSyncExternalStore(subscribeScroll, atPageEnd, () => false);
  const hidden = isHidden(pathname);
  // Opened by pointing at the pill: the field shows but does not grab the keyboard.
  const [byHover, setByHover] = useState(false);

  const openFrom = (hover: boolean) => {
    setByHover(hover);
    openBar();
  };

  // Moving to another page puts the bar away, unless the assistant did the moving or voice booking is on.
  const keepOpen = useRef(false);
  useEffect(() => {
    if (keepOpen.current) {
      keepOpen.current = false;
      return;
    }
    if (!useAskEpicAiStore.getState().voiceMode) closeBar();
  }, [pathname, closeBar]);

  // Payment, login and the staff pages end it.
  useEffect(() => {
    if (hidden && voiceMode) closeBar();
  }, [hidden, voiceMode, closeBar]);

  if (hidden) return null;

  return (
    <>
      {/* Desktop launcher, bottom centre. Phones use the button in the bottom bar. */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-2 z-[60] justify-center lg:flex ${ABOVE_BAR} ${
          noBottomBar(pathname) ? "flex" : "hidden"
        }`}
      >
        <AnimatePresence>
          {pathname === "/" && !barOpen && !chatOpen && !nearEnd && (
            <motion.button
              type="button"
              data-ai-toggle
              onClick={() => openFrom(false)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") openFrom(true);
              }}
              aria-label="Ask AI"
              initial={{ opacity: 0, y: 10, scaleX: 1.8 }}
              animate={{ opacity: 1, y: 0, scaleX: 1 }}
              exit={{ opacity: 0, scaleX: 3, transition: { duration: 0.18 } }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="pointer-events-auto flex h-[22px] w-[60px] cursor-pointer items-center justify-center rounded-full shadow-[0_8px_22px_-12px_rgba(15,23,42,.5)] backdrop-blur-xl"
              style={{
                background: dark ? "rgba(38,40,56,.45)" : "rgba(233,238,249,.55)",
                color: dark ? "#e0e7ff" : "#0b1f44",
                border: `1px solid ${dark ? "rgba(255,255,255,.12)" : "rgba(99,102,241,.18)"}`,
              }}
            >
              <AiSparkles className="h-3.5 w-3.5" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>{barOpen && !chatOpen && <AiBar dark={dark} byHover={byHover} low={noBottomBar(pathname)} keepOpen={keepOpen} />}</AnimatePresence>
    </>
  );
}

function AiBar({ dark, byHover, low, keepOpen }: { dark: boolean; byHover: boolean; low: boolean; keepOpen: RefObject<boolean> }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const reply = useVoiceBookingStore((state) => state.reply);
  const setReply = useVoiceBookingStore((state) => state.setReply);
  const [working, setWorking] = useState(false);
  const closeBar = useAskEpicAiStore((state) => state.closeBar);
  const openWith = useAskEpicAiStore((state) => state.openWith);
  const openChat = useAskEpicAiStore((state) => state.open);
  const voiceMode = useAskEpicAiStore((state) => state.voiceMode);
  const startVoice = useAskEpicAiStore((state) => state.startVoice);
  const endVoice = useAskEpicAiStore((state) => state.endVoice);
  // Words as they are being spoken.
  const [heard, setHeard] = useState("");
  // The mic reopens by itself after each reply, until it is tapped off or nothing is heard.
  const [paused, setPaused] = useState(false);
  const silentRounds = useRef(0);
  // Shown so it is clear what was picked up, and when the mic is waiting for a reply to finish.
  const [lastSaid, setLastSaid] = useState("");
  const [talking, setTalking] = useState(false);
  // A short note on the mic when the field opens.
  const [hint, setHint] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setHint(false), 2000);
    return () => window.clearTimeout(timer);
  }, []);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState<"add" | "tune" | "more" | null>(null);
  const [speak, setSpeak] = useState(() => {
    try { return window.localStorage.getItem(SPEAK_KEY) === "on"; } catch { return false; }
  });
  // How far the phone keyboard covers the page.
  const [keyboard, setKeyboard] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    void import("@/components/ask-epic-ai/AskEpicAiPanel");
  }, []);
  const leaveTimer = useRef<number | undefined>(undefined);

  // A field opened by hover folds away again if the pointer leaves it unused.
  const stay = () => window.clearTimeout(leaveTimer.current);
  const leave = () => {
    stay();
    leaveTimer.current = window.setTimeout(() => {
      const input = inputRef.current;
      if (input && !input.value && document.activeElement !== input && !formRef.current?.querySelector("[data-ai-menu]")) closeBar();
    }, 700);
  };

  useEffect(() => {
    const focus = byHover ? undefined : window.setTimeout(() => inputRef.current?.focus(), 180);
    const onOutside = (event: PointerEvent) => {
      const target = event.target as Element;
      // Voice booking stays while the person taps around the page.
      if (useAskEpicAiStore.getState().voiceMode) return;
      if (!formRef.current?.contains(target) && !target.closest("[data-ai-toggle]")) closeBar();
    };
    document.addEventListener("pointerdown", onOutside);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (useAskEpicAiStore.getState().voiceMode) endVoice();
      else closeBar();
    };
    const viewport = window.visualViewport;
    const measure = () => {
      if (viewport) setKeyboard(Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)));
    };
    window.addEventListener("keydown", onKey);
    viewport?.addEventListener("resize", measure);
    viewport?.addEventListener("scroll", measure);
    return () => {
      window.clearTimeout(focus);
      window.clearTimeout(leaveTimer.current);
      document.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("keydown", onKey);
      viewport?.removeEventListener("resize", measure);
      viewport?.removeEventListener("scroll", measure);
    };
  }, [closeBar, endVoice, byHover]);

  const leaveVoice = () => {
    voice.cancel();
    voice.clearError();
    stopSpeaking();
    setHeard("");
    setLastSaid("");
    setReply("");
    endVoice();
  };

  // What is spoken is carried out as a booking step; other talk is turned down.
  const book = async (value: string) => {
    const said = value.trim();
    if (!said || working) return;
    if (wantsToClose(said)) {
      leaveVoice();
      return;
    }
    setLastSaid(said);
    setWorking(true);
    try {
      const answer =
        (await runCommand(said, {
          pathname,
          loggedIn: Boolean(user),
          stay: () => {
            keepOpen.current = true;
          },
          push: (href) => {
            if (href !== pathname) keepOpen.current = true;
            router.push(href);
          },
          back: () => {
            keepOpen.current = true;
            router.back();
          },
        })) ?? keepBooking(said, pathname);
      setReply(answer);
      speakReply(answer);
    } catch {
      setReply("That didn't work. Please try again.");
    } finally {
      setHeard("");
      setWorking(false);
    }
  };

  // What is typed or picked from the list goes to the chat.
  const ask = (value: string) => {
    if (value.trim()) openWith(value.trim());
  };

  const voice = useVoiceInput({
    onInterim: setHeard,
    onFinal: (said, alternatives) => {
      silentRounds.current = 0;
      void bestHeard(alternatives)
        .catch(() => said)
        .then(book);
    },
  });
  const latest = useRef({ voice, working });
  useEffect(() => {
    latest.current = { voice, working };
  });

  useEffect(() => {
    if (!voiceMode) {
      latest.current.voice.cancel();
      return;
    }
    if (paused) return;
    let quiet = 0;
    const timer = window.setInterval(() => {
      const { voice: mic, working: busy } = latest.current;
      // Never listen over a spoken reply, or the assistant would hear itself.
      const speaking = isSpeaking();
      setTalking(speaking);
      if (speaking && mic.listening) mic.cancel();
      if (speaking || mic.listening || busy) {
        quiet = 0;
        return;
      }
      quiet += 1;
      if (quiet < 2) return;
      quiet = 0;
      const failed = mic.errorCode && mic.errorCode !== "no-speech";
      if (failed || silentRounds.current >= 3) {
        setPaused(true);
        return;
      }
      silentRounds.current += 1;
      mic.start();
    }, 350);
    return () => window.clearInterval(timer);
  }, [voiceMode, paused]);

  const talk = () => {
    stopSpeaking();
    setMenu(null);
    setHint(false);
    silentRounds.current = 0;
    if (voice.listening) {
      // Mid-sentence, a tap sends it; otherwise it pauses the mic.
      if (heard) voice.stop();
      else {
        setPaused(true);
        voice.cancel();
      }
    } else {
      setHeard("");
      setTalking(false);
      setPaused(false);
      startVoice();
      voice.start();
    }
  };

  // The placeholder types a line, holds it, erases it and types the next. It is written straight to the
  // field, so the whole bar is not redrawn for every letter.
  const canTalk = voice.supported;
  useEffect(() => {
    if (voiceMode || !canTalk || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let line = 0;
    let length = PLACEHOLDERS[0].length;
    let erasing = true;
    let timer = 0;
    const step = () => {
      length += erasing ? -1 : 1;
      if (inputRef.current) inputRef.current.placeholder = PLACEHOLDERS[line].slice(0, length);
      let wait = erasing ? 30 : 65;
      if (!erasing && length === PLACEHOLDERS[line].length) {
        erasing = true;
        wait = 1600;
      } else if (erasing && length === 0) {
        erasing = false;
        line = (line + 1) % PLACEHOLDERS.length;
        wait = 300;
      }
      timer = window.setTimeout(step, wait);
    };
    timer = window.setTimeout(step, 1600);
    return () => window.clearTimeout(timer);
  }, [voiceMode, canTalk]);

  // A closed field starts the next conversation clean.
  useEffect(() => () => {
    useVoiceBookingStore.getState().setReply("");
    stopSpeaking();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(text);
  };

  const toggleSpeak = () => {
    setSpeak(!speak);
    try { window.localStorage.setItem(SPEAK_KEY, speak ? "off" : "on"); } catch { /* private mode */ }
  };

  const iconButton = `grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full transition active:scale-90 ${
    dark ? "text-zinc-300 hover:bg-white/10" : "text-slate-600 hover:bg-slate-900/5"
  }`;
  const surface = {
    background: dark ? "rgba(20,20,28,.62)" : "rgba(255,255,255,.62)",
    border: `1px solid ${dark ? "rgba(255,255,255,.13)" : "rgba(99,102,241,.18)"}`,
    backdropFilter: "blur(22px) saturate(1.5)",
    WebkitBackdropFilter: "blur(22px) saturate(1.5)",
  };
  // Menus carry text over anything, so they are nearly solid.
  const menuSurface = { ...surface, background: dark ? "rgba(23,23,31,.95)" : "rgba(255,255,255,.96)" };
  const row = `flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium ${
    dark ? "text-zinc-100 hover:bg-white/10" : "text-slate-800 hover:bg-slate-100"
  }`;

  const popup = (name: "add" | "tune" | "more", side: "left-2" | "right-2", children: ReactNode) => (
    <AnimatePresence>
      {menu === name && (
        <motion.div
          data-ai-menu
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.16 }}
          className={`absolute bottom-[calc(100%+0.6rem)] ${side} w-[min(280px,calc(100vw-3rem))] rounded-2xl p-1.5 shadow-2xl`}
          style={menuSurface}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <div
        className={`pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3 bottom-[var(--ai-bar-bottom)] lg:bottom-2 ${keyboard > 80 ? "" : ABOVE_BAR}`}
        style={{ "--ai-bar-bottom": keyboard > 80 ? `${keyboard + 10}px` : low ? "0.5rem" : "calc(5.8rem + env(safe-area-inset-bottom, 0px))" } as React.CSSProperties}
      >
        {/* Grows out of the launcher: narrow and low at first, then opens sideways. */}
        <motion.form
          ref={formRef}
          onPointerEnter={stay}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") leave();
          }}
          onSubmit={submit}
          initial={{ opacity: 0, scaleX: 0.16, scaleY: 0.65 }}
          animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
          exit={{ opacity: 0, scaleX: 0.5, transition: { duration: 0.22, ease: "easeInOut" } }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          style={{ transformOrigin: "50% 100%" }}
          className={`relative w-full max-w-[540px] ${voiceMode ? "" : "pointer-events-auto"}`}
        >
          {voiceMode ? (
            <>
              <div
                data-ai-menu
                role="status"
                className="pointer-events-auto mx-auto mb-2.5 w-fit max-w-full rounded-2xl px-3.5 py-2.5 text-center text-[13.5px] font-medium shadow-2xl"
                style={{ ...menuSurface, color: dark ? "#f4f4f5" : "#0f172a" }}
              >
                {lastSaid && !(voice.listening && heard) && <span className="mb-1 block text-xs opacity-60">You said: “{lastSaid}”</span>}
                {voice.errorCode && voice.errorCode !== "no-speech"
                  ? voice.error
                  : (voice.listening && heard) || (working ? "Working on it..." : reply || (voice.listening ? "Listening..." : "Say what to book."))}
                <span className="mt-1 block text-xs opacity-60">
                  {paused ? "Mic paused. Tap it to carry on." : voice.listening ? "Listening, speak now" : talking ? "Speaking. Tap the mic to answer now." : "One moment..."}
                </span>
              </div>
              <div className="pointer-events-auto mx-auto flex w-fit items-center gap-3 rounded-full p-1.5 shadow-[0_14px_34px_-18px_rgba(30,41,89,.55)]" style={surface}>
                <button
                  type="button"
                  className={`grid h-12 w-12 cursor-pointer place-items-center rounded-full text-white transition active:scale-90 ${voice.listening ? "animate-pulse bg-rose-500" : "bg-indigo-600"}`}
                  aria-label={voice.listening ? "Stop listening" : "Speak"}
                  aria-pressed={voice.listening}
                  onClick={talk}
                >
                  {working ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mic className="h-5 w-5" />}
                </button>
                <button type="button" className={`${iconButton} !h-10 !w-10`} aria-label="Close voice booking" onClick={leaveVoice}>
                  <X className="h-5 w-5" />
                </button>
              </div>
            </>
          ) : (
            <>
          {/* A slow wash of colour around the edge. */}
          <motion.span
            aria-hidden
            className="absolute -inset-px rounded-full opacity-35 blur-[5px]"
            style={{ background: "linear-gradient(90deg,#38bdf8,#818cf8,#c084fc,#38bdf8)", backgroundSize: "200% 100%" }}
            animate={{ backgroundPosition: ["0% 50%", "200% 50%"] }}
            transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.14, duration: 0.2 }}
            className="relative flex h-12 items-center rounded-full px-1.5 shadow-[0_14px_34px_-18px_rgba(30,41,89,.55)] lg:h-11"
            style={surface}
          >
            <button type="button" className={iconButton} aria-label="Suggestions" aria-expanded={menu === "add"} onClick={() => setMenu(menu === "add" ? null : "add")}>
              <motion.span animate={{ rotate: menu === "add" ? 45 : 0 }}><Plus className="h-4 w-4" /></motion.span>
            </button>
            <button type="button" className={iconButton} aria-label="Reply settings" aria-expanded={menu === "tune"} onClick={() => setMenu(menu === "tune" ? null : "tune")}>
              <SlidersHorizontal className="h-[15px] w-[15px]" />
            </button>
            <input
              ref={inputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onFocus={() => setMenu(null)}
              maxLength={500}
              enterKeyHint="send"
              aria-label="Ask AI"
              placeholder={PLACEHOLDERS[0]}
              className={`ai-field h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none lg:text-sm ${dark ? "text-zinc-100 placeholder:text-zinc-500" : "text-slate-900 placeholder:text-slate-500"}`}
              style={{ border: 0, boxShadow: "none" }}
            />
            {voice.supported && (
              <span className="relative shrink-0">
                <AnimatePresence>
                  {hint && !menu && !reply && (
                    <motion.span
                      role="tooltip"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: 0.25 } }}
                      exit={{ opacity: 0, y: 4 }}
                      className="pointer-events-none absolute bottom-[calc(100%+0.65rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium shadow-[0_8px_22px_-12px_rgba(15,23,42,.5)]"
                      style={{ ...surface, color: dark ? "#e4e4e7" : "#334155" }}
                    >
                      Talk to book
                    </motion.span>
                  )}
                </AnimatePresence>
                <button type="button" className={iconButton} aria-label="Talk to book" onClick={talk}>
                  <Mic className="h-4 w-4" />
                </button>
              </span>
            )}
            <button type="button" className={iconButton} aria-label="More options" aria-expanded={menu === "more"} onClick={() => setMenu(menu === "more" ? null : "more")}>
              <MoreVertical className="h-4 w-4" />
            </button>
            <motion.button
              type="submit"
              aria-label="Send"
              disabled={!text.trim() || working}
              whileTap={{ scale: 0.9 }}
              animate={{ scale: text.trim() ? 1 : 0.94 }}
              className={`grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-default ${
                text.trim() ? "bg-indigo-600 text-white" : dark ? "bg-white/10 text-zinc-500" : "bg-slate-200/80 text-slate-500"
              }`}
            >
              {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </motion.button>
          </motion.div>

          {/* What the assistant did or needs to know */}
          <AnimatePresence>
            {(reply || voice.error) && !menu && (
              <motion.div
                data-ai-menu
                role="status"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute inset-x-2 bottom-[calc(100%+0.6rem)] flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13.5px] font-medium shadow-2xl"
                style={{ ...menuSurface, color: dark ? "#f4f4f5" : "#0f172a" }}
              >
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <span className="min-w-0 flex-1">{voice.error || reply}</span>
                <button type="button" aria-label="Dismiss" className="shrink-0 cursor-pointer opacity-60 hover:opacity-100" onClick={() => { setReply(""); voice.clearError(); }}>
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

            </>
          )}

          {popup("add", "left-2", SUGGESTIONS.map((suggestion) => (
            <button key={suggestion} type="button" className={row} onClick={() => ask(suggestion)}>
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
              {suggestion}
            </button>
          )))}
          {popup("tune", "left-2", (
            <button type="button" role="switch" aria-checked={speak} className={row} onClick={toggleSpeak}>
              <Volume2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">Read replies aloud</span>
              <span className={`relative h-5 w-9 rounded-full transition-colors ${speak ? "bg-indigo-600" : "bg-slate-400/50"}`}>
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${speak ? "left-[18px]" : "left-0.5"}`} />
              </span>
            </button>
          ))}
          {popup("more", "right-2", (
            <>
              <button type="button" className={row} onClick={() => { closeBar(); openChat(); }}>
                <MessageSquare className="h-4 w-4 shrink-0" /> Open chat history
              </button>
              <button type="button" className={row} onClick={() => { closeBar(); router.push("/profile/bookings/movies"); }}>
                <Ticket className="h-4 w-4 shrink-0" /> My tickets
              </button>
            </>
          ))}
        </motion.form>
      </div>
    </>
  );
}
