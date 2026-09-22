"use client";

import { useState } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";

type AuthFieldProps = {
    id: string;
    label: string;
    type?: "text" | "email" | "password";
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    icon: LucideIcon;
    error?: string;
    autoComplete?: string;
};

/**
 * Labelled input with a leading icon and inline error.
 *
 * The fields used to be bare placeholder-only inputs — once you typed, nothing
 * told you what the box was for.
 */
export default function AuthField({
    id,
    label,
    type = "text",
    value,
    onChange,
    placeholder,
    icon: Icon,
    error,
    autoComplete,
}: AuthFieldProps) {
    const [revealed, setRevealed] = useState(false);
    const isPassword = type === "password";
    const inputType = isPassword && revealed ? "text" : type;

    return (
        <div>
            <label
                htmlFor={id}
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em]"
                style={{ color: "var(--text-secondary)" }}
            >
                {label}
            </label>

            <div className="relative">
                <Icon
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                />

                <input
                    id={id}
                    type={inputType}
                    value={value}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    onChange={(event) => onChange(event.target.value)}
                    className={`auth-input w-full rounded-xl border py-3 pl-10 text-sm font-medium outline-none transition focus:border-indigo-500 ${isPassword ? "pr-11" : "pr-4"
                        } ${error ? "border-rose-400" : ""}`}
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setRevealed((prev) => !prev)}
                        aria-label={revealed ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 transition hover:opacity-70"
                        style={{ color: "var(--text-muted)" }}
                    >
                        {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                )}
            </div>

            {error && (
                <p id={`${id}-error`} className="auth-error-text m-0 mt-1.5 text-[11px] font-semibold">
                    {error}
                </p>
            )}
        </div>
    );
}

/** Four-step strength meter, shown while a new password is being typed. */
export function PasswordStrength({ password }: { password: string }) {
    if (!password) return null;

    const checks = [
        password.length >= 8,
        /[A-Z]/.test(password),
        /[0-9]/.test(password),
        /[^A-Za-z0-9]/.test(password),
    ];
    const score = checks.filter(Boolean).length;

    // Index 0 is reserved for genuinely-invalid input. A password that clears
    // the 6-character minimum is at least "Weak", never "Too short".
    const level = password.length < 6 ? 0 : Math.max(1, score);

    const meta = [
        { label: "Too short", color: "bg-rose-500", text: "text-rose-500" },
        { label: "Weak", color: "bg-rose-500", text: "text-rose-500" },
        { label: "Fair", color: "bg-amber-500", text: "text-amber-500" },
        { label: "Good", color: "bg-sky-500", text: "text-sky-500" },
        { label: "Strong", color: "bg-emerald-500", text: "text-emerald-500" },
    ][level];

    return (
        <div className="mt-2">
            <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3].map((step) => (
                    <span
                        key={step}
                        className={`h-1 flex-1 rounded-full transition-colors ${step < level ? meta.color : "bg-slate-200 dark:bg-slate-700"
                            }`}
                    />
                ))}
                <span className={`ml-1 text-[10px] font-bold ${meta.text}`}>{meta.label}</span>
            </div>
            <p className="m-0 mt-1 text-[10.5px] font-medium" style={{ color: "var(--text-muted)" }}>
                Use 8+ characters with a capital, a number and a symbol.
            </p>
        </div>
    );
}
