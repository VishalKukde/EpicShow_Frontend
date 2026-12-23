"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import { useMemo, useState } from "react";
import { ChevronDown, HelpCircle, Search } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

const faqItems = [
  {
    category: "Bookings",
    question: "How do I cancel a ticket booking?",
    answer:
      "Navigate to Profile > My Activity, select your booking card, and click 'Cancel Booking'. If the event or show is eligible, your refund will automatically enter the refund queue. Once approved, it is credited to your EpicShow wallet.",
  },
  {
    category: "Bookings",
    question: "How many seats can I reserve per booking?",
    answer:
      "Standard accounts can reserve up to 2 seats per checkout transaction. Verified Pro members can select up to 5 seats with realtime seat locking.",
  },
  {
    category: "Payments",
    question: "Money was debited, but my booking failed. What should I do?",
    answer:
      "Our system reconciles pending transactions every 10–15 minutes. If your booking is not created, contact support. Refunds are credited to your EpicShow wallet once approved; they are not sent back to a bank account or card.",
  },
  {
    category: "Payments",
    question: "Which payment gateways and methods are supported?",
    answer:
      "We support Razorpay (UPI, Credit/Debit cards, NetBanking) and instant wallet balance checkout for seamless 1-click transactions.",
  },
  {
    category: "Refunds",
    question: "How long does it take for refunds to reflect?",
    answer:
      "All refunds are credited to your EpicShow wallet, instantly once our team approves them. There are no bank or card refunds, whichever method you paid with.",
  },
  {
    category: "Account",
    question: "How do I update my profile?",
    answer:
      "Go to Profile or Account Settings to manage your personal contact information and security preferences.",
  },
  {
    category: "Security",
    question: "How does token session security work on EpicShow?",
    answer:
      "We use encrypted JWT access and refresh token pairs. Changing your password or signing out invalidates all active sessions across devices.",
  },
  {
    category: "Technical",
    question: "Seat layout is not loading. How can I resolve it?",
    answer:
      "Ensure you have a stable network connection, refresh the webpage, or clear browser cache. If the issue persists, contact live support via Profile > Chat.",
  },
];

const categoryTags = ["All", "Bookings", "Payments", "Refunds", "Account", "Security", "Technical"];

export default function FAQPage() {
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string>("All");
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const filteredFaq = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const byTag =
      activeTag === "All"
        ? faqItems
        : faqItems.filter((item) => item.category === activeTag);
    if (!normalized) return byTag;

    return byTag.filter(
      (item) =>
        item.question.toLowerCase().includes(normalized) ||
        item.answer.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized)
    );
  }, [activeTag, query]);

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div className="select-none space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={HelpCircle}
        title="Frequently Asked Questions"
        subtitle="Instant answers for ticketing, payments, wallet top-ups, and account management."
      />

      <div>
        <label
          className={`relative flex h-10 items-center gap-2.5 rounded-xl border px-3 transition focus-within:ring-2 focus-within:ring-indigo-500/40 ${
            dark
              ? "border-white/10 bg-black/30 focus-within:border-indigo-400"
              : "border-slate-200 bg-white focus-within:border-indigo-400"
          }`}
        >
          <Search className={`h-4 w-4 shrink-0 ${muted}`} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search FAQs (e.g. refund, payment, seats)..."
            className={`w-full bg-transparent text-sm outline-none ${
              dark ? "text-zinc-100 placeholder:text-zinc-500" : "text-slate-900 placeholder:text-slate-400"
            }`}
          />
        </label>

        {/* Category segmented control */}
        <div className="relative -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categoryTags.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setActiveTag(tag);
                  setOpenIndex(0);
                }}
                className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : dark
                      ? "bg-white/8 text-zinc-300 hover:bg-white/12"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion */}
      <section
        className={`overflow-hidden rounded-3xl border ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
      >
        {filteredFaq.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <HelpCircle className={`mx-auto h-6 w-6 ${muted}`} />
            <p className={`mt-2 text-xs ${muted}`}>
              No matching FAQ found. Try searching for a different keyword or select another category.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/8">
            {filteredFaq.map((item, index) => {
              const isOpen = openIndex === index;
              return (
                <article key={`${item.category}-${item.question}`}>
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left transition ${
                      dark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className={`text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "text-indigo-300" : "text-indigo-600"}`}>
                        {item.category}
                      </span>
                      <h3 className={`mt-0.5 text-sm font-semibold ${strong}`}>{item.question}</h3>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${muted} ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <p className={`px-5 pb-4 text-xs leading-relaxed ${dark ? "text-zinc-300" : "text-slate-600"}`}>
                      {item.answer}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
