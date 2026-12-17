"use client";

import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { setToken } from "@/lib/tokenStore";
import { useThemeStore } from "@/store/themeStore";
import { useAuth } from "@/context/AuthContext";
import ActiveSessionsCard from "./components/ActiveSessionsCard";
import ChangePasswordModal from "./components/ChangePasswordModal";
import PasswordCard from "./components/PasswordCard";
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
    <div className="space-y-5 px-3 py-2 pb-6 select-none sm:px-4 lg:px-0">
      {/* Admin-Style Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-b pb-4 border-slate-200 dark:border-zinc-800">
        <div>
          <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${dark ? "text-zinc-50" : "text-slate-900"} dark:text-white`}>
            Security Settings
          </h1>
          <p className={`text-xs font-medium mt-0.5 ${dark ? "text-zinc-400" : "text-slate-500"} dark:text-zinc-400`}>
            Manage passwords, active devices, and security tips.
          </p>
        </div>
      </div>

      <section className={`grid grid-cols-1 gap-4 ${isAdmin ? "lg:grid-cols-2" : ""}`}>
        <PasswordCard onChangePassword={() => setChangePasswordOpen(true)} />
        {/* Admin-only: the second factor guards the console, so it is not
            shown on customer accounts. */}
        <TwoFactorCard dark={dark} />
      </section>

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
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 px-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">
              Password updated successfully
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              For security, please login again to continue.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLoginAgainPrompt(false)}
                role="dialog"
                aria-modal="true"
                aria-label="Password updated"
                className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLoginAgainPrompt(false);
                  window.location.href = "/login";
                }}
                className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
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
