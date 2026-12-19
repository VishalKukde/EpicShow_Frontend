import { Plus, ShieldCheck, WalletCards } from "lucide-react";

type WalletBalanceCardProps = {
  walletBalance: number;
  onOpenModal: () => void;
  mode?: "light" | "dark";
};

export default function WalletBalanceCard({ walletBalance, onOpenModal }: WalletBalanceCardProps) {
  const [whole, fraction] = walletBalance.toFixed(2).split(".");
  const wholeFormatted = Number(whole).toLocaleString("en-IN");

  return (
    <div className="relative overflow-hidden rounded-3xl border border-indigo-400/15 bg-gradient-to-br from-indigo-950 to-zinc-900 p-5 text-white sm:p-6">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-12 h-52 w-52 rounded-full bg-violet-500/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-200/80">Available balance</p>
          <p className="mt-3 flex items-baseline gap-0.5 font-semibold tracking-tight">
            <span className="text-2xl text-indigo-200/90">₹</span>
            <span className="text-5xl">{wholeFormatted}</span>
            <span className="text-2xl text-indigo-200/80">.{fraction}</span>
          </p>
        </div>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20">
          <WalletCards className="h-5 w-5" />
        </span>
      </div>

      <p className="relative mt-3 text-xs text-indigo-200/75">
        Instant checkout for movies, sports, gaming &amp; events
      </p>

      <div className="relative mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenModal}
          style={{ background: "#ffffff", color: "#3730a3" }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add money
        </button>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-200/80">
          <ShieldCheck className="h-3.5 w-3.5" />
          Secured by Razorpay
        </span>
      </div>
    </div>
  );
}
