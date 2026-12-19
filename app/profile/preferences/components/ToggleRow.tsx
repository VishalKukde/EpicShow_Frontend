type ToggleRowProps = {
  dark: boolean;
  title: string;
  subtitle: string;
  checked: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
};

export function ToggleRow({ dark, title, subtitle, checked, onToggle, icon }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className={`text-sm font-medium ${dark ? "text-zinc-50" : "text-slate-900"}`}>{title}</p>
          <p className={`mt-0.5 text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>{subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        role="switch"
        aria-checked={checked}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
          checked ? "bg-indigo-600" : dark ? "bg-white/15" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
          style={{ background: "#ffffff" }}
        />
      </button>
    </div>
  );
}
