"use client";

import { useEffect, useRef, useState } from "react";
import { BrainCircuit, X } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import { getApiBaseUrl } from "@/lib/api";

type MovieMeta = {
  cast?: string[];
  director?: string | null;
  writers?: string[];
  genres?: string[];
  runtime?: number | null;
  releaseDate?: string | null;
};

type AskAiModalProps = {
  open: boolean;
  movieTitle: string;
  releaseDate?: string;
  onClose: () => void;
};

type Cached = { summary: string; meta: MovieMeta | null };

// Finished summaries stay for the session, so reopening is instant.
const summaryCache = new Map<string, Cached>();
const cacheKey = (title: string, date?: string) => `${title.trim().toLowerCase()}|${date ?? ""}`;

/**
 * Starts the summary on the server before the click (hover / touch), so by the time the
 * modal opens it is usually already written. Safe to call repeatedly.
 */
const warmed = new Set<string>();
export function warmMovieAi(movieTitle: string, releaseDate?: string) {
  const key = cacheKey(movieTitle, releaseDate);
  if (!movieTitle.trim() || warmed.has(key) || summaryCache.has(key)) return;
  warmed.add(key);
  void fetch(`${getApiBaseUrl()}/movies/ask-ai/stream?warm=1`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ movieTitle, releaseDate }),
  }).catch(() => warmed.delete(key));
}

