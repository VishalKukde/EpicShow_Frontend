"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Lock, LogIn, Mail, ShieldCheck, User } from "lucide-react";
import AuthShell, { AuthError } from "@/components/auth/AuthShell";
import AuthField from "@/components/auth/AuthField";
import AdminLoginForm from "@/components/auth/AdminLoginForm";
import authStyles from "@/components/auth/authExtras.module.css";
import Link from "next/link";

type LoginTab = "customer" | "admin";

const DEMO_ACCOUNT = { email: "demo@gmail.com", password: "Demo$$123456" };

/** Accept only paths on this site: "/x", never "//host", "/\\host" or a full URL. */
function safeRedirect(path: string | null) {
    return path && /^\/(?![/\\])/.test(path) && !/[\t\r\n]/.test(path) ? path : "/";
}

export default function LoginPage() {
    return (
        <Suspense
            fallback={<div className="min-h-screen" style={{ background: "var(--auth-page-bg)" }} />}
        >
            <LoginPageContent />
        </Suspense>
    );
}

function LoginPageContent() {
    const { login } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [tab, setTab] = useState<LoginTab>("customer");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const redirectPath = searchParams.get("redirect");

    async function signIn(email: string, password: string) {
        const trimmedEmail = email.trim();

        if (!trimmedEmail || !password) {
            setError("Please enter both email and password.");
            return;
        }

        try {
            setError(null);
            setLoading(true);
            await login(trimmedEmail, password, rememberMe);
            router.replace(safeRedirect(redirectPath));
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Login failed. Please try again.";
            setError(message);
        } finally {
            setLoading(false);
        }
    }

    function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        void signIn(email, password);
    }

    const isAdmin = tab === "admin";

    return (
        <AuthShell
            title={isAdmin ? "Admin sign-in" : "Welcome back"}
            subtitle={
                isAdmin
                    ? "Password and an authenticator code are both required."
                    : "Sign in to manage your bookings and tickets."
            }
            footer={
                isAdmin ? (
                    <>Console access is limited to EpicShow staff accounts.</>
                ) : (
                    <>
                        Don&rsquo;t have an account?{" "}
                        <button
                            type="button"
                            onClick={() => router.push("/register")}
                            className="auth-link cursor-pointer font-bold hover:underline"
                        >
                            Create one
                        </button>
                    </>
                )
            }
        >
            <LoginTabs active={tab} onChange={setTab} />

            {isAdmin ? <AdminLoginForm /> : (
            <>
            {error && <AuthError message={error} />}

            <form className="space-y-4" onSubmit={handleLogin} noValidate>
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

                <AuthField
                    id="password"
                    label="Password"
                    type="password"
                    icon={Lock}
                    value={password}
                    onChange={setPassword}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                />

                <div className={authStyles.row}>
                    <label
                        className="flex w-fit cursor-pointer items-center gap-2 text-[13px] font-medium"
                        style={{ color: "var(--text-secondary)" }}
                    >
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(event) => setRememberMe(event.target.checked)}
                            className="h-4 w-4 cursor-pointer rounded accent-indigo-600"
                        />
                        Keep me signed in
                    </label>
                    <Link href="/forgot-password" className={`auth-link ${authStyles.forgot}`}>
                        Forgot password?
                    </Link>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
                    {loading ? "Signing in..." : "Sign in"}
                </button>

                <button
                    type="button"
                    disabled={loading}
                    onClick={() => void signIn(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password)}
                    className="auth-demo-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <User size={16} />
                    Use demo account
                </button>
            </form>
            </>
            )}
        </AuthShell>
    );
}

/** Segmented switch between the customer and admin sign-in forms. */
function LoginTabs({
    active,
    onChange,
}: {
    active: LoginTab;
    onChange: (tab: LoginTab) => void;
}) {
    const tabs: { key: LoginTab; label: string; icon: typeof User }[] = [
        { key: "customer", label: "Login", icon: User },
        { key: "admin", label: "Login as Admin", icon: ShieldCheck },
    ];

    return (
        <div
            className="mb-5 grid grid-cols-2 gap-1 rounded-xl p-1"
            style={{ background: "var(--auth-tab-track, rgba(120,130,160,0.12))" }}
            role="tablist"
        >
            {tabs.map(({ key, label, icon: Icon }) => {
                const selected = active === key;

                return (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChange(key)}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-[12.5px] font-bold transition ${selected ? "shadow-sm" : "hover:opacity-80"
                            }`}
                        style={
                            selected
                                ? { background: "var(--auth-card-bg, #fff)", color: "var(--text-primary)" }
                                : { color: "var(--text-muted)" }
                        }
                    >
                        <Icon size={14} />
                        {label}
                    </button>
                );
            })}
        </div>
    );
}
