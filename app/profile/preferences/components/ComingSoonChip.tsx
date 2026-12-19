type ComingSoonChipProps = {
  dark: boolean;
  label?: string;
};

export function ComingSoonChip({ dark, label = "Coming Soon" }: ComingSoonChipProps) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
        dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-700"
      }`}
    >
      {label}
    </span>
  );
}