const formatReleaseDate = (value?: string | null) => {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

export default function AskAiModal({
  open,
  movieTitle,
  releaseDate,
  onClose,
}: AskAiModalProps) {
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [movieMeta, setMovieMeta] = useState<MovieMeta | null>(null);
  const [loading, setLoading] = useState(false); // request running
  const [streaming, setStreaming] = useState(false); // text is arriving
  const [error, setError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // After a few seconds without text, say what is happening instead of looking frozen
  useEffect(() => {
    if (!loading || summary) {
      setSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setSlow(true), 4000);
    return () => window.clearTimeout(timer);
  }, [loading, summary]);

  useEffect(() => {
    if (!open) return;

    const title = movieTitle.trim();
    if (!title) {
      setError("Movie title unavailable.");
      return;
    }

    const key = cacheKey(title, releaseDate);
    const cached = summaryCache.get(key);
    if (cached) {
      setSummary(cached.summary);
      setMovieMeta(cached.meta);
      setError(null);
      setLoading(false);
      setStreaming(false);
      return;
    }

    const controller = new AbortController();
    let text = "";
    let meta: MovieMeta | null = null;
    let failed: string | null = null;

    setSummary("");
    setMovieMeta(null);
    setError(null);
    setLoading(true);
    setStreaming(false);

    const handle = (payload: { meta?: MovieMeta; chunk?: string; error?: string }) => {
      if (payload.meta) {
        meta = payload.meta;
        setMovieMeta(payload.meta);
      }
      if (payload.chunk) {
        text += payload.chunk;
        setSummary(text);
        setStreaming(true);
      }
      if (payload.error) failed = payload.error;
    };

    const load = async () => {
      try {
        const response = await fetch(`${getApiBaseUrl()}/movies/ask-ai/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieTitle: title, releaseDate }),
          signal: controller.signal,
        });

        if (response.status === 429) throw new Error("busy");
        if (!response.ok || !response.body) throw new Error("failed");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";
          for (const event of events) {
            const line = event.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              handle(JSON.parse(data));
            } catch {
              // ignore a malformed frame
            }
          }
        }

        if (controller.signal.aborted) return;
        if (failed && !text) {
          setError(failed);
        } else if (!text.trim()) {
          setError("No AI summary was returned for this movie.");
        } else {
          summaryCache.set(key, { summary: text, meta });
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error && err.message === "busy"
            ? "Server busy, please wait a moment before trying again"
            : "Unable to load AI movie details. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setStreaming(false);
        }
      }
    };

    void load();
    return () => controller.abort();
  }, [open, movieTitle, releaseDate, retrySeed]);

  const renderSummary = (text: string) => {
    const lines = text
      .split(/\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    return lines.map((line, index) => {
      const headingMatch = line.match(/^\*\*(.+?)\*\*:?$/);
      if (headingMatch) {
        return (
          <p
            key={`${line}-${index}`}
            className="mt-3 text-base font-semibold text-indigo-600 dark:text-indigo-300"
          >
            {headingMatch[1]}
          </p>
        );
      }

      const bulletMatch = line.match(/^[-•]\s*(.+)$/);
      if (bulletMatch) {
        return (
          <li
            key={`${line}-${index}`}
            className="ml-5 list-disc text-sm leading-7"
          >
            {bulletMatch[1]}
          </li>
        );
      }

      return (
        <p key={`${line}-${index}`} className="text-sm leading-7">
          {line.replace(/\*\*(.*?)\*\*/g, "$1")}
        </p>
      );
    });
  };

  if (!open) return null;

  const formattedReleaseDate = formatReleaseDate(releaseDate || movieMeta?.releaseDate);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 sm:items-center sm:px-3 sm:py-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ask AI"
    >
      <div
        className={`relative h-[85dvh] w-full max-w-3xl overflow-hidden rounded-t-3xl border pb-[env(safe-area-inset-bottom)] shadow-2xl sm:h-[70vh] sm:w-[70vw] sm:rounded-2xl sm:pb-0 ${
          dark ? "border-white/10 bg-slate-950 text-white" : "border-gray-200 bg-white text-gray-900"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-full flex-col">
          <div
            className={`flex items-center justify-between border-b px-4 py-3 sm:px-5 ${
              dark ? "border-white/10" : "border-gray-200"
            }`}
          >
            <div className="min-w-0">
              <p
                className={`text-[10px] font-semibold uppercase tracking-[0.3em] ${
                  dark ? "text-indigo-200/80" : "text-indigo-500"
                }`}
              >
                Ask AI
              </p>
              <h2 className="truncate text-lg font-semibold sm:text-xl">{movieTitle}</h2>
              {formattedReleaseDate && (
                <p className={`mt-1 text-xs ${dark ? "text-zinc-300" : "text-slate-500"}`}>
                  Released {formattedReleaseDate}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`cursor-pointer flex h-9 w-9 items-center justify-center rounded-full border text-xs transition ${
                dark
                  ? "border-white/10 bg-white/5 hover:bg-white/10"
                  : "border-gray-200 bg-gray-50 hover:bg-gray-100"
              }`}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
            {loading && !summary && (
              <div className="space-y-5" aria-live="polite" aria-busy="true">
                <div className="flex items-center gap-3 text-left">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10 shadow-[0_0_24px_rgba(99,102,241,0.18)]">
                    <BrainCircuit size={19} className="text-indigo-600 dark:text-indigo-300" />
                    <span className="absolute inset-0 rounded-full border border-indigo-400/30 animate-spin border-t-transparent dark:border-indigo-300/30" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">
                      {slow ? "Still working on it..." : "Reading up on this movie..."}
                    </p>
                    <p className={`mt-0.5 text-xs ${dark ? "text-zinc-300" : "text-slate-600"}`}>
                      {slow ? "The AI is a little busy, this can take a few more seconds" : "Your overview will start appearing in a moment"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 animate-pulse">
                  <div className={`h-3.5 w-24 rounded ${dark ? "bg-white/15" : "bg-indigo-100"}`} />
                  <div className={`h-3 w-full rounded ${dark ? "bg-white/10" : "bg-slate-200"}`} />
                  <div className={`h-3 w-11/12 rounded ${dark ? "bg-white/10" : "bg-slate-200"}`} />
                  <div className={`mt-4 h-3.5 w-36 rounded ${dark ? "bg-white/15" : "bg-indigo-100"}`} />
                  <div className={`h-3 w-full rounded ${dark ? "bg-white/10" : "bg-slate-200"}`} />
                  <div className={`h-3 w-3/4 rounded ${dark ? "bg-white/10" : "bg-slate-200"}`} />
                  <div className={`mt-4 h-3.5 w-28 rounded ${dark ? "bg-white/15" : "bg-indigo-100"}`} />
                  <div className={`h-3 w-10/12 rounded ${dark ? "bg-white/10" : "bg-slate-200"}`} />
                </div>
              </div>
            )}

            {!loading && error && !summary && (
              <div className="space-y-3">
                <p className={dark ? "text-white/80" : "text-gray-700"}>{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSummary("");
                    setRetrySeed((prev) => prev + 1);
                  }}
                  className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium ${
                    dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-gray-900 text-white hover:bg-gray-800"
                  }`}
                >
                  Retry
                </button>
              </div>
            )}

            {summary && !(error && !loading) && (
              <div className="space-y-4">
                <div
                  className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] ${
                    dark
                      ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-200"
                      : "border-indigo-200 bg-indigo-50 text-indigo-700"
                  }`}
                >
                  Gemini AI
                </div>

                {(movieMeta?.cast?.length || movieMeta?.director || movieMeta?.genres?.length || movieMeta?.runtime) && (
                  <div className="flex flex-wrap gap-2">
                    {movieMeta?.cast?.slice(0, 3).map((person) => (
                      <span
                        key={person}
                        className={`rounded-full border px-2.5 py-1 text-[11px] ${
                          dark ? "border-white/10 bg-white/5 text-zinc-200" : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {person}
                      </span>
                    ))}
                    {movieMeta?.director && (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[11px] ${
                          dark ? "border-white/10 bg-white/5 text-zinc-200" : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        Dir: {movieMeta.director}
                      </span>
                    )}
                    {movieMeta?.genres?.slice(0, 2).map((genre) => (
                      <span
                        key={genre}
                        className={`rounded-full border px-2.5 py-1 text-[11px] ${
                          dark ? "border-white/10 bg-white/5 text-zinc-200" : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {genre}
                      </span>
                    ))}
                    {movieMeta?.runtime && (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[11px] ${
                          dark ? "border-white/10 bg-white/5 text-zinc-200" : "border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {movieMeta.runtime} min
                      </span>
                    )}
                  </div>
                )}

                <div className={`${dark ? "text-zinc-200" : "text-slate-700"}`}>
                  <ul className="min-h-[200px]">{renderSummary(summary)}</ul>
                  {streaming && (
                    <span className="mt-1 inline-block h-4 w-[3px] animate-pulse rounded bg-indigo-500 align-middle" aria-hidden="true" />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
