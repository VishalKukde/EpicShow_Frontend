"use client";

import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Check, Loader2, QrCode, ShieldCheck, ShieldOff, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

type SetupPayload = {
    qrDataUrl: string;
    manualKey: string;
    account: string;
};

type Step = "idle" | "password" | "scan" | "done" | "disable";

const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 6);

/**
 * Two-factor authentication for the admin console.
 *
 * Only rendered for admins — the second factor guards `/admin`, so it has no
 * meaning on a customer account. Both enabling and disabling ask for the
 * password again: an unlocked browser should not be enough to change how the
 * console is protected.
 */
export default function TwoFactorCard({ dark }: { dark: boolean }) {
    const { user } = useAuth();
    const isAdmin = user?.role === "admin";

    const [enabled, setEnabled] = useState(false);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState<Step>("idle");

    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [setupData, setSetupData] = useState<SetupPayload | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const loadStatus = useCallback(async () => {
        if (!isAdmin) return;

        try {
            const data = await apiFetch("/auth/admin/totp/status", { notifyOnError: false });
            setEnabled(Boolean(data?.enabled));
        } catch {
            // A failed read should not imply "off" loudly — leave the card quiet.
        } finally {
            setLoading(false);
        }
    }, [isAdmin]);

    useEffect(() => {
        loadStatus();
    }, [loadStatus]);

    const close = () => {
        setStep("idle");
        setPassword("");
        setCode("");
        setSetupData(null);
        setError("");
    };

    useEscapeKey(step !== "idle" && !busy, close);

    if (!isAdmin) return null;

    async function beginSetup() {
        if (!password) {
            setError("Enter your password to continue.");
            return;
        }

        setBusy(true);
        setError("");

        try {
            const data = await apiFetch("/auth/admin/totp/setup", {
                method: "POST",
                notifyOnError: false,
                body: JSON.stringify({ email: user?.email, password }),
            });
            setSetupData(data);
            setCode("");
            setStep("scan");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not start setup.");
        } finally {
            setBusy(false);
        }
    }

    async function confirmSetup() {
        if (code.length !== 6) {
            setError("Enter the 6-digit code from your authenticator.");
            return;
        }

        setBusy(true);
        setError("");

        try {
            await apiFetch("/auth/admin/totp/activate", {
                method: "POST",
                notifyOnError: false,
                body: JSON.stringify({ email: user?.email, password, token: code }),
            });
            setEnabled(true);
            setStep("done");
        } catch (err) {
            setError(err instanceof Error ? err.message : "That code was not accepted.");
        } finally {
            setBusy(false);
        }
    }

    async function confirmDisable() {
        if (!password || code.length !== 6) {
            setError("Enter your password and a current 6-digit code.");
            return;
        }

        setBusy(true);
        setError("");

        try {
            await apiFetch("/auth/admin/totp/disable", {
                method: "POST",
                notifyOnError: false,
                body: JSON.stringify({ password, token: code }),
            });
            setEnabled(false);
            close();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not disable two-factor.");
        } finally {
            setBusy(false);
        }
    }

    const inputClass = `w-full rounded-xl border px-3 py-2.5 text-sm font-semibold outline-none transition focus:border-indigo-500 ${dark
        ? "border-zinc-700 bg-zinc-900 text-white placeholder:text-zinc-500"
        : "border-gray-200 bg-white text-slate-900 placeholder:text-slate-400"
        }`;

    const codeClass = `${inputClass} text-center font-mono text-lg tracking-[0.4em]`;

    return (
        <>
            <div
                className={`rounded-2xl border p-5 shadow-sm ${dark ? "border-zinc-800 bg-[#18181b]" : "border-gray-200 bg-white"
                    } dark:bg-[#18181b] dark:border-zinc-800`}
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className={`text-lg font-bold ${dark ? "text-white" : "text-gray-900"} dark:text-white`}>
                                Two-Factor Authentication
                            </h2>
                            <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-500">
                                Admin
                            </span>
                        </div>
                        <p className={`text-sm ${dark ? "text-zinc-400" : "text-gray-500"} dark:text-zinc-400`}>
                            Require an authenticator code when signing in to the admin console.
                        </p>
                        <p
                            className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold ${enabled ? "text-emerald-500" : dark ? "text-zinc-500" : "text-slate-400"
                                }`}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    Checking...
                                </>
                            ) : enabled ? (
                                <>
                                    <Check className="h-3.5 w-3.5" />
                                    Enabled — Microsoft Authenticator
                                </>
                            ) : (
                                <>
                                    <ShieldOff className="h-3.5 w-3.5" />
                                    Not enabled
                                </>
                            )}
                        </p>
                    </div>

                    <ShieldCheck
                        className={`h-9 w-9 shrink-0 ${enabled ? "text-emerald-500" : dark ? "text-zinc-600" : "text-slate-300"}`}
                    />
                </div>

                <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                        setError("");
                        setPassword("");
                        setCode("");
                        setStep(enabled ? "disable" : "password");
                    }}
                    className={`mt-4 w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:opacity-50 ${enabled
                        ? dark
                            ? "border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                            : "border border-gray-200 bg-gray-50 text-slate-700 hover:bg-gray-100"
                        : "border border-emerald-700 bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                >
                    {enabled ? "Disable 2FA" : "Enable 2FA"}
                </button>
            </div>

            {step !== "idle" && (
                <div
                    className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm"
                    onClick={() => !busy && close()}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Two-factor authentication"
                        onClick={(e) => e.stopPropagation()}
                        className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${dark ? "border-zinc-800 bg-[#18181b]" : "border-gray-200 bg-white"
                            }`}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <h3 className={`m-0 text-sm font-black ${dark ? "text-white" : "text-slate-900"}`}>
                                {step === "password" && "Confirm your password"}
                                {step === "scan" && "Scan with Microsoft Authenticator"}
                                {step === "done" && "Two-factor is on"}
                                {step === "disable" && "Disable two-factor"}
                            </h3>
                            <button
                                type="button"
                                onClick={close}
                                aria-label="Close"
                                className={`cursor-pointer rounded-lg p-1 ${dark ? "text-zinc-500" : "text-slate-400"}`}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Step 1 — password */}
                        {step === "password" && (
                            <div className="mt-4 space-y-3">
                                <p className={`m-0 text-xs font-medium ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                                    Re-enter your password before setting up an authenticator.
                                </p>
                                <input
                                    autoFocus
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && beginSetup()}
                                    placeholder="Your password"
                                    className={inputClass}
                                />
                                {error && <p className="m-0 text-[11px] font-bold text-rose-500">{error}</p>}
                                <button
                                    type="button"
                                    onClick={beginSetup}
                                    disabled={busy}
                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    {busy ? <Loader2 size={13} className="animate-spin" /> : <QrCode size={13} />}
                                    Continue
                                </button>
                            </div>
                        )}

                        {/* Step 2 — scan and confirm */}
                        {step === "scan" && setupData && (
                            <div className="mt-4 space-y-3">
                                <div className="mx-auto w-fit rounded-xl bg-white p-2.5">
                                    <Image
                                        src={setupData.qrDataUrl}
                                        alt="Authenticator QR code"
                                        width={190}
                                        height={190}
                                        unoptimized
                                    />
                                </div>

                                <div className={`rounded-xl p-2.5 ${dark ? "bg-zinc-900" : "bg-gray-50"}`}>
                                    <p className={`m-0 text-[10px] font-black uppercase tracking-wider ${dark ? "text-zinc-500" : "text-slate-500"}`}>
                                        Or enter this key manually
                                    </p>
                                    <p className={`m-0 mt-1 break-all font-mono text-[11px] font-bold ${dark ? "text-zinc-200" : "text-slate-800"}`}>
                                        {setupData.manualKey}
                                    </p>
                                </div>

                                <input
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    value={code}
                                    onChange={(e) => setCode(digitsOnly(e.target.value))}
                                    onKeyDown={(e) => e.key === "Enter" && confirmSetup()}
                                    placeholder="000000"
                                    className={codeClass}
                                />
                                {error && <p className="m-0 text-[11px] font-bold text-rose-500">{error}</p>}
                                <button
                                    type="button"
                                    onClick={confirmSetup}
                                    disabled={busy}
                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    {busy && <Loader2 size={13} className="animate-spin" />}
                                    Turn on 2FA
                                </button>
                            </div>
                        )}

                        {/* Done */}
                        {step === "done" && (
                            <div className="mt-4 text-center">
                                <ShieldCheck size={34} className="mx-auto text-emerald-500" />
                                <p className={`m-0 mt-3 text-sm font-bold ${dark ? "text-white" : "text-slate-900"}`}>
                                    Admin sign-in now needs a code
                                </p>
                                <p className={`m-0 mt-1 text-xs font-medium ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                                    Keep your authenticator safe — without it you cannot reach the console.
                                </p>
                                <button
                                    type="button"
                                    onClick={close}
                                    className="mt-5 w-full cursor-pointer rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-700"
                                >
                                    Done
                                </button>
                            </div>
                        )}

                        {/* Disable */}
                        {step === "disable" && (
                            <div className="mt-4 space-y-3">
                                <p className={`m-0 text-xs font-medium ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                                    Your password and a current code are both required — turning the second
                                    factor off should be no easier than using it.
                                </p>
                                <input
                                    autoFocus
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Your password"
                                    className={inputClass}
                                />
                                <input
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    value={code}
                                    onChange={(e) => setCode(digitsOnly(e.target.value))}
                                    onKeyDown={(e) => e.key === "Enter" && confirmDisable()}
                                    placeholder="000000"
                                    className={codeClass}
                                />
                                {error && <p className="m-0 text-[11px] font-bold text-rose-500">{error}</p>}
                                <button
                                    type="button"
                                    onClick={confirmDisable}
                                    disabled={busy}
                                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-black text-white hover:bg-rose-700 disabled:opacity-60"
                                >
                                    {busy && <Loader2 size={13} className="animate-spin" />}
                                    Disable 2FA
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
