import { Sparkles } from "lucide-react";

type RewardsBoosterCardProps = {
  mode: "light" | "dark";
  onCheckOffers: () => void;
};

export default function RewardsBoosterCard({ mode, onCheckOffers }: RewardsBoosterCardProps) {
  const isDark = mode === "dark";

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border p-5 ${
        isDark
          ? "border-indigo-400/20 bg-gradient-to-br from-indigo-500/12 to-violet-500/8"
          : "border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50"
      }`}
    >
      <div className="flex items-start gap-3.5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${isDark ? "bg-indigo-500/20 text-indigo-200" : "bg-white text-indigo-600 shadow-sm"}`}>
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={`text-sm font-semibold ${isDark ? "text-indigo-50" : "text-indigo-950"}`}>Rewards booster</h3>
          <p className={`mt-1 text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-indigo-900/70"}`}>
            Add ₹1,000+ in a single top-up and unlock 5% bonus points on your wallet credit.
          </p>
          <button
            onClick={onCheckOffers}
            className="mt-3 cursor-pointer rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            Check offers
          </button>
        </div>
      </div>
    </div>
  );
}
