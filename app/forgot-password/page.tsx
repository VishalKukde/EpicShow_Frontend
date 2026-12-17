"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Loader2, Mail, Send } from "lucide-react";
import AuthShell, { AuthError } from "@/components/auth/AuthShell";
import AuthField from "@/components/auth/AuthField";
import styles from "@/components/auth/authExtras.module.css";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setError("Enter a valid email address.");
            return;
        }

        try {
            setError(null);
            setLoading(true);
            const data = await apiFetch<{ message: string }>("/auth/forgot-password", {
                method: "POST",
                publicRequest: true,
                notifyOnError: false,
                body: JSON.stringify({ email: trimmed }),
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
            title="Forgot your password?"
            subtitle="Enter the email you signed up with."
            footer={
                <>
                    Remembered it?{" "}
                    <Link href="/login" className="auth-link font-bold hover:underline">
                        Back to sign in
                    </Link>
                </>
            }
        >
            {error && <AuthError message={error} />}

            {notice ? (
                <p role="status" className={styles.notice}>
                    {notice}
                </p>
            ) : (
                <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                    <AuthField
                        id="email"
                        label="Email address"
                        type="email"
                        icon={Mail}
                        value={email}
                        onChange={setEmail}
                        placeholder="you@example.com"
                        autoComplete="email"
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                        {loading ? "Sending..." : "Send reset link"}
                    </button>
                </form>
            )}
        </AuthShell>
    );
}
