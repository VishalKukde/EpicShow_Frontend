"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, EyeOff, MessageSquareHeart, Send, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useThemeStore } from "@/store/themeStore";

const categories = [
  "Booking Experience",
  "Payments",
  "App Performance",
  "UI and Design",
  "Feature Request",
  "Support",
  "Other",
];

type FeedbackItem = {
  id: string;
  userName: string;
  category: string;
  rating: number;
  message: string;
  displayMessage?: string;
  isPublic: boolean;
  createdAt: string;
};

const MIN_MESSAGE_LENGTH = 20;
const MAX_MESSAGE_LENGTH = 500;

export default function FeedbackPage() {
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";
  const [rating, setRating] = useState(4);
  const [category, setCategory] = useState(categories[0]);
  const [message, setMessage] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const trimmedMessage = message.trim();
  const validationError = useMemo(() => {
    if (!categories.includes(category)) return "Choose a valid category.";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return "Choose a rating from 1 to 5.";
    }
    if (trimmedMessage.length < MIN_MESSAGE_LENGTH) {
      return `Write at least ${MIN_MESSAGE_LENGTH} characters.`;
    }
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return `Keep feedback under ${MAX_MESSAGE_LENGTH} characters.`;
    }
    return "";
  }, [category, rating, trimmedMessage.length]);

  useEffect(() => {
    let active = true;

    const loadMyFeedback = async () => {
      try {
        const data = await apiFetch("/feedback/me", {
          method: "GET",
          notifyOnError: false,
        });
        if (active) {
          setFeedbackItems(Array.isArray(data?.feedback) ? data.feedback : []);
        }
      } catch {
        if (active) setFeedbackItems([]);
      } finally {
        if (active) setLoadingHistory(false);
      }
    };

    loadMyFeedback();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch("/feedback", {
        method: "POST",
        body: JSON.stringify({
          rating,
          category,
          message: trimmedMessage,
          isPublic,
        }),
      });

      const created = data?.feedback as FeedbackItem | undefined;
      if (created) {
        setFeedbackItems((items) => [created, ...items].slice(0, 10));
      }

      setRating(5);
      setCategory(categories[0]);
      setMessage("");
      setIsPublic(true);
      toast.success(data?.message || "Feedback submitted successfully");
    } finally {
      setSubmitting(false);
    }
  };

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const card = `rounded-3xl border ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`;
  const fieldLabel = `text-[11px] font-semibold ${muted}`;
  const field = `w-full rounded-xl border px-3 text-sm transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
    dark
      ? "border-white/10 bg-black/30 text-zinc-100 placeholder:text-zinc-500"
      : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
  }`;

  return (
    <div className="select-none space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={MessageSquareHeart}
        title="Share Feedback"
        subtitle="Help us refine features and build a better experience. Reviewed within 24 hours."
      />

      <form onSubmit={handleSubmit} className={`${card} p-4 sm:p-5`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-[11px] font-bold uppercase tracking-[0.18em] ${dark ? "text-zinc-500" : "text-slate-400"}`}>
            Rate experience
          </h2>
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${dark ? "text-indigo-300" : "text-indigo-600"}`}>
            <Star className="h-3.5 w-3.5 fill-current" />
            {rating} / 5
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => setRating(value)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                value <= rating
                  ? dark
                    ? "bg-indigo-500/20 text-indigo-200"
                    : "bg-indigo-100 text-indigo-700"
                  : dark
                    ? "bg-white/8 text-zinc-400 hover:bg-white/12"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${value <= rating ? "fill-current" : ""}`} />
              {value}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="block space-y-1.5">
            <span className={fieldLabel}>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`${field} h-10`}
              required
            >
              {categories.map((item) => (
                <option key={item} className={dark ? "bg-zinc-900 text-zinc-100" : ""}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block cursor-pointer space-y-1.5">
            <span className={fieldLabel}>Visibility</span>
            <div
              className={`flex h-10 items-center justify-between gap-3 rounded-xl border px-3 ${
                dark ? "border-white/10 bg-black/30" : "border-slate-200 bg-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {isPublic ? (
                  <Eye className={`h-4 w-4 ${dark ? "text-indigo-300" : "text-indigo-600"}`} />
                ) : (
                  <EyeOff className={`h-4 w-4 ${muted}`} />
                )}
                <span className={`text-sm ${strong}`}>Show as testimonial</span>
              </span>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
                className="h-4 w-4 cursor-pointer accent-indigo-600"
              />
            </div>
          </label>
        </div>

        <label className="mt-3 block space-y-1.5">
          <span className={`flex items-center justify-between ${fieldLabel}`}>
            <span>Your feedback</span>
            <span
              className={`text-[11px] font-medium ${
                trimmedMessage.length > MAX_MESSAGE_LENGTH ? "text-rose-500" : dark ? "text-zinc-500" : "text-slate-400"
              }`}
            >
              {trimmedMessage.length} / {MAX_MESSAGE_LENGTH}
            </span>
          </span>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your experience, suggestions, or feature requests in detail..."
            className={`${field} resize-none py-2`}
            minLength={MIN_MESSAGE_LENGTH}
            maxLength={MAX_MESSAGE_LENGTH}
            required
          />
        </label>

        <div className="mt-4">
          <button
            type="submit"
            disabled={submitting || Boolean(validationError)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? "Submitting..." : "Submit Feedback"}
          </button>
        </div>
      </form>

      {/* History */}
      <section className={`overflow-hidden ${card}`}>
        <div className="flex items-center gap-2 px-5 pt-4">
          <CheckCircle2 className={`h-4 w-4 ${dark ? "text-indigo-300" : "text-indigo-600"}`} />
          <h2 className={`text-[11px] font-bold uppercase tracking-[0.18em] ${dark ? "text-zinc-500" : "text-slate-400"}`}>
            Recent submissions
          </h2>
        </div>

        {loadingHistory ? (
          <p className={`px-5 py-4 text-xs ${muted}`}>Loading history...</p>
        ) : feedbackItems.length === 0 ? (
          <p className={`px-5 py-4 text-xs ${muted}`}>Your submitted feedback history will appear here.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/8">
            {feedbackItems.map((item) => (
              <li key={item.id} className="px-5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {item.category}
                    </span>
                    <span className={`text-[10px] ${muted}`}>
                      {item.isPublic ? "Public testimonial" : "Private feedback"}
                    </span>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${dark ? "text-indigo-300" : "text-indigo-600"}`}>
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {item.rating} / 5
                  </span>
                </div>
                <p className={`mt-1.5 text-xs leading-relaxed ${dark ? "text-zinc-300" : "text-slate-700"}`}>{item.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
