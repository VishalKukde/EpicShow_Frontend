"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { CATEGORY_PANEL } from "./CategoryCard";

/** Small-caps label shared by the category detail pages. */
export function CategoryLabel({ children }: { children: ReactNode }) {
    return (
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500">
            {children}
        </span>
    );
}

/** Collapsible panel — one hairline surface, no nested chrome. */
export function CategorySection({
    icon,
    title,
    caption,
    open,
    onToggle,
    children,
}: {
    icon: ReactNode;
    title: string;
    caption: string;
    open: boolean;
    onToggle: () => void;
    children: ReactNode;
}) {
    return (
        <section className={CATEGORY_PANEL}>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left"
            >
                <span className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-zinc-400">
                        {icon}
                    </span>
                    <span className="min-w-0">
                        <span className="block text-sm font-bold text-gray-900 dark:text-gray-50">{title}</span>
                        <span className="block truncate text-[11px] text-gray-500 dark:text-zinc-400">
                            {caption}
                        </span>
                    </span>
                </span>
                <ChevronDown
                    className={`h-4 w-4 shrink-0 text-gray-400 transition-transform dark:text-zinc-500 ${open ? "rotate-180" : ""}`}
                />
            </button>

            {open && (
                <div className="border-t border-gray-100 px-5 py-4 dark:border-zinc-800">{children}</div>
            )}
        </section>
    );
}

export type TermsGroup = { heading: string; points: string[] };

/** Grouped bullet lists, used for the terms panel on every detail page. */
export function CategoryTerms({ groups }: { groups: TermsGroup[] }) {
    return (
        <div className="grid gap-5 sm:grid-cols-3">
            {groups.map((group) => (
                <div key={group.heading}>
                    <CategoryLabel>{group.heading}</CategoryLabel>
                    <ul className="mt-2 space-y-1.5">
                        {group.points.map((point) => (
                            <li
                                key={point}
                                className="flex gap-2 text-[12px] leading-relaxed text-gray-600 dark:text-zinc-400"
                            >
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-gray-300 dark:bg-zinc-600" />
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}
