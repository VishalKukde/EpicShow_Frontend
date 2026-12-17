import { ArrowRight } from "lucide-react";
import { formatPlanDate, formatRupees, proPrices } from "../data";
import type { BillingCycle } from "../types";
import BillingCycleSelector from "./BillingCycleSelector";
import MembershipCard from "./MembershipCard";
import MidnightPanel from "./MidnightPanel";

type ProPlanCardProps = {
  name: string;
  cycle: BillingCycle;
  busy: boolean;
  serifClass: string;
  /** Set when a cancelled plan still has time left, which a new purchase extends. */
  extendsFrom?: string;
  onCycleChange: (cycle: BillingCycle) => void;
  onUpgrade: () => void;
};

/** The offer: the card you get on the left, what it costs on the right. */
export default function ProPlanCard({
  name,
  cycle,
  busy,
  serifClass,
  extendsFrom,
  onCycleChange,
  onUpgrade,
}: ProPlanCardProps) {
  return (
    <MidnightPanel>
      <div className="grid gap-10 p-6 sm:p-9 xl:grid-cols-[1.1fr_1fr] xl:items-center xl:gap-14 xl:p-12">
        <div>
          <h1 className="m-0 max-w-md text-[2.1rem] font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-[2.75rem]">
            Every booking, the{" "}
            <span className={`${serifClass} text-[1.12em] font-normal tracking-normal text-indigo-300`}>Pro</span> way
          </h1>
          <p className="m-0 mt-4 max-w-md text-[15px] leading-relaxed text-slate-300">
            More seats, more time to pay and more reward points each time you book.
          </p>
          <MembershipCard
            name={name}
            footLabel={extendsFrom ? "Valid until" : "Status"}
            footValue={extendsFrom ? formatPlanDate(extendsFrom) : "Not active yet"}
            className="mt-9 xl:-rotate-2"
          />
        </div>

        <div>
          <h2 className="m-0 mb-4 text-base font-semibold text-white">Choose your plan</h2>
          <BillingCycleSelector cycle={cycle} onChange={onCycleChange} />

          <button
            type="button"
            onClick={onUpgrade}
            disabled={busy}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-[15px] font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Get Pro for {formatRupees(proPrices[cycle].amount)}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </button>

          <p className="m-0 mt-4 text-center text-[13px] leading-relaxed text-slate-400">
            {extendsFrom
              ? `One payment, no auto-renewal. The new time is added after ${formatPlanDate(extendsFrom)}.`
              : "One payment, no auto-renewal. You're on the Free plan now."}
          </p>
        </div>
      </div>
    </MidnightPanel>
  );
}
