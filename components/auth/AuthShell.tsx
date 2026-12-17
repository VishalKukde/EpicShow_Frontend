"use client";

import type { ReactNode } from "react";

/**
 * Shared chrome for the sign-in, sign-up and password screens: one centred
 * form on the themed page background, nothing beside it.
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
        // overflow-hidden: the decorative orbs sit outside the box. The page
        // grows with its content, so a short screen scrolls normally.
        <div className="relative min-h-screen overflow-hidden">
            <div className="absolute inset-0" style={{ background: "var(--auth-page-bg)" }} />
            <div
                className="pointer-events-none absolute -left-24 -top-28 h-96 w-96 rounded-full opacity-70 blur-3xl"
                style={{ background: "var(--auth-orb-1)" }}
            />
            <div
                className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full opacity-60 blur-3xl"
                style={{ background: "rgba(99, 102, 241, 0.22)" }}
            />

            {/* Top padding keeps clear of the logo and Home button drawn by the layout. */}
            <div className="relative z-10 flex min-h-screen items-center justify-center px-6 pb-12 pt-24">
                <div className="w-full max-w-[400px]">
                    <div className="text-center">
                        <h1
                            className="m-0 text-[2rem] font-black leading-[1.1] tracking-tight"
                            style={{ color: "var(--text-primary)" }}
                        >
                            {title}
                        </h1>
                        <p
                            className="m-0 mt-2.5 text-[15px] font-medium leading-relaxed"
                            style={{ color: "var(--text-secondary)" }}
                        >
                            {subtitle}
                        </p>
                    </div>

                    <div className="mt-8">{children}</div>

                    <div
                        className="mt-8 text-center text-sm font-medium"
                        style={{ color: "var(--text-muted)" }}
                    >
                        {footer}
                    </div>
                </div>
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
