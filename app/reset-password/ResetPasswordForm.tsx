"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { KeyRound, Loader2, Lock } from "lucide-react";
import AuthShell, { AuthError } from "@/components/auth/AuthShell";
import AuthField, { PasswordStrength } from "@/components/auth/AuthField";
import styles from "@/components/auth/authExtras.module.css";
import { apiFetch } from "@/lib/api";

export default function ResetPasswordForm() {
    const token = useSearchParams().get("token") || "";
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setError(null);
            setLoading(true);
            const data = await apiFetch<{ message: string }>("/auth/reset-password", {
                method: "POST",
                publicRequest: true,
                notifyOnError: false,
                body: JSON.stringify({ token, password, confirmPassword }),
            });
            setNotice(data.message);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Request failed. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthShell
            title="Choose a new password"
            subtitle="You will be signed out on every device."
            footer={
                <>
                    <Link href="/login" className="auth-link font-bold hover:underline">
                        Back to sign in
                    </Link>
                    {!notice && (
                        <>
                            {" · "}
                            <Link href="/forgot-password" className="auth-link font-bold hover:underline">
                                Request a new link
                            </Link>
                        </>
                    )}
                </>
            }
        >
            {error && <AuthError message={error} />}

            {notice ? (
                <p role="status" className={styles.notice}>
                    {notice}
                </p>
            ) : !token ? (
                <p role="alert" className={styles.notice}>
                    This page needs the link from your reset email. Request a new one below.
                </p>
            ) : (
                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                    <div>
                        <AuthField
                            id="password"
                            label="New password"
                            type="password"
                            icon={Lock}
                            value={password}
                            onChange={setPassword}
                            placeholder="Create a password"
                            autoComplete="new-password"
                        />
                        <PasswordStrength password={password} />
                    </div>

                    <AuthField
                        id="confirmPassword"
                        label="Confirm password"
                        type="password"
                        icon={Lock}
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                        {loading ? "Saving..." : "Reset password"}
                    </button>
                </form>
            )}
        </AuthShell>
    );
}
