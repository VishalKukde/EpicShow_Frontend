"use client";

import type { ReactNode } from "react";
import AuthShowcase from "./AuthShowcase";

/**
 * Shared chrome for the login and register screens.
 *
 * A 35/65 split on large screens: the form on the left, the showcase on the
 * right. Below `lg` the showcase is dropped entirely — on a phone the form is
 * the only thing worth the viewport.
 */
export default function AuthShell({
    title,
    subtitle,
    children,
    footer,
}: {
    title: string;
    subtitle: string;
    children: ReactNode;
    footer: ReactNode;
}) {
    return (
        <div className="h-screen overflow-hidden lg:grid lg:grid-cols-[35fr_65fr]">
            {/* ── Left: the form ── */}
            {/* overflow-hidden on BOTH axes: the decorative orbs sit outside the
                box, so any scrollable axis would expose them as a scrollbar. */}
            <div className="relative h-screen overflow-hidden">
                <div className="absolute inset-0" style={{ background: "var(--auth-page-bg)" }} />
                <div
                    className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full opacity-70 blur-3xl"
                    style={{ background: "var(--auth-orb-1)" }}
                />
                <div
                    className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full opacity-55 blur-3xl"
                    style={{ background: "var(--auth-orb-3)" }}
                />
                <div
                    className="pointer-events-none absolute inset-0 opacity-30"
                    style={{
                        backgroundImage:
                            "radial-gradient(circle at 1px 1px, var(--auth-grid-color) 1px, transparent 0)",
                        backgroundSize: "44px 44px",
                    }}
                />

                {/* justify-end stacks the whole form against the bottom edge. */}
                <div className="relative z-10 flex h-full flex-col justify-end px-6 pb-10 pt-8 sm:px-8">
                    <div>
                        <div className="mx-auto w-full max-w-100">
                            <h1
                                className="m-0 text-[1.75rem] font-black leading-tight tracking-tight"
                                style={{ color: "var(--text-primary)" }}
                            >
                                {title}
                            </h1>
                            <p
                                className="m-0 mt-2 text-sm font-medium"
                                style={{ color: "var(--text-secondary)" }}
                            >
                                {subtitle}
                            </p>

                            <div className="mt-7">{children}</div>
                        </div>
                    </div>

                    <div
                        className="mx-auto mt-7 w-full max-w-100 text-sm font-medium"
                        style={{ color: "var(--text-muted)" }}
                    >
                        {footer}
                    </div>
                </div>
            </div>

            {/* ── Right: the showcase ── */}
            <div className="relative hidden h-screen overflow-hidden lg:block">
                <AuthShowcase />
            </div>
        </div>
    );
}

/** Banner for a whole-form failure, e.g. bad credentials or a suspended account. */
export function AuthError({ message }: { message: string }) {
    const suspended = message.toLowerCase().includes("suspended");

    return (
        <div
            role="alert"
            className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3 text-xs font-bold ${suspended ? "border-rose-500/30 bg-rose-500/10 text-rose-500 dark:text-rose-400" : "auth-error"
                }`}
        >
            {suspended ? (
                <>
                    <span className="shrink-0 rounded-full bg-rose-500/20 px-1.5 py-0.5">⚠️</span>
                    <span>
                        <span className="m-0 block text-sm font-extrabold">Your account is suspended</span>
                        <span className="m-0 block text-[11px] font-medium opacity-80">
                            Please contact the system administrator or support team.
                        </span>
                    </span>
                </>
            ) : (
                <span>{message}</span>
            )}
        </div>
    );
}
