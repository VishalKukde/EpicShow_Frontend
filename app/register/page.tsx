"use client";

import { useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import authStyles from "@/components/auth/authExtras.module.css";
import { useRouter } from "next/navigation";
import { Check, Loader2, Lock, Mail, User, UserPlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AuthShell, { AuthError } from "@/components/auth/AuthShell";
import AuthField, { PasswordStrength } from "@/components/auth/AuthField";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const noopSubscribe = () => () => {};

/** The invite code from /register?code=..., if any. The server decides if it is valid. */
const readInviteCode = () =>
  (new URLSearchParams(window.location.search).get("code") || "")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 20)
    .toUpperCase();

export default function RegisterPage() {
  const router = useRouter();
  const inviteCode = useSyncExternalStore(noopSubscribe, readInviteCode, () => "");
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const validateForm = () => {
    const nextErrors: FieldErrors = {};

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      nextErrors.name = "Name is required.";
    } else if (trimmedName.length < 2) {
      nextErrors.name = "Name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    } else if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(nextErrors);
    return { valid: Object.keys(nextErrors).length === 0 };
  };

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!validateForm().valid) return;

    setLoading(true);
    try {
      await register(name.trim(), email.trim().toLowerCase(), password, inviteCode || undefined);
      router.push("/login");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Registration failed. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  /** Clears a field's error as soon as the customer starts correcting it. */
  const bind = (field: keyof FieldErrors, setter: (value: string) => void) => (value: string) => {
    setter(value);
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const passwordsMatch = Boolean(confirmPassword) && confirmPassword === password;

  return (
    <AuthShell
      title="Create your account"
      subtitle="Book movies, matches, gaming events and trains in one place."
      footer={
        <>
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="auth-link cursor-pointer font-bold hover:underline"
          >
            Sign in
          </button>
        </>
      }
    >
      {error && <AuthError message={error} />}

      {inviteCode && (
        <p className={`${authStyles.notice} ${authStyles.inviteNotice}`}>
          Signing up with invite code {inviteCode}.
        </p>
      )}

      <form className="space-y-4" onSubmit={handleRegister} noValidate>
        <AuthField
          id="name"
          label="Full name"
          icon={User}
          value={name}
          onChange={bind("name", setName)}
          placeholder="Your name"
          autoComplete="name"
          error={fieldErrors.name}
        />

        <AuthField
          id="email"
          label="Email address"
          type="email"
          icon={Mail}
          value={email}
          onChange={bind("email", setEmail)}
          placeholder="you@example.com"
          autoComplete="email"
          error={fieldErrors.email}
        />

        <div>
          <AuthField
            id="password"
            label="Password"
            type="password"
            icon={Lock}
            value={password}
            onChange={bind("password", setPassword)}
            placeholder="Create a password"
            autoComplete="new-password"
            error={fieldErrors.password}
          />
          <PasswordStrength password={password} />
        </div>

        <div>
          <AuthField
            id="confirmPassword"
            label="Confirm password"
            type="password"
            icon={Lock}
            value={confirmPassword}
            onChange={bind("confirmPassword", setConfirmPassword)}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
          />
          {passwordsMatch && !fieldErrors.confirmPassword && (
            <p className="m-0 mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
              <Check size={12} />
              Passwords match
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="auth-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
