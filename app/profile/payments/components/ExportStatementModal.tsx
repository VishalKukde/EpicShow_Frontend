"use client";

import { useEffect } from "react";
import { Download, FileSpreadsheet, Wallet, Sparkles, Ticket } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

export type StatementType = "wallet" | "reward" | "booking";

type ExportStatementModalProps = {
  open: boolean;
  selectedType: StatementType;
  downloading: boolean;
  error: string;
  onClose: () => void;
  onSelectType: (type: StatementType) => void;
  onConfirm: () => void;
};

const OPTIONS: Array<{
  type: StatementType;
  title: string;
  subtitle: string;
  icon: typeof Wallet;
}> = [
  {
    type: "wallet",
    title: "Wallet Transactions",
    subtitle: "Wallet top-ups, debits and balance movement",
    icon: Wallet,
  },
  {
    type: "reward",
    title: "Reward Transactions",
    subtitle: "Reward earned and redeemed points history",
    icon: Sparkles,
  },
  {
    type: "booking",
    title: "Booking Transaction Payments",
    subtitle: "Booking payment records",
    icon: Ticket,
  },
];

export default function ExportStatementModal({
  open,
  selectedType,
  downloading,
  error,
  onClose,
  onSelectType,
  onConfirm,
}: ExportStatementModalProps) {
  const mode = useThemeStore((state) => state.mode);
  const dark = mode === "dark";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center px-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export statement"
        className={`max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border shadow-2xl ${
          dark ? "border-white/10 bg-zinc-950 text-zinc-50" : "border-slate-200 bg-white text-slate-900"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`border-b px-6 py-5 ${dark ? "border-white/10" : "border-slate-100"}`}>
          <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${dark ? "text-indigo-300" : "text-indigo-600"}`}>
            Export Statement
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight">Download Excel Statement</h3>
          <p className={`mt-1 text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
            Choose one statement type. You can export one statement per day.
          </p>
        </div>

        <div className="space-y-2.5 px-6 py-5">
          {OPTIONS.map((option) => {
            const selected = selectedType === option.type;
            return (
              <button
                key={option.type}
                type="button"
                onClick={() => onSelectType(option.type)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition ${
                  selected
                    ? dark
                      ? "border-indigo-500/60 bg-indigo-500/10"
                      : "border-indigo-400 bg-indigo-50"
                    : dark
                      ? "border-white/10 bg-zinc-900/50 hover:border-white/20"
                      : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    selected
                      ? dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
                      : dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <option.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{option.title}</span>
                  <span className={`block truncate text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                    {option.subtitle}
                  </span>
                </span>
                <span
                  className={`ml-auto h-4 w-4 shrink-0 rounded-full border ${
                    selected
                      ? "border-indigo-500 bg-indigo-500"
                      : dark
                        ? "border-zinc-600"
                        : "border-slate-300"
                  }`}
                />
              </button>
            );
          })}

          {error ? (
            <div className={`rounded-xl px-3 py-2 text-xs ${dark ? "bg-rose-500/15 text-rose-300" : "bg-rose-50 text-rose-700"}`}>
              {error}
            </div>
          ) : null}
        </div>

        <div className={`flex items-center justify-between border-t px-6 py-4 ${dark ? "border-white/10" : "border-slate-100"}`}>
          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold ${dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={downloading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {downloading ? (
              <>
                <FileSpreadsheet className="h-3.5 w-3.5 animate-pulse" />
                Preparing...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Download Excel
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
