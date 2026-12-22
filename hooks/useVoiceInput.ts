"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type RecognitionResult = { isFinal: boolean; length?: number; [index: number]: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const getCtor = () =>
  typeof window === "undefined"
    ? undefined
    : ((window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition);

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser settings to talk to Epic AI.",
  "service-not-allowed": "Microphone access is blocked. Allow it in your browser settings to talk to Epic AI.",
  "no-speech": "I didn't catch that. Tap the mic and try again.",
  "audio-capture": "No microphone was found.",
  network: "Voice input needs an internet connection.",
};

/**
 * Speech to text with the browser's own recogniser (Chrome, Edge, Safari; not Firefox). Words appear as they are
 * spoken, and when the person stops talking the finished sentence is handed to onFinal.
 */
export function useVoiceInput({ onInterim, onFinal, lang = "en-IN" }: { onInterim: (text: string) => void; onFinal: (text: string, alternatives: string[]) => void; lang?: string }) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  // The browser's own name for what went wrong, such as "no-speech".
  const [errorCode, setErrorCode] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const interimText = useRef("");
  // Other ways the same words could have been heard, best first.
  const guesses = useRef<string[]>([]);
  const silence = useRef<number | undefined>(undefined);
  const callbacks = useRef({ onInterim, onFinal });
  useEffect(() => { callbacks.current = { onInterim, onFinal }; });

  const supported = typeof window !== "undefined" && Boolean(getCtor()) && window.isSecureContext;

  const stop = useCallback(() => recognition.current?.stop(), []);
  /** Stop and throw away whatever was heard. */
  const cancel = useCallback(() => {
    finalText.current = "";
    interimText.current = "";
    guesses.current = [];
    if (recognition.current) recognition.current.onresult = null;
    recognition.current?.abort();
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor || recognition.current) return;
    setError("");
    setErrorCode("");
    finalText.current = "";
    interimText.current = "";
    guesses.current = [];
    const rec = new Ctor();
    rec.lang = lang;
    // On computers, keep listening through a short pause so a sentence is not cut in half. Phones repeat words in this mode.
    rec.continuous = !/android|iphone|ipad/i.test(navigator.userAgent);
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.onresult = (e) => {
      let finals = "";
      let interim = "";
      for (let i = 0; i < e.results.length; i += 1) {
        const r = e.results[i];
        if (r.isFinal) finals += r[0].transcript;
        else interim += r[0].transcript;
      }
      finalText.current = finals;
      interimText.current = interim;
      const done = Array.from({ length: e.results.length }, (_, i) => e.results[i]).filter((r) => r.isFinal);
      guesses.current = [0, 1, 2, 3, 4].map((n) => done.map((r) => r[Math.min(n, (r.length ?? 1) - 1)].transcript).join("").trim()).filter(Boolean);
      callbacks.current.onInterim((finals + interim).trim());
      // The sentence is over once nothing new arrives for a moment.
      window.clearTimeout(silence.current);
      silence.current = window.setTimeout(() => rec.stop(), interim ? 2200 : 1300);
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      setErrorCode(e.error);
      setError(ERRORS[e.error] || "Voice input stopped. Please try again.");
    };
    rec.onend = () => {
      window.clearTimeout(silence.current);
      recognition.current = null;
      setListening(false);
      // Some browsers never mark the last words as final; use them all the same.
      const text = (finalText.current + interimText.current).trim();
      const alternatives = guesses.current.length && !interimText.current ? [...new Set(guesses.current)] : [text];
      finalText.current = "";
      interimText.current = "";
      guesses.current = [];
      if (text) callbacks.current.onFinal(text, alternatives);
    };
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setErrorCode("start-failed");
      setError("Voice input could not start. Please try again.");
    }
  }, [lang]);

  useEffect(() => () => { recognition.current?.abort(); recognition.current = null; }, []);

  return { supported, listening, error, errorCode, start, stop, cancel, clearError: () => { setError(""); setErrorCode(""); } };
}

// Known female voices on Windows, Apple, Android and Chrome.
const FEMALE = /female|heera|neerja|swara|kalpana|veena|lekha|isha|samantha|zira|aria|jenny|sonia|libby|susan|hazel|karen|moira|tessa|google us english/i;

function femaleVoice(lang: string) {
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("en"));
  const female = voices.filter((voice) => FEMALE.test(voice.name) && !/\bmale\b/i.test(voice.name));
  return female.find((voice) => voice.lang.replace("_", "-") === lang) ?? female[0];
}

// The list of voices arrives late; asking early means it is ready for the first reply.
if (typeof window !== "undefined") window.speechSynthesis?.getVoices();

// Some browsers go on reporting "speaking" after they have finished, so also allow only so long for each reply.
let speakingUntil = 0;
export const isSpeaking = () => typeof window !== "undefined" && Boolean(window.speechSynthesis?.speaking) && Date.now() < speakingUntil;

/** Reads a reply aloud, without the markdown symbols and links that sound wrong when spoken. */
export function speakReply(text: string, lang = "en-IN") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const plain = text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#>`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 700);
  if (!plain) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plain);
  u.lang = lang;
  const voice = femaleVoice(lang);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = 1.05;
  speakingUntil = Date.now() + 2000 + plain.length * 90;
  window.speechSynthesis.speak(u);
}

export const stopSpeaking = () => {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
};

export const speechOutputSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
