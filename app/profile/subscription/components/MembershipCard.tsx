import { Crown } from "lucide-react";

type MembershipCardProps = {
  name: string;
  /** Small line at the bottom right, e.g. "Valid until" / "17 Jan 2027". */
  footLabel: string;
  footValue: string;
  className?: string;
};

/** The Pro "metal card". */
export default function MembershipCard({ name, footLabel, footValue, className = "" }: MembershipCardProps) {
  return (
    <div
      className={`relative isolate flex aspect-[1.6] w-full max-w-[380px] flex-col justify-between overflow-hidden rounded-[22px] p-5 text-white sm:p-6 ${className}`}
      style={{
        background: "linear-gradient(128deg, #211d63 0%, #4338ca 38%, #5b4fe0 52%, #3b31a8 66%, #17143f 100%)",
        boxShadow:
          "0 40px 70px -32px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.35), inset 0 0 0 1px rgba(255,255,255,0.12)",
      }}
    >
      {/* Engraved rings, like a banknote */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.16]"
        style={{
          backgroundImage: "repeating-radial-gradient(circle at 88% 8%, transparent 0 9px, #fff 9px 10px)",
          maskImage: "radial-gradient(circle at 88% 8%, #000, transparent 75%)",
          WebkitMaskImage: "radial-gradient(circle at 88% 8%, #000, transparent 75%)",
        }}
      />
      <div className="flex items-start justify-between">
        <span className="text-lg font-bold tracking-tight">EpicShow</span>
        <Crown aria-hidden className="h-6 w-6" strokeWidth={1.6} />
      </div>

      <div>
        <p className="m-0 text-[2.1rem] font-semibold leading-none tracking-[-0.04em]">Pro</p>
        <div className="mt-5 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="m-0 text-[11px] text-white/75">Member</p>
            <p className="m-0 truncate text-sm font-semibold">{name}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="m-0 text-[11px] text-white/75">{footLabel}</p>
            <p className="m-0 text-sm font-semibold">{footValue}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
