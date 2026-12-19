import { KeyRound } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

type PasswordCardProps = {
  onChangePassword: () => void;
};

export default function PasswordCard({ onChangePassword }: PasswordCardProps) {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <div
      className={`flex h-full flex-wrap items-center gap-3 rounded-3xl border p-5 ${
        dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
        }`}
      >
        <KeyRound className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className={`text-base font-semibold tracking-tight ${dark ? "text-zinc-50" : "text-slate-900"}`}>Password</h2>
        <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>Keep your account credentials updated</p>
      </div>
      <button
        type="button"
        onClick={onChangePassword}
        className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
      >
        Change Password
      </button>
    </div>
  );
}
