"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail, QrCode, ShieldCheck, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AuthError } from "./AuthShell";
import AuthField from "./AuthField";
import authStyles from "./authExtras.module.css";

type SetupPayload = {
    qrDataUrl: string;
    manualKey: string;
    account: string;
};

export type AdminStep = "credentials" | "code";

/**
 * Admin sign-in, in two steps like Vercel: email and password first, then the
 * 6-digit authenticator code on the next screen.
 *
 * The backend still takes all three in ONE request and answers with the same
 * generic message whichever part was wrong. That is deliberate (it never
 * reveals whether a password was right), so step one only checks the fields
 * are filled and the real verification happens when the code is submitted.
 */
export default function AdminLoginForm({
    onStepChange,
}: {
    onStepChange?: (step: AdminStep) => void;
}) {
    const router = useRouter();
    const { adminLogin } = useAuth();

    const [step, setStep] = useState<AdminStep>("credentials");
    // False until a step change, so a tab switch does not animate this form twice.
    const [hasStepped, setHasStepped] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [setupOpen, setSetupOpen] = useState(false);
    const [setupData, setSetupData] = useState<SetupPayload | null>(null);
    const [setupCode, setSetupCode] = useState("");
    const [setupBusy, setSetupBusy] = useState(false);
    const [setupError, setSetupError] = useState<string | null>(null);
    const [setupDone, setSetupDone] = useState(false);

    /** Digits only — the backend rejects anything else outright. */
    const onCodeChange = (value: string, setter: (next: string) => void) =>
        setter(value.replace(/\D/g, "").slice(0, 6));

    function goToStep(next: AdminStep) {
        setStep(next);
        setHasStepped(true);
        setError(null);
        onStepChange?.(next);
    }

    /** Step one: nothing is sent to the server yet, see the note above. */
    function handleCredentials(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!email.trim() || !password) {
            setError("Enter your admin email and password to continue.");
            return;
        }

        setCode("");
        goToStep("code");
    }

    async function submitCode(value: string) {
        if (loading || value.length !== 6) return;

        setLoading(true);
        setError(null);

        try {
            const destination = await adminLogin(email.trim(), password, value);
            router.replace(destination);
        } catch (err) {
            const message = err instanceof Error ? err.message : "Admin sign-in failed.";

            // The account exists but has no authenticator yet: send them
            // straight into enrolment rather than making them guess.
            if (/two-factor authentication is not set up/i.test(message)) {
                setError(null);
                await startSetup(false);
            } else {
                setError(message);
            }

            setCode("");
        } finally {
            setLoading(false);
        }
    }

    function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (code.length !== 6) {
            setError("Enter the 6-digit code from your authenticator app.");
            return;
        }

        void submitCode(code);
    }

    function handleCodeChange(value: string) {
        const next = value.replace(/\D/g, "").slice(0, 6);
        setCode(next);
        setError(null);
        // Like Vercel: the sixth digit signs you in, no extra click needed.
        if (next.length === 6) void submitCode(next);
    }

    /**
     * Opens enrolment. An unconfirmed enrolment is resumed with the same QR, so
     * reopening this does not invalidate a code already scanned; `restart`
     * asks for a brand new secret instead.
     */
    async function startSetup(restart = false) {
        if (!email.trim() || !password) {
            setError("Enter your admin email and password first, then set up the authenticator.");
            return;
        }

        setSetupBusy(true);
        setSetupError(null);
        setSetupDone(false);

        try {
            const payload = await apiFetch("/auth/admin/totp/setup", {
                method: "POST",
                notifyOnError: false,
                body: JSON.stringify({ email: email.trim(), password, restart }),
            });
            setSetupData(payload);
            setSetupCode("");
            setSetupOpen(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not start authenticator setup.");
        } finally {
            setSetupBusy(false);
        }
    }

    async function activateSetup() {
        if (setupCode.length !== 6) {
            setSetupError("Enter the 6-digit code shown in your authenticator.");
            return;
        }

        setSetupBusy(true);
        setSetupError(null);

        try {
            await apiFetch("/auth/admin/totp/activate", {
                method: "POST",
                notifyOnError: false,
                body: JSON.stringify({ email: email.trim(), password, token: setupCode }),
            });
            setSetupDone(true);
        } catch (err) {
            setSetupError(err instanceof Error ? err.message : "That code was not accepted.");
        } finally {
            setSetupBusy(false);
        }
    }

    function closeSetup() {
        setSetupOpen(false);
        setSetupData(null);
        setSetupCode("");
        setSetupError(null);
        setSetupDone(false);
    }

    return (
        <>
            {error && <AuthError message={error} />}

            {step === "credentials" ? (
                <form
                    key="credentials"
                    className={`space-y-4 ${hasStepped ? authStyles.stepBack : ""}`}
                    onSubmit={handleCredentials}
                    noValidate
                >
                    <AuthField
                        id="admin-email"
                        label="Admin email"
                        type="email"
                        icon={Mail}
                        value={email}
                        onChange={setEmail}
                        placeholder="admin@epicshow.in"
                        autoComplete="email"
                    />

                    <AuthField
                        id="admin-password"
                        label="Admin password"
                        type="password"
                        icon={Lock}
                        value={password}
                        onChange={setPassword}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                    />

                    <button
                        type="submit"
                        className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold"
                    >
                        Continue
                        <ArrowRight size={16} />
                    </button>
                </form>
            ) : (
                <form
                    key="code"
                    className={`space-y-5 ${authStyles.stepIn}`}
                    onSubmit={handleCodeSubmit}
                    noValidate
                >
                    <div
                        className="flex items-center gap-3 rounded-xl border px-3.5 py-3"
                        style={{
                            borderColor: "var(--auth-input-border)",
                            background: "var(--auth-input-bg)",
                        }}
                    >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-indigo-500/15 text-indigo-500">
                            <ShieldCheck size={16} />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span
                                className="m-0 block text-[10px] font-bold uppercase tracking-[0.12em]"
                                style={{ color: "var(--text-muted)" }}
                            >
                                Signing in as
                            </span>
                            <span
                                className="m-0 block truncate text-sm font-bold"
                                style={{ color: "var(--text-primary)" }}
                            >
                                {email.trim()}
                            </span>
                        </span>
                    </div>

                    <CodeBoxes value={code} onChange={handleCodeChange} disabled={loading} />

                    <button
                        type="submit"
                        disabled={loading || code.length !== 6}
                        className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                        {loading ? "Verifying..." : "Verify and sign in"}
                    </button>

                    <div className="flex items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={() => goToStep("credentials")}
                            disabled={loading}
                            className="flex cursor-pointer items-center gap-1.5 text-[13px] font-bold transition hover:underline disabled:opacity-60"
                            style={{ color: "var(--text-secondary)" }}
                        >
                            <ArrowLeft size={14} />
                            Back
                        </button>

                        <button
                            type="button"
                            onClick={() => startSetup(false)}
                            disabled={setupBusy || loading}
                            className="flex cursor-pointer items-center gap-1.5 text-[13px] font-bold transition hover:underline disabled:opacity-60"
                            style={{ color: "var(--text-muted)" }}
                        >
                            {setupBusy && !setupOpen ? (
                                <Loader2 size={13} className="animate-spin" />
                            ) : (
                                <QrCode size={13} />
                            )}
                            Set up authenticator
                        </button>
                    </div>
                </form>
            )}

            {/* ── Enrolment ── */}
            {setupOpen && setupData && (
                <div
                    className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm"
                    onClick={closeSetup}
                >
                    <div
                        onClick={(event) => event.stopPropagation()}
                        className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                            <div>
                                <p className="m-0 text-sm font-black text-slate-900 dark:text-white">
                                    {setupDone ? "Authenticator enabled" : "Scan with Microsoft Authenticator"}
                                </p>
                                <p className="m-0 mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    {setupData.account}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeSetup}
                                aria-label="Close"
                                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {setupDone ? (
                            <div className="px-5 py-6 text-center">
                                <ShieldCheck size={34} className="mx-auto text-emerald-500" />
                                <p className="m-0 mt-3 text-sm font-bold text-slate-900 dark:text-white">
                                    You can now sign in
                                </p>
                                <p className="m-0 mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Enter a fresh code from your authenticator on the sign-in form.
                                </p>
                                <button
                                    type="button"
                                    onClick={closeSetup}
                                    className="mt-5 w-full cursor-pointer rounded-xl bg-indigo-600 py-2.5 text-xs font-black text-white hover:bg-indigo-700"
                                >
                                    Done
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4 px-5 py-5">
                                <div className="mx-auto w-fit rounded-xl bg-white p-2.5 shadow-sm">
                                    <Image
                                        src={setupData.qrDataUrl}
                                        alt="Authenticator QR code"
                                        width={200}
                                        height={200}
                                        unoptimized
                                    />
                                </div>

                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                                    <p className="m-0 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Or enter this key manually
                                    </p>
                                    <p className="m-0 mt-1 break-all font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                        {setupData.manualKey}
                                    </p>
                                </div>

                                <div>
                                    <label
                                        htmlFor="setup-code"
                                        className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400"
                                    >
                                        Confirm with the current code
                                    </label>
                                    <input
                                        id="setup-code"
                                        inputMode="numeric"
                                        placeholder="000000"
                                        value={setupCode}
                                        onChange={(event) => onCodeChange(event.target.value, setSetupCode)}
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center font-mono text-base font-bold tracking-[0.4em] text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                                    />
                                    {setupError && (
                                        <p className="m-0 mt-1.5 text-[11px] font-bold text-rose-500">
                                            {setupError}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={activateSetup}
                                    disabled={setupBusy}
                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-black text-white transition hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    {setupBusy && <Loader2 size={13} className="animate-spin" />}
                                    Enable authenticator
                                </button>

                                <button
                                    type="button"
                                    onClick={() => startSetup(true)}
                                    disabled={setupBusy}
                                    className="w-full cursor-pointer text-[11px] font-bold text-slate-500 transition hover:underline disabled:opacity-60 dark:text-slate-400"
                                >
                                    Codes not working? Get a new QR code
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

/**
 * Six digit boxes backed by ONE real input, so paste, backspace and the
 * phone's one-time-code autofill all behave like a normal text field.
 */
function CodeBoxes({
    value,
    onChange,
    disabled,
}: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    // Refocus after a failed attempt clears the boxes.
    useEffect(() => {
        if (!disabled && value === "") inputRef.current?.focus();
    }, [disabled, value]);

    return (
        <div>
            <label
                htmlFor="admin-code"
                className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em]"
                style={{ color: "var(--text-secondary)" }}
            >
                Authenticator code
            </label>

            <div className="relative" onClick={() => inputRef.current?.focus()}>
                <input
                    ref={inputRef}
                    id="admin-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={value}
                    disabled={disabled}
                    maxLength={6}
                    onChange={(event) => onChange(event.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    aria-label="6-digit authenticator code"
                    className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
                />

                <div className="grid grid-cols-6 gap-2.5" aria-hidden>
                    {Array.from({ length: 6 }).map((_, index) => {
                        const digit = value[index] ?? "";
                        const active = focused && index === Math.min(value.length, 5);

                        return (
                            <div
                                key={index}
                                className={`auth-input grid h-14 place-items-center rounded-xl border font-mono text-2xl font-bold transition ${
                                    active ? "border-indigo-500" : ""
                                }`}
                                style={active ? { boxShadow: "0 0 0 3px var(--auth-ring)" } : undefined}
                            >
                                {digit}
                            </div>
                        );
                    })}
                </div>
            </div>

            <p className="m-0 mt-2.5 text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                Open Microsoft Authenticator and enter the current 6-digit code.
            </p>
        </div>
    );
}
