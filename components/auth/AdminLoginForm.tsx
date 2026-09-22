"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Lock, Mail, QrCode, ShieldCheck, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AuthError } from "./AuthShell";
import AuthField from "./AuthField";

type SetupPayload = {
    qrDataUrl: string;
    manualKey: string;
    account: string;
};

/**
 * Admin sign-in: email, password and a 6-digit authenticator code.
 *
 * The backend requires all three; nothing here is trusted, and the same
 * generic message is shown whichever part was wrong.
 */
export default function AdminLoginForm() {
    const router = useRouter();
    const { adminLogin } = useAuth();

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

    async function handleAdminLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!email.trim() || !password || code.length !== 6) {
            setError("Enter your admin email, password and the 6-digit code.");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const destination = await adminLogin(email.trim(), password, code);
            router.replace(destination);
        } catch (err) {
            const message = err instanceof Error ? err.message : "Admin sign-in failed.";

            // The account exists but has no authenticator yet — send them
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

            <form className="space-y-4" onSubmit={handleAdminLogin} noValidate>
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

                <div>
                    <label
                        htmlFor="admin-code"
                        className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em]"
                        style={{ color: "var(--text-secondary)" }}
                    >
                        Authenticator code
                    </label>
                    <div className="relative">
                        <KeyRound
                            size={15}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                            style={{ color: "var(--text-muted)" }}
                        />
                        <input
                            id="admin-code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="000000"
                            value={code}
                            onChange={(event) => onCodeChange(event.target.value, setCode)}
                            className="auth-input w-full rounded-xl border py-3 pl-10 pr-4 text-center font-mono text-lg font-bold tracking-[0.42em] outline-none transition focus:border-indigo-500"
                        />
                    </div>
                    <p
                        className="m-0 mt-1.5 text-[11px] font-medium"
                        style={{ color: "var(--text-muted)" }}
                    >
                        6-digit code from Microsoft Authenticator.
                    </p>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                    {loading ? "Verifying..." : "Sign in to admin"}
                </button>

                <button
                    type="button"
                    onClick={() => startSetup(false)}
                    disabled={setupBusy}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-[12px] font-bold transition hover:underline disabled:opacity-60"
                    style={{ color: "var(--text-muted)" }}
                >
                    {setupBusy && !setupOpen ? (
                        <Loader2 size={13} className="animate-spin" />
                    ) : (
                        <QrCode size={13} />
                    )}
                    Set up a new authenticator
                </button>
            </form>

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
