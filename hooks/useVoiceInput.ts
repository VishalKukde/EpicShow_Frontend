"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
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
export function useVoiceInput({ onInterim, onFinal, lang = "en-IN" }: { onInterim: (text: string) => void; onFinal: (text: string) => void; lang?: string }) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const callbacks = useRef({ onInterim, onFinal });
  useEffect(() => { callbacks.current = { onInterim, onFinal }; });

  const supported = typeof window !== "undefined" && Boolean(getCtor()) && window.isSecureContext;

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor || recognition.current) return;
    setError("");
    finalText.current = "";
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let finals = "";
      let interim = "";
      for (let i = 0; i < e.results.length; i += 1) {
        const r = e.results[i];
        if (r.isFinal) finals += r[0].transcript;
        else interim += r[0].transcript;
      }
      finalText.current = finals;
      callbacks.current.onInterim((finals + interim).trim());
    };
    rec.onerror = (e) => { if (e.error !== "aborted") setError(ERRORS[e.error] || "Voice input stopped. Please try again."); };
    rec.onend = () => {
      recognition.current = null;
      setListening(false);
      const text = finalText.current.trim();
      finalText.current = "";
      if (text) callbacks.current.onFinal(text);
    };
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setError("Voice input could not start. Please try again.");
    }
  }, [lang]);

  useEffect(() => () => { recognition.current?.abort(); recognition.current = null; }, []);

  return { supported, listening, error, start, stop, clearError: () => setError("") };
}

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
  window.speechSynthesis.speak(u);
}

export const stopSpeaking = () => {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
};

export const speechOutputSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
