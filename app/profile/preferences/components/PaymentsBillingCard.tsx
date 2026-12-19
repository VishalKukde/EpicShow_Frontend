import { CreditCard } from "lucide-react";
import type { PaymentMethod } from "./PreferenceTypes";
import { ComingSoonChip } from "./ComingSoonChip";

type PaymentsBillingCardProps = {
  dark: boolean;
  isPro: boolean;
  preferredPaymentMethod: PaymentMethod;
  setPreferredPaymentMethod: (method: PaymentMethod) => void;
  disabledPaymentMethods: Record<PaymentMethod, boolean>;
};

export function PaymentsBillingCard({
  dark,
  isPro,
  preferredPaymentMethod,
  setPreferredPaymentMethod,
  disabledPaymentMethods,
}: PaymentsBillingCardProps) {
  return (
    <article
      className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
              dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
            }`}
          >
            <CreditCard className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Payments Preferences</h2>
            <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              Keep checkout preferences ready for faster payments.
            </p>
          </div>
        </div>
        <ComingSoonChip dark={dark} label={isPro ? "Pro" : "Pro only"} />
      </div>

      <div className="mt-4">
        <p className={`mb-2 text-[11px] font-semibold ${dark ? "text-zinc-400" : "text-slate-500"}`}>
          Preferred Payment Method
        </p>
        <div className={`flex gap-1 rounded-2xl border p-1 ${dark ? "border-white/10" : "border-slate-200"}`}>
          {(["upi", "card", "wallet"] as const).map((method) => {
            const isDisabled = disabledPaymentMethods[method];
            const selected = preferredPaymentMethod === method;

            return (
              <button
                key={method}
                type="button"
                disabled={isDisabled || !isPro}
                onClick={() => setPreferredPaymentMethod(method)}
                className={`flex-1 rounded-xl px-2 py-2 text-xs font-semibold uppercase transition ${
                  isDisabled || !isPro
                    ? `cursor-not-allowed opacity-50 ${selected ? "bg-indigo-600 text-white" : dark ? "text-zinc-500" : "text-slate-400"}`
                    : selected
                      ? "cursor-pointer bg-indigo-600 text-white"
                      : dark
                        ? "cursor-pointer text-zinc-300 hover:bg-white/8"
                        : "cursor-pointer text-slate-600 hover:bg-slate-100"
                }`}
                title={isDisabled ? "Enable this method from Manage Payment first" : undefined}
              >
                {method}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
