"use client";

import { useAuth } from "@/context/AuthContext";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useCallback } from "react";
import { useThemePreference } from "@/hooks/useThemePreference";
import type { ThemeMode } from "@/store/themeStore";
import ProThemeModal from "./ProThemeModal";
import {
  User,
  Settings,
  Sparkles,
  ChevronRight,
  Ticket,
  Crown,
  BadgeCheck,
  Moon,
  Sun,
} from "lucide-react";
import type { ComponentType, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import Image from "next/image";

type NavAction = {
  icon: ComponentType<{ className?: string }>;
  label: string;
  href: string;
  hint?: string;
  highlight?: boolean;
};

const MENU_ACTIONS: NavAction[] = [
  { icon: User, label: "My Profile", href: "/profile" },
  { icon: Ticket, label: "My Bookings", href: "/profile/bookings/movies" },
  { icon: Crown, label: "Subscription", href: "/profile/subscription" },
  { icon: Settings, label: "Settings", href: "/profile/account-settings" },
];

export default function ProfileDropdown() {
  const { user } = useAuth();
  const { mode, isPro, changeTheme } = useThemePreference();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const closeUpgrade = useCallback(() => setUpgradeOpen(false), []);
  const pointerType = useRef("mouse");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<NodeJS.Timeout | null>(null);
  const dark = mode === "dark";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Hover opens the menu for a mouse. Touch has no hover, so a tap toggles it.
  const handlePointerEnter = (event: ReactPointerEvent) => {
    pointerType.current = event.pointerType;
    if (event.pointerType !== "mouse") return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };

  const handlePointerLeave = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse") return;
    closeTimer.current = setTimeout(() => setOpen(false), 220);
  };

  const handleTriggerClick = (event: ReactMouseEvent) => {
    // A mouse already opened it by hovering, so a click must not close it again.
    // detail is 0 when the click came from the keyboard.
    if (event.detail > 0 && pointerType.current === "mouse") setOpen(true);
    else setOpen((prev) => !prev);
  };

  const handleThemeSelect = (next: ThemeMode) => {
    if (next === "dark" && !isPro) {
      setOpen(false);
      setUpgradeOpen(true);
      return;
    }
    if (next !== mode) void changeTheme(next);
  };

  useEffect(() => {
    return () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    };
  }, []);

  if (!user) return null;

  const handleNavigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const membershipLabel = user.membership || "Free";
  const isProMember = String(membershipLabel).toLowerCase() === "pro";

  return (
    <>
    <div
      className="relative z-50"
      ref={ref}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <button
        onClick={handleTriggerClick}
        aria-label="Open profile menu"
        aria-expanded={open}
        className={`group relative flex items-center rounded-full border p-0.5 transition-all duration-300 cursor-pointer ${open
            ? dark
              ? "border-indigo-400/60 bg-zinc-900 ring-2 ring-indigo-400/25"
              : "border-indigo-300 bg-white ring-2 ring-indigo-300/35"
            : dark
              ? "border-zinc-700 bg-zinc-900/70 hover:border-zinc-500"
              : "border-slate-200 bg-white/85 hover:border-slate-300"
          }`}
      >
        <div className="relative h-11 w-11 overflow-hidden rounded-full">
          <Image
            src={user.avatar || "/assets/profiles/user.webp"}
            alt="Profile avatar"
            fill
            className="object-cover"
            sizes="44px"
          />
        </div>
        <span
          className={`absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 ${dark ? "border-zinc-900 bg-emerald-400" : "border-white bg-emerald-500"
            }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            // Padding, not margin: the gap stays hoverable on the way down to the menu.
            className="absolute right-0 top-full pt-4"
          >
          <div
            className={`w-[17rem] overflow-hidden rounded-3xl border shadow-[0_24px_60px_-16px_rgba(15,23,42,0.35)] ring-1 select-none ${dark
                ? "border-zinc-700/70 bg-zinc-950 ring-white/5"
                : "border-slate-200 bg-white ring-black/5"
              }`}
          >
            <div
              className={`px-3 pb-3 pt-3 ${dark
                  ? "bg-[radial-gradient(circle_at_top_right,rgba(79,70,229,0.22),transparent_58%),linear-gradient(180deg,rgba(39,39,42,0.95),rgba(24,24,27,0.98))]"
                  : "bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.14),transparent_58%),linear-gradient(180deg,#ffffff,#f8fafc)]"
                }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`relative h-10 w-10 rounded-4xl p-[2px] ${user?.membership === "pro"
                      ? "bg-gradient-to-tr from-amber-400/40 to-amber-400/10 ring-1 ring-amber-400/30"
                      : ""
                    }`}
                >
                  <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/50 shadow-sm">
                    <Image
                      src={user.avatar || "/assets/profiles/user.webp"}
                      alt="Profile avatar"
                      fill
                      className="object-cover"
                      sizes="40px"
                    />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm font-semibold ${dark ? "text-zinc-100" : "text-slate-900"}`}>
                    {user.name}
                  </p>
                  <p className={`truncate text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                    {user.email}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${isProMember
                      ? dark
                        ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                      : dark
                        ? "border-indigo-400/40 bg-indigo-400/10 text-indigo-200"
                        : "border-indigo-200 bg-indigo-50 text-indigo-700"
                    }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {membershipLabel}
                </span>
              </div>

            </div>

            <div className="p-1.5">
              {MENU_ACTIONS.map((item) => (
                <MenuItem
                  key={item.label}
                  dark={dark}
                  icon={<item.icon className="h-4 w-4" />}
                  label={item.label}
                  onClick={() => handleNavigate(item.href)}
                  highlight={item.highlight}
                />
              ))}
            </div>

            <ThemeSwitch mode={mode} isPro={isPro} onSelect={handleThemeSelect} />

            <div className={`px-3 pb-3 pt-2 text-[11px] ${dark ? "text-zinc-500" : "text-slate-500"}`}>
              <div className="inline-flex items-center gap-1">
                <BadgeCheck className="h-3.5 w-3.5" />
                Account secured and active
              </div>
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    <ProThemeModal open={upgradeOpen} onClose={closeUpgrade} />
    </>
  );
}

