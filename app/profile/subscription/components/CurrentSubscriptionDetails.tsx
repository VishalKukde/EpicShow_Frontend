import { Armchair, CreditCard, MapPin, Moon, Sparkles, Timer, type LucideIcon } from "lucide-react";
import { formatPlanDate, formatRupees, type PlanBenefit } from "../data";
import type { BillingCycle, SubscriptionPayment, SubscriptionRecord } from "../types";
import MembershipCard from "./MembershipCard";
import MidnightPanel from "./MidnightPanel";

const ICONS: Record<PlanBenefit["key"], LucideIcon> = {
  seats: Armchair,
  hold: Timer,
  rewards: Sparkles,
  theme: Moon,
  seatPreference: MapPin,
  payment: CreditCard,
};

const DAY_MS = 86_400_000;

const METHOD_NAMES: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  wallet: "EpicShow wallet",
  netbanking: "Net banking",
};

type CurrentSubscriptionDetailsProps = {
  name: string;
  subscription: SubscriptionRecord | null;
  billingCycle: BillingCycle | null;
  payment: SubscriptionPayment | null;
  benefits: PlanBenefit[];
  /** When the status was loaded; "days left" is counted from here. */
  checkedAt: number;
  serifClass: string;
  busy: boolean;
  onCancelClick: () => void;
  onBuyAgain: () => void;
};

/** What a Pro member sees: their card, the time left, and what it gives them. */
export default function CurrentSubscriptionDetails({
  name,
  subscription,
  billingCycle,
  payment,
  benefits,
  checkedAt,
  serifClass,
  busy,
  onCancelClick,
  onBuyAgain,
}: CurrentSubscriptionDetailsProps) {
  const isCancelled = subscription?.status === "cancelled";
  const start = subscription ? new Date(subscription.startDate).getTime() : NaN;
  const end = subscription ? new Date(subscription.endDate).getTime() : NaN;
  const hasDates = Number.isFinite(start) && Number.isFinite(end) && end > start;
  const daysLeft = hasDates ? Math.max(0, Math.ceil((end - checkedAt) / DAY_MS)) : 0;
  const remaining = hasDates ? Math.min(100, Math.max(0, ((end - checkedAt) / (end - start)) * 100)) : 0;
  const firstName = name.split(" ")[0];
  const details = [
    ["Plan", billingCycle ? `Pro, ${billingCycle}` : "Pro"],
    ["Started", formatPlanDate(subscription?.startDate)],
    [isCancelled ? "Access ends" : "Expires", formatPlanDate(subscription?.endDate)],
    ...(payment
      ? [
          ["Paid", formatRupees(payment.amount)],
          ["Paid with", METHOD_NAMES[payment.method ?? ""] ?? "Razorpay"],
        ]
      : []),
  ];

  return (
    <>
      <MidnightPanel>
        <div className="grid gap-10 p-6 sm:p-9 xl:grid-cols-[minmax(0,380px)_1fr] xl:items-center xl:gap-14 xl:p-12">
          <MembershipCard
            name={name}
            footLabel="Valid until"
            footValue={formatPlanDate(subscription?.endDate)}
            className="xl:-rotate-2"
          />

          <div>
            <h1 className="m-0 text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-white sm:text-[2.5rem]">
              You&rsquo;re{" "}
              <span className={`${serifClass} text-[1.12em] font-normal tracking-normal text-indigo-300`}>Pro</span>,{" "}
              {firstName}
            </h1>
            <p className="m-0 mt-3 max-w-md text-[15px] leading-relaxed text-slate-300">
              {isCancelled
                ? `Your plan is cancelled. You keep every benefit until ${formatPlanDate(subscription?.endDate)}.`
                : "All your benefits are active. Your plan doesn't renew by itself, so you won't be charged again."}
            </p>

            {hasDates && (
              <div className="mt-8 max-w-md">
                <p className="m-0 text-2xl font-semibold tracking-tight text-white tabular-nums">
                  {daysLeft} {daysLeft === 1 ? "day" : "days"} left
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/12" aria-hidden>
                  <div className="h-full rounded-full bg-indigo-400" style={{ width: `${remaining}%` }} />
                </div>
              </div>
            )}

            {isCancelled && (
              <button
                type="button"
                onClick={onBuyAgain}
                className="mt-7 cursor-pointer rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
              >
                Get Pro again
              </button>
            )}

            {!isCancelled && subscription && (
              <button
                type="button"
                onClick={onCancelClick}
                disabled={busy}
                className="mt-7 cursor-pointer rounded-full px-4 py-2 text-[13px] font-medium text-slate-300 ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 disabled:opacity-60"
              >
                Cancel subscription
              </button>
            )}
          </div>
        </div>

        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/10 px-6 py-6 sm:grid-cols-3 sm:px-9 xl:flex xl:justify-between xl:px-12">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[13px] text-slate-400">{label}</dt>
              <dd className="m-0 mt-1 text-[15px] font-semibold text-white">{value}</dd>
            </div>
          ))}
        </dl>
      </MidnightPanel>

      <section className="rounded-[28px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#131318]">
        <h2 className="m-0 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Your benefits</h2>
        <ul className="m-0 mt-6 grid list-none gap-x-8 gap-y-6 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {benefits.map((benefit) => {
            const Icon = ICONS[benefit.key];
            return (
              <li key={benefit.key} className="flex gap-3.5">
                <Icon
                  aria-hidden
                  className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300"
                  strokeWidth={1.8}
                />
                <div>
                  <p className="m-0 text-[15px] font-semibold text-slate-900 dark:text-zinc-100">
                    {benefit.title}
                    {benefit.pro !== "Included" && (
                      <span className="text-indigo-600 dark:text-indigo-300">: {benefit.pro.toLowerCase()}</span>
                    )}
                  </p>
                  <p className="m-0 mt-0.5 text-[13px] leading-relaxed text-slate-500 dark:text-zinc-400">
                    {benefit.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
