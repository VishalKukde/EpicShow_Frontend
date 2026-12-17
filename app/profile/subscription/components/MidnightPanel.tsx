import type { ReactNode } from "react";

/** Deep midnight surface used behind everything Pro. Looks the same in both themes. */
export default function MidnightPanel({ children }: { children: ReactNode }) {
  return (
    <section
      className="relative overflow-hidden rounded-[28px]"
      style={{
        background:
          "radial-gradient(90% 120% at 0% 100%, rgba(79,70,229,0.34), transparent 60%), radial-gradient(60% 90% at 100% 0%, rgba(99,102,241,0.2), transparent 65%), #0a0b1a",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)",
      }}
    >
      {children}
    </section>
  );
}
