"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, RotateCcw, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/**
 * Shared chrome for the category listing pages (movies / sports / gaming)
 * so every section shows the same action bar, chips, filter button and modal.
 */

export type CategoryAccent = "indigo" | "emerald" | "amber" | "cyan" | "rose";

const ACTIVE_ACCENT: Record<CategoryAccent, string> = {
    indigo: "bg-indigo-600 text-white border-indigo-600 shadow-indigo-600/20",
    emerald: "bg-emerald-600 text-white border-emerald-600 shadow-emerald-600/20",
    amber: "bg-amber-500 text-white border-amber-500 shadow-amber-500/20",
    cyan: "bg-cyan-600 text-white border-cyan-600 shadow-cyan-600/20",
    rose: "bg-rose-600 text-white border-rose-600 shadow-rose-600/20",
};

const BADGE_ACCENT: Record<CategoryAccent, string> = {
    indigo: "text-indigo-600 dark:text-indigo-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-600 dark:text-amber-400",
    cyan: "text-cyan-600 dark:text-cyan-400",
    rose: "text-rose-600 dark:text-rose-400",
};

/** Neutral pill used by every idle control on the action bar. */
export const IDLE_CONTROL =
    "bg-white border-gray-200 text-gray-700 hover:bg-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-gray-200 dark:hover:bg-zinc-700";

export function CategoryActionBar({ children }: { children: ReactNode }) {
    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-5 mb-4 sm:mb-8 flex flex-nowrap sm:flex-wrap items-center justify-between gap-2 sm:gap-4">
            {children}
        </div>
    );
}

export function CategoryActionGroup({ children }: { children: ReactNode }) {
    return <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none sm:gap-3 sm:flex-wrap">{children}</div>;
}

export function CategoryBackButton({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
        >
            <button
                type="button"
                onClick={onClick}
                aria-label="Back"
                className={`cursor-pointer inline-flex items-center justify-center gap-2 rounded-full border text-sm font-medium shadow-sm transition-all duration-200 ${IDLE_CONTROL} ${
                    compact ? "h-9 w-9 shrink-0 sm:h-auto sm:w-auto sm:px-4 sm:py-2" : "px-4 py-2"
                }`}
            >
                <ArrowLeft size={16} />
                <span className={compact ? "hidden sm:inline" : ""}>Back</span>
            </button>
        </motion.div>
    );
}

/** Wrapper that fades in the row of status chips next to the back button. */
export function CategoryChipRow({ children }: { children: ReactNode }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="flex min-w-0 items-center gap-1.5 overflow-x-auto sm:gap-2 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
            {children}
        </motion.div>
    );
}

interface CategoryChipProps {
    active: boolean;
    accent: CategoryAccent;
    icon?: ReactNode;
    label: string;
    onClick: () => void;
}

export function CategoryChip({ active, accent, icon, label, onClick }: CategoryChipProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`cursor-pointer inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-3 py-1.5 text-[11px] sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs rounded-full font-bold border transition-all duration-200 shadow-sm ${active ? ACTIVE_ACCENT[accent] : IDLE_CONTROL
                }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );
}

interface CategoryFilterButtonProps {
    label: string;
    count?: number;
    icon?: ReactNode;
    accent?: CategoryAccent;
    onClick: () => void;
}

export function CategoryFilterButton({
    label,
    count = 0,
    icon,
    accent = "indigo",
    onClick,
}: CategoryFilterButtonProps) {
    return (
        <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
        >
            <button
                type="button"
                onClick={onClick}
                aria-label={label}
                title={label}
                className={`relative cursor-pointer inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full border text-sm font-semibold shadow-sm transition-all duration-200 sm:h-auto sm:w-auto sm:px-5 sm:py-2 ${count > 0 ? ACTIVE_ACCENT[accent] : IDLE_CONTROL
                    }`}
            >
                {icon}
                <span className="hidden sm:inline">{label}</span>
                {count > 0 && (
                    <span
                        className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] font-bold shadow ring-1 ring-black/10 sm:static sm:h-5 sm:w-5 sm:text-[11px] sm:shadow-none sm:ring-0 dark:bg-zinc-900 ${BADGE_ACCENT[accent]}`}
                    >
                        {count}
                    </span>
                )}
            </button>
        </motion.div>
    );
}

interface CategoryFilterModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    icon?: ReactNode;
    onReset: () => void;
    resetLabel: string;
    applyLabel: string;
    accent?: CategoryAccent;
    /** Needs a roomier panel than the single-list filters. */
    size?: "md" | "xl";
    children: ReactNode;
}

export function CategoryFilterModal({
    open,
    onClose,
    title,
    icon,
    onReset,
    resetLabel,
    applyLabel,
    accent = "indigo",
    size = "md",
    children,
}: CategoryFilterModalProps) {
    // Lock page scroll while the modal is open.
    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    return (
        <AnimatePresence>
            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm cursor-pointer"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 12 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className={`relative w-full ${size === "xl" ? "max-w-xl" : "max-w-md"
                            } overflow-hidden rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl cursor-default space-y-6 dark:border-zinc-800 dark:bg-zinc-900`}
                        onClick={(event) => event.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-zinc-800">
                            <div className="flex items-center gap-2">
                                {icon}
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="cursor-pointer rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-zinc-800 dark:hover:text-gray-200"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {children}

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-zinc-800">
                            <button
                                type="button"
                                onClick={onReset}
                                className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-gray-200 transition-colors"
                            >
                                <RotateCcw size={14} />
                                <span>{resetLabel}</span>
                            </button>

                            <button
                                type="button"
                                onClick={onClose}
                                className={`cursor-pointer px-6 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-all ${accent === "cyan"
                                    ? "bg-cyan-600 hover:bg-cyan-700"
                                    : "bg-indigo-600 hover:bg-indigo-700"
                                    }`}
                            >
                                {applyLabel}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

/** Section heading inside the filter modal, with an optional "n selected" hint. */
export function CategoryFilterSection({
    title,
    hint,
    children,
}: {
    title: string;
    hint?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                    {title}
                </h4>
                {hint}
            </div>
            {children}
        </div>
    );
}

export function CategoryOptionChip({
    selected,
    label,
    onClick,
}: {
    selected: boolean;
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${selected
                ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-gray-300"
                }`}
        >
            <span>{label}</span>
            {selected && <Check size={13} />}
        </button>
    );
}