/** Light / Dark switch. Dark carries a Pro tag for free members and opens the upgrade prompt. */
function ThemeSwitch({
  mode,
  isPro,
  onSelect,
}: {
  mode: ThemeMode;
  isPro: boolean;
  onSelect: (mode: ThemeMode) => void;
}) {
  const dark = mode === "dark";
  const options = [
    { value: "light" as const, label: "Light", Icon: Sun },
    { value: "dark" as const, label: "Dark", Icon: Moon },
  ];

  return (
    <div className={`mx-3 border-t pt-3 ${dark ? "border-zinc-800" : "border-slate-100"}`}>
      <p className={`mb-2 text-xs font-semibold ${dark ? "text-zinc-400" : "text-slate-500"}`}>Appearance</p>
      <div
        role="group"
        aria-label="Theme"
        className={`relative grid grid-cols-2 rounded-xl p-1 ${dark ? "bg-zinc-900" : "bg-slate-100"}`}
      >
        <span
          aria-hidden
          className={`absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-lg shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            dark ? "translate-x-full bg-indigo-600" : "translate-x-0 bg-white"
          }`}
        />
        {options.map(({ value, label, Icon }) => {
          const selected = mode === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(value)}
              className={`relative z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-semibold transition-colors ${
                selected
                  ? dark
                    ? "text-white"
                    : "text-slate-900"
                  : dark
                    ? "text-zinc-400 hover:text-zinc-100"
                    : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {value === "dark" && !isPro && (
                <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
                  PRO
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  dark,
  highlight = false,
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  dark: boolean;
  highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition cursor-pointer ${highlight
          ? dark
            ? "bg-gradient-to-r from-indigo-500/18 to-violet-500/18 text-indigo-100 ring-1 ring-indigo-400/35 hover:bg-gradient-to-r hover:from-indigo-500/25 hover:to-violet-500/25"
            : "bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 ring-1 ring-indigo-200 hover:from-indigo-100 hover:to-violet-100"
          : dark
            ? "text-zinc-200 hover:bg-zinc-900 hover:text-white"
            : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition ${highlight
              ? dark
                ? "bg-indigo-500/20 text-indigo-200"
                : "bg-indigo-100 text-indigo-700"
              : dark
                ? "bg-zinc-800 text-zinc-400 group-hover:bg-zinc-700 group-hover:text-indigo-300"
                : "bg-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600"
            }`}
        >
          {icon}
        </span>
        {label}
      </div>
      <ChevronRight
        className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${highlight
            ? dark
              ? "text-indigo-200"
              : "text-indigo-600"
            : dark
              ? "text-zinc-600"
              : "text-slate-300"
          }`}
      />
    </button>
  );
}
