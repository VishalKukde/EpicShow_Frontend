"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import Link from "next/link";
import {
  Clapperboard,
  Code2,
  ExternalLink,
  Github,
  Layers3,
  LayoutDashboard,
  Linkedin,
  ServerCog,
  UserRound,
  WalletCards,
} from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

const platformStats = [
  { label: "Entertainment Verticals", value: "5+", subtext: "Movies, Sports, Events & Gaming" },
  { label: "Payment Gateways", value: "Razorpay & Wallet", subtext: "Instant Top-up & Ledger Credits" },
  { label: "Realtime Seat Engine", value: "Expiry Lock", subtext: "Concurrency Protected Checkout" },
];

const corePillars = [
  {
    title: "Omnichannel Ticketing",
    description:
      "Unified reservation system for cinema, stadium sports, live events, and e-sports with dynamic seat selection and instant mobile pass generation.",
    icon: Clapperboard,
  },
  {
    title: "Financial Ledger & Wallet",
    description:
      "Secure wallet infrastructure with top-up options, wallet refunds for cancelled tickets, discount coupon tracking, and statement downloads.",
    icon: WalletCards,
  },
  {
    title: "Admin Command Intelligence",
    description:
      "Real-time analytics dashboard monitoring venue sales, booking status KPIs, customer lifecycle, and refund approvals.",
    icon: LayoutDashboard,
  },
];

const techStack = {
  frontend: [
    { label: "Framework", val: "Next.js App Router (React 19)" },
    { label: "Language & Types", val: "TypeScript (Strict Mode)" },
    { label: "Styling & UI", val: "Tailwind CSS v4 + Framer Motion" },
    { label: "State Engine", val: "Zustand Global Stores" },
  ],
  backend: [
    { label: "Server Runtime", val: "Node.js + Express Async Router" },
    { label: "Database System", val: "MongoDB + Mongoose Aggregations" },
    { label: "Security & Auth", val: "JWT Access & Refresh Session Flow" },
    { label: "Payments", val: "Razorpay Signature Verification" },
  ],
};

const developerLinks = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/vishal-kukde", icon: Linkedin },
  { label: "GitHub", href: "https://github.com/vishalkukde", icon: Github },
  { label: "Portfolio", href: "https://vishalkukde.vercel.app", icon: ExternalLink },
];

export default function AboutPage() {
  const dark = useThemeStore((s) => s.mode === "dark");
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const label = `text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "text-zinc-500" : "text-slate-400"}`;
  const card = `rounded-3xl border ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`;
  const tile = `grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
    dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
  }`;

  return (
    <div className="select-none space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={Layers3}
        title="EpicShow Booking & Financial Platform"
        subtitle="Multi-category ticketing, wallet transactions and operational intelligence."
      />

        <div className={`relative grid grid-cols-1 divide-y overflow-hidden rounded-2xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${
          dark ? "divide-white/8 border-white/10 bg-zinc-900/60" : "divide-slate-100 border-slate-200 bg-white"
        }`}>
          {platformStats.map((stat) => (
            <div key={stat.label} className="min-w-0 px-4 py-3">
              <p className={label}>{stat.label}</p>
              <p className={`mt-0.5 truncate text-base font-semibold ${strong}`}>{stat.value}</p>
              <p className={`text-[11px] ${muted}`}>{stat.subtext}</p>
            </div>
          ))}
        </div>

      {/* Capabilities */}
      <section className={`overflow-hidden ${card}`}>
        <p className={`px-5 pt-4 ${label}`}>Core capabilities</p>
        <div className="mt-2 divide-y divide-slate-100 dark:divide-white/8">
          {corePillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article key={pillar.title} className="flex items-start gap-3 px-5 py-3.5">
                <span className={tile}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className={`text-sm font-semibold ${strong}`}>{pillar.title}</h3>
                  <p className={`mt-0.5 text-xs leading-relaxed ${muted}`}>{pillar.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Tech */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[
          { title: "Frontend engineering", icon: Code2, items: techStack.frontend },
          { title: "Backend architecture", icon: ServerCog, items: techStack.backend },
        ].map((group) => {
          const Icon = group.icon;
          return (
            <article key={group.title} className={`overflow-hidden ${card}`}>
              <div className="flex items-center gap-3 px-5 pt-4">
                <span className={tile}>
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className={`text-sm font-semibold ${strong}`}>{group.title}</h3>
              </div>
              <div className="mt-2 divide-y divide-slate-100 dark:divide-white/8">
                {group.items.map((item) => (
                  <div key={item.label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-5 py-2.5 text-xs">
                    <span className={muted}>{item.label}</span>
                    <span className={`font-semibold ${strong}`}>{item.val}</span>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      {/* Developer */}
      <section className={`${card} p-5`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className={tile}>
              <UserRound className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className={`text-sm font-semibold ${strong}`}>Vishal Kukde</h3>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-700"}`}>
                  Full Stack Developer
                </span>
              </div>
              <p className={`mt-0.5 text-[11px] ${muted}`}>
                Full-stack specialist building scalable booking applications and intuitive interfaces.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {developerLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
