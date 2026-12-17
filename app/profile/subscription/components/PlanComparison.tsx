import { Check, Minus } from "lucide-react";
import type { PlanBenefit } from "../data";

/** Free and Pro side by side, so the difference is plain before paying. */
export default function PlanComparison({ benefits }: { benefits: PlanBenefit[] }) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white dark:border-zinc-800 dark:bg-[#131318]">
      <table className="w-full border-collapse text-left">
        <caption className="px-5 pb-2 pt-6 text-left text-xl font-semibold tracking-tight text-slate-900 sm:px-8 sm:pt-8 dark:text-white">
          What changes with Pro
        </caption>
        <thead>
          <tr className="text-[13px] text-slate-500 dark:text-zinc-400">
            <th scope="col" className="px-5 py-3 sm:px-8">
              <span className="sr-only">Benefit</span>
            </th>
            <th scope="col" className="w-[24%] px-2 py-3 text-center font-semibold">
              Free
            </th>
            <th
              scope="col"
              className="w-[28%] px-2 py-3 text-center font-semibold text-indigo-600 dark:text-indigo-300"
            >
              Pro
            </th>
          </tr>
        </thead>
        <tbody>
          {benefits.map((benefit) => (
            <tr key={benefit.key} className="border-t border-slate-100 dark:border-zinc-800">
              <th scope="row" className="px-5 py-4 font-normal sm:px-8">
                <span className="block text-sm font-semibold text-slate-900 sm:text-[15px] dark:text-zinc-100">
                  {benefit.title}
                </span>
                <span className="mt-0.5 hidden text-[13px] text-slate-500 sm:block dark:text-zinc-400">
                  {benefit.detail}
                </span>
              </th>
              <td className="px-2 py-4 text-center text-sm text-slate-500 dark:text-zinc-400">
                {benefit.free === false ? (
                  <>
                    <Minus aria-hidden className="mx-auto h-4 w-4 text-slate-300 dark:text-zinc-600" />
                    <span className="sr-only">Not included</span>
                  </>
                ) : (
                  benefit.free
                )}
              </td>
              <td className="bg-indigo-50/70 px-2 py-4 text-center text-sm font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-200">
                {benefit.pro === "Included" ? (
                  <>
                    <Check aria-hidden className="mx-auto h-[18px] w-[18px]" strokeWidth={2.6} />
                    <span className="sr-only">Included</span>
                  </>
                ) : (
                  benefit.pro
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
