"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import CatalogSearch from "@/components/search/CatalogSearch";

export default function ExplorePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  return (
    <div
      className="relative min-h-[100dvh] overflow-hidden px-4 pb-28 pt-12 sm:px-6 sm:pb-14 sm:pt-14"
      style={{ background: "var(--hero-page-bg)" }}
    >
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-60 blur-[90px]"
          style={{ background: "var(--hero-orb-1)" }}
        />
        <div
          className="absolute bottom-16 right-6 h-64 w-64 rounded-full opacity-60 blur-[90px]"
          style={{ background: "var(--hero-orb-2)" }}
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3 text-left sm:items-center sm:text-center">
          <span
            className="inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.28em]"
            style={{
              borderColor: "var(--hero-header-border)",
              background: "var(--hero-header-pill-bg)",
              color: "var(--hero-header-muted)",
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-indigo-400 to-sky-400" />
            Explore
          </span>
          <h1
            className="text-3xl font-semibold sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            What are you looking for?
          </h1>
          <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
            Movies, events, sports, gaming and trains, all in one search.
          </p>
        </div>

        <CatalogSearch inputRef={inputRef} onSelect={(href) => router.push(href)} />
      </div>
    </div>
  );
}
