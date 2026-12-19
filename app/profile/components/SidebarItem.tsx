"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode, ComponentType } from "react";

/** One highlight shared by every sidebar link, so it glides to whichever is active. */
export function ActivePill() {
  return (
    <motion.span
      aria-hidden
      layoutId="profile-sidebar-active"
      className="absolute inset-0 bg-indigo-600 shadow-xs"
      style={{ borderRadius: 10 }}
      transition={{ type: "spring", stiffness: 420, damping: 38 }}
    />
  );
}

type SidebarItemProps = {
  href: string;
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
  /** Highlight for any path under this prefix, not just the exact href. */
  match?: string;
};

export default function SidebarItem({ href, icon: Icon, children, match }: SidebarItemProps) {
  const pathname = usePathname();
  const active = match ? pathname.startsWith(match) : pathname === href;

  return (
    <Link
      href={href}
      className={`relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors duration-200 cursor-pointer ${active
          ? "text-white font-bold dark:text-white"
          : "text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200"
        }`}
    >
      {active && <ActivePill />}
      <Icon className="relative w-4 h-4" />
      <span className="relative flex-1">{children}</span>
    </Link>
  );
}
