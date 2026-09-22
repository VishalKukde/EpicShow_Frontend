"use client";

import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

/** One setting on its own panel: icon, title, description, optional right-hand control. */
export function SettingCard({
    icon,
    title,
    description,
    action,
    children,
}: {
    icon: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <section
            style={{
                background: "var(--admin-surface)",
                border: "1px solid var(--admin-border)",
                borderRadius: 18,
            }}
            className="p-5"
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <span
                        style={{ background: "var(--admin-soft)", color: "var(--admin-text-secondary)" }}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                    >
                        {icon}
                    </span>
                    <div className="min-w-0">
                        <h3 style={{ color: "var(--admin-text)" }} className="m-0 text-sm font-black">
                            {title}
                        </h3>
                        <p
                            style={{ color: "var(--admin-text-secondary)" }}
                            className="m-0 mt-0.5 text-xs font-semibold leading-relaxed"
                        >
                            {description}
                        </p>
                    </div>
                </div>

                {action && <div className="shrink-0">{action}</div>}
            </div>

            {children && (
                <div
                    style={{ borderTop: "1px solid var(--admin-border)" }}
                    className="mt-4 pt-4"
                >
                    {children}
                </div>
            )}
        </section>
    );
}

/**
 * Height shared by inputs and their adjacent buttons. Fixing it is what keeps
 * the two aligned — padding alone drifts, because button and input text differ.
 */
export const CONTROL_HEIGHT = 40;

export const settingInputStyle: React.CSSProperties = {
    background: "var(--admin-soft)",
    border: "1px solid var(--admin-border)",
    borderRadius: 12,
    color: "var(--admin-text)",
    fontSize: 13,
    fontWeight: 600,
    height: CONTROL_HEIGHT,
    outline: "none",
    padding: "0 12px",
    width: "100%",
};

export const settingLabelClass =
    "mb-1.5 block text-[10px] font-black uppercase tracking-[.14em]";

/**
 * Wraps a button that sits beside labelled inputs.
 *
 * The invisible label keeps the button on the same baseline as the inputs
 * rather than riding up level with their labels.
 */
export function FieldAction({ children }: { children: ReactNode }) {
    return (
        <div>
            <span aria-hidden className={settingLabelClass}>
                &nbsp;
            </span>
            {children}
        </div>
    );
}

/** Pill switch used by every on/off setting. */
export function Toggle({
    checked,
    onChange,
    busy,
    disabled,
}: {
    checked: boolean;
    onChange: (next: boolean) => void;
    busy?: boolean;
    disabled?: boolean;
}) {
    const inactive = busy || disabled;

    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={inactive}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-7 w-[52px] items-center rounded-full transition-colors ${checked ? "bg-emerald-500" : "bg-slate-300 dark:bg-zinc-700"
                } ${inactive ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
        >
            <span
                className={`grid h-5 w-5 place-items-center rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[27px]" : "translate-x-1"
                    }`}
            >
                {busy && <Loader2 size={11} className="animate-spin text-slate-500" />}
            </span>
        </button>
    );
}
