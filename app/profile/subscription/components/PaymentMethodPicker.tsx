import Link from "next/link";
import { motion } from "framer-motion";
import { Check, CreditCard, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import type { PaymentMethod } from "@/types/Auth";
import { formatRupees } from "../data";

const METHODS: { key: PaymentMethod; title: string; detail: string; Icon: LucideIcon }[] = [
  { key: "upi", title: "UPI", detail: "Google Pay, PhonePe, Paytm and others", Icon: Smartphone },
  { key: "card", title: "Credit or debit card", detail: "Visa, Mastercard, RuPay", Icon: CreditCard },
  { key: "wallet", title: "EpicShow wallet", detail: "", Icon: Wallet },
];

type PaymentMethodPickerProps = {
  method: PaymentMethod;
  hidden: Record<PaymentMethod, boolean>;
  walletBalance: number;
  amount: number;
  onChange: (method: PaymentMethod) => void;
};

export default function PaymentMethodPicker({ method, hidden, walletBalance, amount, onChange }: PaymentMethodPickerProps) {
  const walletShort = walletBalance < amount;

  return (
    <div role="radiogroup" aria-label="Payment method" className="space-y-2.5">
      {METHODS.filter(({ key }) => !hidden[key]).map(({ key, title, detail, Icon }) => {
        const disabled = key === "wallet" && walletShort;
        const selected = method === key && !disabled;

        return (
          <div key={key}>
            <label
              className={`relative flex items-center gap-4 rounded-2xl px-4 py-4 ring-1 ring-inset ring-slate-200 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo-500 dark:ring-zinc-700 ${
                disabled ? "cursor-not-allowed" : "cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-800/60"
              }`}
            >
              <input
                type="radio"
                name="payment-method"
                value={key}
                checked={selected}
                disabled={disabled}
                onChange={() => onChange(key)}
                className="sr-only"
              />
              {selected && (
                <motion.span
                  aria-hidden
                  layoutId="payment-method-highlight"
                  className="absolute inset-0 bg-indigo-50 ring-2 ring-inset ring-indigo-600 dark:bg-indigo-500/12 dark:ring-indigo-400"
                  style={{ borderRadius: 16 }}
                  transition={{ type: "spring", stiffness: 420, damping: 38 }}
                />
              )}
              <Icon
                aria-hidden
                strokeWidth={1.8}
                className={`relative h-5 w-5 shrink-0 ${
                  disabled ? "text-slate-400 dark:text-zinc-500" : "text-indigo-600 dark:text-indigo-300"
                }`}
              />
              <span className="relative min-w-0 flex-1">
                <span
                  className={`block text-[15px] font-semibold ${
                    disabled ? "text-slate-500 dark:text-zinc-400" : "text-slate-900 dark:text-white"
                  }`}
                >
                  {title}
                </span>
                <span className="mt-0.5 block text-[13px] text-slate-500 dark:text-zinc-400">
                  {key === "wallet"
                    ? `Balance ${formatRupees(walletBalance)}${disabled ? ", not enough for this plan" : ""}`
                    : detail}
                </span>
              </span>
              <span
                aria-hidden
                className={`relative grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                  selected ? "bg-indigo-600 text-white" : "ring-1 ring-inset ring-slate-300 dark:ring-zinc-600"
                }`}
              >
                {selected && <Check className="h-3 w-3" strokeWidth={3.5} />}
              </span>
            </label>
            {disabled && (
              <Link
                href="/profile/wallet"
                className="mt-2 inline-block px-4 text-[13px] font-semibold text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-300"
              >
                Add money to wallet
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
