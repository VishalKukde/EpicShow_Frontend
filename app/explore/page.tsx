"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Clapperboard, Gamepad2, Trophy } from "lucide-react";
import CatalogSearch from "@/components/search/CatalogSearch";

const SHORTCUTS = [
  { href: "/movies", label: "Movies", Icon: Clapperboard },
  { href: "/events", label: "Events", Icon: CalendarDays },
  { href: "/sports", label: "Sports", Icon: Trophy },
  { href: "/gaming", label: "Gaming", Icon: Gamepad2 },
];

export default function ExplorePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  return (
    <div className="min-h-[100dvh] px-0 pb-28 pt-4 sm:px-6 sm:pb-14 lg:pt-24" style={{ background: "var(--hero-page-bg)" }}>
      <div className="mx-auto w-full max-w-3xl">
        <header className="px-4 pb-1 sm:px-0">
          <h1 className="m-0 text-xl font-bold tracking-tight sm:text-2xl" style={{ color: "var(--text-primary)" }}>
            Search
          </h1>
          <p className="m-0 mt-0.5 text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
            Movies, events, sports and gaming in one place
          </p>
        </header>

        <CatalogSearch inputRef={inputRef} onSelect={(href) => router.push(href)} />

        <nav aria-label="Browse by category" className="mt-2 px-4 sm:px-0">
          <p className="m-0 mb-2 text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--text-muted)" }}>
            Browse
          </p>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {SHORTCUTS.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 text-center text-[11px] font-semibold transition active:scale-95 sm:text-xs"
                style={{ borderColor: "var(--border)", background: "var(--explore-card-bg)", color: "var(--text-primary)" }}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
