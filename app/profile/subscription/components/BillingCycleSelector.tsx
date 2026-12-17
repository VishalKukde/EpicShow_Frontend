import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { formatRupees, proPrices } from "../data";
import type { BillingCycle } from "../types";

const CYCLES: { key: BillingCycle; name: string }[] = [
  { key: "monthly", name: "Monthly" },
  { key: "quarterly", name: "Quarterly" },
  { key: "yearly", name: "Yearly" },
];

type BillingCycleSelectorProps = {
  cycle: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
};

/** Three plan lengths as radio rows, with one highlight that glides between them. */
export default function BillingCycleSelector({ cycle, onChange }: BillingCycleSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Plan length" className="space-y-2.5">
      {CYCLES.map(({ key, name }) => {
        const { amount, months } = proPrices[key];
        const selected = cycle === key;
        const perMonth = Math.round(amount / months);
        const saving = Math.round((1 - amount / (proPrices.monthly.amount * months)) * 100);

        return (
          <label
            key={key}
            className="relative flex cursor-pointer items-center gap-3.5 rounded-2xl px-4 py-3.5 ring-1 ring-inset ring-white/12 transition-colors hover:bg-white/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo-300"
          >
            <input
              type="radio"
              name="billing-cycle"
              value={key}
              checked={selected}
              onChange={() => onChange(key)}
              className="sr-only"
            />
            {selected && (
              <motion.span
                aria-hidden
                layoutId="billing-cycle-highlight"
                className="absolute inset-0 bg-indigo-500/20 ring-2 ring-inset ring-indigo-400"
                style={{ borderRadius: 16 }}
                transition={{ type: "spring", stiffness: 420, damping: 38 }}
              />
            )}

            <span
              aria-hidden
              className={`relative grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors ${
                selected ? "bg-indigo-500 text-white" : "ring-1 ring-inset ring-white/35"
              }`}
            >
              {selected && <Check className="h-3 w-3" strokeWidth={3.5} />}
            </span>

            <span className="relative min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-white">
                {name}
                {saving > 0 && (
                  <span className="rounded-md bg-indigo-400/20 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                    Save {saving}%
                  </span>
                )}
              </span>
              {months > 1 && (
                <span className="mt-0.5 block text-[13px] text-slate-400">About {formatRupees(perMonth)} a month</span>
              )}
            </span>

            <span className="relative text-lg font-semibold tracking-tight text-white tabular-nums">
              {formatRupees(amount)}
            </span>
          </label>
        );
      })}
    </div>
  );
}
