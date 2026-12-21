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
    <div className="min-h-[100dvh] px-0 pb-28 pt-3 sm:px-6 sm:pb-14 lg:pt-24" style={{ background: "var(--hero-page-bg)" }}>
      <h1 className="sr-only">Explore movies, events, sports and gaming</h1>
      <div className="mx-auto w-full max-w-3xl">
        <CatalogSearch inputRef={inputRef} onSelect={(href) => router.push(href)} />
      </div>
    </div>
  );
}
