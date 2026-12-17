"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The card chrome used by the movies grid, shared so every category grid
 * (sports / gaming / trains) sits on the same surface, radius and hover lift.
 */
const CARD_BASE =
    "relative overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.08)] transition-all duration-300 ease-out dark:border-zinc-800/80 dark:bg-zinc-900/90";

const CARD_HOVER = "hover:-translate-y-1 hover:shadow-[0_26px_55px_rgba(15,23,42,0.12)]";

const CARD_SHELL = `${CARD_BASE} ${CARD_HOVER}`;

/** The same surface as a card, for static panels (e.g. a detail page section). */
export const CATEGORY_PANEL = CARD_BASE;

export function CategoryCardShell({
    children,
    className = "",
    /** Non-interactive cards (e.g. a match that can no longer be booked) skip the hover lift. */
    interactive = true,
}: {
    children: ReactNode;
    className?: string;
    interactive?: boolean;
}) {
    return (
        <div className={`${interactive ? CARD_SHELL : CARD_BASE} h-full ${className}`}>
            {children}
        </div>
    );
}

interface CategoryPosterCardProps {
    href: string;
    imageUrl: string;
    alt: string;
    priority?: boolean;
    /** For images from hosts next/image is not configured for. */
    unoptimized?: boolean;
    /** Floating badge over the top-left of the poster. */
    topLeft?: ReactNode;
    /** Floating badge over the top-right of the poster. */
    topRight?: ReactNode;
    /** Caption rendered over the bottom of the poster. */
    caption?: ReactNode;
    /** A past event is shown but cannot be opened for booking. */
    disabled?: boolean;
    disabledTitle?: string;
}

/** Poster-style tile — same silhouette as the movies TicketCard. */
export function CategoryPosterCard({
    href,
    imageUrl,
    alt,
    priority = false,
    unoptimized = false,
    topLeft,
    topRight,
    caption,
    disabled = false,
    disabledTitle,
}: CategoryPosterCardProps) {
    const body = (
        <div
            className={`${disabled ? CARD_BASE : CARD_SHELL} p-2 ${disabled ? "opacity-70 grayscale-[0.35]" : ""}`}
        >
                <div className="relative overflow-hidden rounded-[20px]">
                    <div className="relative h-[290px] sm:h-[300px] lg:h-[330px] overflow-hidden">
                        <Image
                            src={imageUrl}
                            alt={alt}
                            fill
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            priority={priority}
                            unoptimized={unoptimized}
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                        {topLeft && <div className="absolute left-3 top-3 flex items-center gap-2">{topLeft}</div>}
                        {topRight && <div className="absolute right-3 top-3">{topRight}</div>}
                        {caption && <div className="absolute inset-x-3 bottom-3 text-white">{caption}</div>}
                    </div>
                </div>
        </div>
    );

    if (disabled) {
        return (
            <div aria-disabled="true" title={disabledTitle} className="block cursor-not-allowed">
                {body}
            </div>
        );
    }

    return (
        <Link href={href} className="group block">
            {body}
        </Link>
    );
}

/** Translucent pill used for the badges floating on a poster. */
export function CategoryPosterBadge({
    children,
    tone = "neutral",
}: {
    children: ReactNode;
    tone?: "neutral" | "amber";
}) {
    const toneClasses =
        tone === "amber"
            ? "border-amber-300/40 bg-amber-400/20 text-amber-100"
            : "border-white/30 bg-white/10 text-white";

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] backdrop-blur-sm ${toneClasses}`}
        >
            {children}
        </span>
    );
}

/** Loading placeholder matching the poster card footprint. */
export function CategoryPosterSkeleton() {
    return (
        <div className={`${CARD_SHELL} p-2`}>
            <div className="h-[290px] sm:h-[300px] lg:h-[330px] animate-pulse rounded-[20px] bg-gray-200 dark:bg-zinc-800" />
        </div>
    );
}

/** Loading placeholder for the wider detail cards (sports, trains). */
export function CategoryCardSkeleton({ className = "h-[220px]" }: { className?: string }) {
    return (
        <div className={`${CARD_SHELL} p-2`}>
            <div className={`${className} animate-pulse rounded-[20px] bg-gray-200 dark:bg-zinc-800`} />
        </div>
    );
}

/** Shared empty / no-results panel. */
export function CategoryEmptyState({ title, message }: { title: string; message: string }) {
    return (
        <div className="col-span-full rounded-[26px] border border-slate-200/80 bg-white px-4 py-16 text-center shadow-[0_18px_40px_rgba(15,23,42,0.08)] dark:border-zinc-800/80 dark:bg-zinc-900/90">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">{title}</h3>
            <p className="mt-2 text-xs font-medium text-gray-500 dark:text-zinc-400">{message}</p>
        </div>
    );
}

/** Shared grid wrapper so all category grids share width, padding and gaps. */
export function CategoryGrid({
    children,
    columns = "poster",
}: {
    children: ReactNode;
    columns?: "poster" | "wide" | "half" | "compact";
}) {
    const columnClasses = {
        poster: "md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5",
        wide: "md:grid-cols-2 xl:grid-cols-3",
        compact: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        half: "md:grid-cols-2",
    }[columns];

    return (
        <section className="max-w-7xl mx-auto px-5 pb-24">
            <div className={`grid gap-6 sm:gap-6 ${columnClasses}`}>{children}</div>
        </section>
    );
}
