"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import { useMemo, useState } from "react";
import { Bug, CheckCircle2, Send } from "lucide-react";
import Link from "next/link";
import { useThemeStore } from "@/store/themeStore";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";

const issueCategories = [
  "Booking & Tickets",
  "Payments & Wallet",
  "Login & Account",
  "UI / Display Bug",
  "Performance & Speed",
  "Other",
];

export default function ReportIssuePage() {
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";

  const [category, setCategory] = useState(issueCategories[0]);
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isFormValid = useMemo(() => {
    return summary.trim().length >= 5 && description.trim().length >= 10;
  }, [summary, description]);

  // Reports go to the support chat, where the team can read and answer them.
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFormValid) {
      toast.warning("Please provide a summary and brief description.");
      return;
    }

    const text = [
      `Issue report: ${category}`,
      `Summary: ${summary.trim()}`,
      contactEmail.trim() ? `Contact email: ${contactEmail.trim()}` : "",
      "",
      description.trim(),
    ]
      .filter((line, index) => line || index === 3)
      .join("\n");

    setSubmitting(true);
    setSubmitted(false);
    try {
      await apiFetch("/chat/messages", { method: "POST", body: JSON.stringify({ text }) });
      setSubmitted(true);
      setSummary("");
      setDescription("");
      setContactEmail("");
    } catch {
      // apiFetch has already shown the error; keep what was typed.
    } finally {
      setSubmitting(false);
    }
  };

  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const fieldLabel = `text-[11px] font-semibold ${muted}`;
  const field = `w-full rounded-xl border px-3 text-sm transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
    dark
      ? "border-white/10 bg-black/30 text-zinc-100 placeholder:text-zinc-500"
      : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
  }`;

  return (
    <div className="select-none space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={Bug}
        title="Report an Issue"
        subtitle="Encountered a bug or payment problem? Send us a quick report."
      />

      <section
        className={`rounded-3xl border p-4 sm:p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
      >
        <form className="space-y-3" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className={fieldLabel}>Issue category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${field} h-10`}>
                {issueCategories.map((item) => (
                  <option key={item} className={dark ? "bg-zinc-900 text-zinc-100" : ""}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className={fieldLabel}>
                Your email <span className="font-normal opacity-70">(optional)</span>
              </span>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                maxLength={200}
                placeholder="For status updates (optional)"
                className={`${field} h-10`}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className={fieldLabel}>Issue summary</span>
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={150}
              placeholder="e.g., Payment completed but ticket not generated"
              className={`${field} h-10`}
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className={fieldLabel}>Description &amp; details</span>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1500}
              placeholder="Briefly describe what happened..."
              className={`${field} resize-none py-2`}
              required
            />
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={!isFormValid || submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Submitting..." : "Submit Report"}
            </button>

            {submitted && (
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                Report sent to support.
                <Link href="/profile/chat?tab=assistant" className="underline">
                  View in chat
                </Link>
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
