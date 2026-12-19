"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

type ChangePasswordModalProps = {
  open: boolean;
  loading: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
};

export default function ChangePasswordModal({
  open,
  loading,
  error,
  onClose,
  onSubmit,
}: ChangePasswordModalProps) {
  const dark = useThemeStore((s) => s.mode === "dark");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [validationError, setValidationError] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const closeModal = useCallback(() => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setValidationError("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open && !loading) {
        closeModal();
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [open, loading, closeModal]);

  const passwordStrengthError = useMemo(() => {
    if (!newPassword) return "";
    // const strongPasswordPattern =
    //   /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
    // if (!strongPasswordPattern.test(newPassword)) {
    //   return "Use 8+ chars with uppercase, lowercase, number, and special character.";
    // }
    return "";
  }, [newPassword]);

  if (!open) return null;

  const handleSubmit = async () => {
    setValidationError("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      setValidationError("All fields are required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setValidationError("New password and confirm password must match.");
      return;
    }
    if (passwordStrengthError) {
      setValidationError(passwordStrengthError);
      return;
    }

    await onSubmit({ currentPassword, newPassword, confirmPassword });
  };

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const inputCls = `w-full rounded-xl border px-3 py-2.5 pr-10 text-sm outline-none transition focus:border-indigo-500 ${
    dark
      ? "border-white/10 bg-zinc-900/60 text-zinc-50"
      : "border-slate-200 bg-white text-slate-900"
  }`;
  const eyeCls = `absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1.5 ${
    dark ? "text-zinc-400 hover:bg-white/8" : "text-slate-500 hover:bg-slate-100"
  }`;
  const labelCls = `mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] ${muted}`;

  return (
    <div
      className={`fixed inset-0 z-[80] flex items-center justify-center px-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}
      onClick={() => {
        if (!loading) closeModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Change password"
        className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border shadow-2xl ${
          dark ? "border-white/10 bg-zinc-950" : "border-slate-200 bg-white"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`border-b px-5 py-4 ${dark ? "border-white/10" : "border-slate-100"}`}>
          <h3 className={`text-lg font-semibold tracking-tight ${strong}`}>Change Password</h3>
          <p className={`mt-1 text-xs ${muted}`}>
            After changing password, you will be logged out from all devices.
          </p>
        </div>

        <div className="space-y-3.5 px-5 py-4">
          <label className="block">
            <span className={labelCls}>Current Password</span>
            <div className="relative">
              <input
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                className={eyeCls}
              >
                {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
          <label className="block">
            <span className={labelCls}>New Password</span>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className={eyeCls}
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
          <label className="block">
            <span className={labelCls}>Confirm Password</span>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className={eyeCls}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {(validationError || error) && (
            <p className={`rounded-xl px-3 py-2 text-xs ${dark ? "bg-rose-500/15 text-rose-300" : "bg-rose-50 text-rose-700"}`}>
              {validationError || error}
            </p>
          )}
        </div>

        <div className={`flex items-center justify-end gap-2 border-t px-5 py-4 ${dark ? "border-white/10" : "border-slate-100"}`}>
          <button
            type="button"
            disabled={loading}
            onClick={closeModal}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60 ${dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleSubmit}
            className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </div>
      </div>
    </div>
  );
}
