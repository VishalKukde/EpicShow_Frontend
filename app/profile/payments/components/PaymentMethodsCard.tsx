import { useState } from "react";
import { CreditCard } from "lucide-react";
import type { SavedMethod } from "../types";
import { useThemeStore } from "@/store/themeStore";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/lib/toast";
import { getDisabledPaymentMethods, persistPaymentPreferences } from "@/lib/paymentPreferences";

type PaymentMethodsCardProps = {
  methods: SavedMethod[];
};

export default function PaymentMethodsCard({ methods }: PaymentMethodsCardProps) {
  const { user, updateUser } = useAuth();
  const dark = useThemeStore((state) => state.mode === "dark");
  const [savingMethod, setSavingMethod] = useState<string | null>(null);
  const disabledMethods = getDisabledPaymentMethods(user);
  const preferredMethod = user?.preferences?.payment?.preferredMethod;

  const handleToggle = async (method: SavedMethod) => {
    if (savingMethod) return;

    const nextDisabled = !disabledMethods[method.method];
    if (nextDisabled && preferredMethod === method.method) {
      toast.error("You cannot disable your preferred payment method. Choose another preferred method first.");
      return;
    }

    setSavingMethod(method.method);
    try {
      await persistPaymentPreferences({
        preferences: { disabledMethods: { [method.method]: nextDisabled } },
        updateUser,
      });
      toast.success(`${method.label} ${nextDisabled ? "disabled" : "enabled"}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update payment method");
    } finally {
      setSavingMethod(null);
    }
  };

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div
      className={`rounded-3xl border p-5 ${
        dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
      }`}
    >
      <h2 className={`text-base font-semibold tracking-tight ${strong}`}>Payment Methods</h2>
      <p className={`mt-0.5 text-xs ${muted}`}>Turn a method off to hide it at checkout.</p>

      <div className={`mt-2 divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
        {methods.map((method) => {
          const enabled = !disabledMethods[method.method];
          const isPreferred = preferredMethod === method.method;
          const busy = savingMethod === method.method;

          return (
            <div key={method.label} className="flex items-center justify-between gap-3 py-3">
              <div className={`flex min-w-0 items-center gap-3 transition ${enabled ? "" : "opacity-60"}`}>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
                  }`}
                >
                  <CreditCard className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-medium ${strong}`}>{method.label}</p>
                  <p className={`text-[11px] ${muted}`}>
                    {isPreferred ? "Preferred · always on" : enabled ? "Enabled" : "Disabled"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={`${enabled ? "Disable" : "Enable"} ${method.label}`}
                disabled={busy || (isPreferred && enabled)}
                onClick={() => void handleToggle(method)}
                title={isPreferred && enabled ? "Preferred methods must stay enabled" : undefined}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition disabled:cursor-not-allowed ${
                  busy ? "opacity-60" : isPreferred && enabled ? "opacity-70" : ""
                } ${enabled ? "bg-indigo-600" : dark ? "bg-zinc-700" : "bg-slate-300"}`}
              >
                <span
                  style={{ background: "#ffffff" }}
                  className={`inline-block h-4.5 w-4.5 rounded-full shadow transition-transform ${
                    enabled ? "translate-x-[22px]" : "translate-x-[3px]"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
