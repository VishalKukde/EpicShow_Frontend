"use client";

import { ShieldCheck } from "lucide-react";
import ProfilePageHeader from "../components/ProfilePageHeader";

import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { setToken } from "@/lib/tokenStore";
import { useThemeStore } from "@/store/themeStore";
import { useAuth } from "@/context/AuthContext";
import ActiveSessionsCard from "./components/ActiveSessionsCard";
import ChangePasswordModal from "./components/ChangePasswordModal";
import PasswordCard from "./components/PasswordCard";
import PasskeyCard from "./components/PasskeyCard";
import SecurityTipsGrid from "./components/SecurityTipsGrid";
import TwoFactorCard from "./components/TwoFactorCard";
import { securityTips } from "./data";

export default function SecurityPage() {
  const mode = useThemeStore((state) => state.mode);
  const dark = mode === "dark";
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState("");
  const [showLoginAgainPrompt, setShowLoginAgainPrompt] = useState(false);

  const handleChangePassword = async (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    setChangingPassword(true);
    setChangePasswordError("");

    try {
      await apiFetch("/api/auth/change-password", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      try {
        await apiFetch("/auth/logout", { method: "POST" });
      } catch {
        // Logout can fail if refresh token already invalidated.
      }

      setToken(null);
      setChangePasswordOpen(false);
      setShowLoginAgainPrompt(true);
    } catch (error) {
      setChangePasswordError(
        error instanceof Error ? error.message : "Failed to change password"
      );
    } finally {
      setChangingPassword(false);
    }
  };

  useEscapeKey(showLoginAgainPrompt, () => setShowLoginAgainPrompt(false));

  return (
    <div className="space-y-3 px-3 py-1 pb-4 select-none sm:px-4 lg:px-0">
      <ProfilePageHeader icon={ShieldCheck} title="Security Settings" subtitle="Manage passwords, active devices, and security tips." />
      <section className={`grid grid-cols-1 gap-4 ${isAdmin ? "lg:grid-cols-2" : ""}`}>
        <PasswordCard onChangePassword={() => setChangePasswordOpen(true)} />
        {/* Admin-only: the second factor guards the console, so it is not
            shown on customer accounts. */}
        <TwoFactorCard dark={dark} />
      </section>

      {/* Admins always need their authenticator code, so a passkey is not offered to them. */}
      {!isAdmin && <PasskeyCard dark={dark} />}

      <ActiveSessionsCard dark={dark} />
      <SecurityTipsGrid tips={securityTips} />

      <ChangePasswordModal
        open={changePasswordOpen}
        loading={changingPassword}
        error={changePasswordError}
        onClose={() => {
          if (!changingPassword) {
            setChangePasswordOpen(false);
            setChangePasswordError("");
          }
        }}
        onSubmit={handleChangePassword}
      />

      {showLoginAgainPrompt && (
        <div className={`fixed inset-0 z-[90] flex items-center justify-center px-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Password updated"
            className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${dark ? "border-white/10 bg-zinc-950" : "border-slate-200 bg-white"}`}
          >
            <h3 className={`text-lg font-semibold tracking-tight ${dark ? "text-zinc-50" : "text-slate-900"}`}>
              Password updated successfully
            </h3>
            <p className={`mt-1.5 text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              For security, please login again to continue.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLoginAgainPrompt(false)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold ${dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLoginAgainPrompt(false);
                  window.location.href = "/login";
                }}
                className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Login again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
