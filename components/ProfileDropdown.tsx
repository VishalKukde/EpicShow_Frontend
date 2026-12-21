"use client";

import { InstallButton } from "@/components/pwa/Pwa";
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
  ChevronRight,
  Ticket,
  LogOut,
  Moon,
  Sun,
  LayoutDashboard,
} from "lucide-react";
import type { ComponentType, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import Image from "next/image";
import { askLogout } from "@/store/logoutStore";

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

  const handleLogout = () => {
    setOpen(false);
    askLogout();
  };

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
            className={`relative w-[16.5rem] overflow-hidden rounded-[22px] border select-none ${dark
                ? "border-white/10 bg-gradient-to-b from-zinc-900/95 to-zinc-950/95 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
                : "border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 shadow-[0_28px_70px_-20px_rgba(30,41,59,0.35)] backdrop-blur-2xl"
              }`}
          >
            <div aria-hidden className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/80 to-transparent" />
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-indigo-500/10 blur-2xl" />

            <p className={`relative px-5 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.2em] ${dark ? "text-zinc-500" : "text-slate-400"}`}>
              Account
            </p>

            <div className="relative px-2 pb-1">
              {(user?.role === "admin" || user?.role === "organizer" ? [{ icon: LayoutDashboard, label: user.role === "admin" ? "Admin dashboard" : "Organizer dashboard", href: user.role === "admin" ? "/admin" : "/organizer", highlight: true } as NavAction, ...MENU_ACTIONS] : MENU_ACTIONS).map((item) => (
                <MenuItem
                  key={item.label}
                  dark={dark}
                  icon={<item.icon className="h-3.5 w-3.5" />}
                  label={item.label}
                  onClick={() => handleNavigate(item.href)}
                  highlight={item.highlight}
                />
              ))}
              <div className="px-1 py-1 empty:hidden lg:hidden [&>button]:w-full [&>button]:justify-center">
                <InstallButton site compact />
              </div>
            </div>

            <div className="relative px-2">
              <div className={`mx-3 mb-1 h-px bg-gradient-to-r from-transparent to-transparent ${dark ? "via-white/12" : "via-slate-300/70"}`} />
              <button
                type="button"
                onClick={handleLogout}
                className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-[13px] font-semibold transition ${
                  dark ? "text-rose-300 hover:bg-rose-500/10" : "text-rose-600 hover:bg-rose-50"
                }`}
              >
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                    dark ? "border-rose-400/20 bg-rose-500/10 text-rose-300" : "border-rose-100 bg-rose-50 text-rose-500"
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </span>
                Log out
              </button>
            </div>

            <ThemeSwitch mode={mode} isPro={isPro} onSelect={handleThemeSelect} />

            <div className={`relative mt-3 flex items-center gap-2 border-t px-5 py-3 text-[11px] font-medium ${dark ? "border-white/8 bg-black/20 text-zinc-500" : "border-slate-200/70 bg-slate-100/60 text-slate-500"}`}>
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Account secured and active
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
    <div className="relative px-5 pt-3">
      <p className={`mb-2 text-[10px] font-bold uppercase tracking-[0.2em] ${dark ? "text-zinc-500" : "text-slate-400"}`}>Appearance</p>
      <div
        role="group"
        aria-label="Theme"
        className={`relative grid grid-cols-2 rounded-2xl border p-1 ${dark ? "border-white/8 bg-black/30" : "border-slate-200 bg-slate-100/80"}`}
      >
        <span
          aria-hidden
          className={`absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-xl shadow-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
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
              className={`relative z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-[12px] font-semibold transition-colors ${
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
      className={`group flex w-full items-center justify-between rounded-2xl px-3 py-2 text-[13px] font-semibold transition cursor-pointer ${highlight
          ? dark
            ? "bg-gradient-to-r from-indigo-500/18 to-violet-500/18 text-indigo-100 ring-1 ring-indigo-400/35 hover:bg-gradient-to-r hover:from-indigo-500/25 hover:to-violet-500/25"
            : "bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 ring-1 ring-indigo-200 hover:from-indigo-100 hover:to-violet-100"
          : dark
            ? "text-zinc-200 hover:bg-white/5 hover:text-white"
            : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
        }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition ${highlight
              ? dark
                ? "bg-indigo-500/20 text-indigo-200"
                : "bg-indigo-100 text-indigo-700"
              : dark
                ? "border-white/8 bg-white/5 text-zinc-400 group-hover:border-indigo-400/30 group-hover:bg-indigo-500/15 group-hover:text-indigo-300"
                : "border-slate-200 bg-white text-slate-500 shadow-sm group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-600"
            }`}
        >
          {icon}
        </span>
        {label}
      </div>
      <ChevronRight
        className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 ${highlight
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
