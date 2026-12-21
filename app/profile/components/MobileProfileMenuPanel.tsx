"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  Bell,
  Bug,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Crown,
  Film,
  Gamepad2,
  Gem,
  Heart,
  HelpCircle,
  Info,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Pencil,
  RotateCcw,
  Send,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Star,
  TicketPercent,
  Trophy,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { InstallButton } from "@/components/pwa/Pwa";
import { useAuth } from "@/context/AuthContext";
import { useNotificationStore } from "@/store/notificationStore";
import { askLogout } from "@/store/logoutStore";

type MenuItem = { href: string; icon: LucideIcon; label: string; color: string };

const shortcuts: MenuItem[] = [
  { href: "/profile/wallet", icon: Wallet, label: "Wallet", color: "#10b981" },
  { href: "/profile/favorite", icon: Heart, label: "Favorites", color: "#f43f5e" },
  { href: "/profile/my-coupons", icon: TicketPercent, label: "Coupons", color: "#f59e0b" },
  { href: "/profile/notifications", icon: Bell, label: "Alerts", color: "#6366f1" },
];

const bookings: MenuItem[] = [
  { href: "/profile/bookings/movies", icon: Film, label: "Movies", color: "#6366f1" },
  { href: "/profile/bookings/sports", icon: Trophy, label: "Sports", color: "#f97316" },
  { href: "/profile/bookings/gaming", icon: Gamepad2, label: "Gaming", color: "#10b981" },
  { href: "/profile/bookings/events", icon: CalendarDays, label: "Events", color: "#ec4899" },
];

const groups: { title: string; items: MenuItem[] }[] = [
  {
    title: "Account",
    items: [
      { href: "/profile", icon: User, label: "Overview", color: "#3b82f6" },
      { href: "/profile/payments", icon: CreditCard, label: "Payments", color: "#0ea5e9" },
      { href: "/profile/subscription", icon: Crown, label: "Subscription", color: "#eab308" },
      { href: "/profile/security", icon: Shield, label: "Security", color: "#22c55e" },
      { href: "/profile/account-settings", icon: Settings, label: "Account Settings", color: "#64748b" },
      { href: "/profile/preferences", icon: SlidersHorizontal, label: "Preferences", color: "#8b5cf6" },
    ],
  },
  {
    title: "Activity",
    items: [
      { href: "/profile/reviews", icon: Star, label: "Your Reviews", color: "#f59e0b" },
      { href: "/profile/activity", icon: Activity, label: "Your Activity", color: "#14b8a6" },
      { href: "/profile/share", icon: Share2, label: "Invite & Share", color: "#ec4899" },
    ],
  },
  {
    title: "Support",
    items: [
      { href: "/profile/chat", icon: MessageCircle, label: "Chat with us", color: "#6366f1" },
      { href: "/profile/faqs", icon: HelpCircle, label: "FAQs", color: "#0ea5e9" },
      { href: "/profile/feedback", icon: Send, label: "Share Feedback", color: "#10b981" },
      { href: "/profile/report-issue", icon: Bug, label: "Report Issue", color: "#ef4444" },
      { href: "/profile/about", icon: Info, label: "About Us", color: "#64748b" },
    ],
  },
];

/** The rounded surface every block sits on; it follows the light and dark theme. */
const card = "profile-menu-section rounded-3xl border shadow-sm";

function Chip({ icon: Icon, color, size = "h-9 w-9" }: { icon: LucideIcon; color: string; size?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-2xl ${size}`} style={{ color, background: `${color}22` }}>
      <Icon className="h-[18px] w-[18px]" />
    </span>
  );
}

function Row({ href, icon, label, color }: MenuItem) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 active:bg-slate-500/10">
      <Chip icon={icon} color={color} />
      <span className="flex-1 text-sm font-medium" style={{ color: "var(--text-primary)" }}>{label}</span>
      <ChevronRight className="h-4 w-4 opacity-40" style={{ color: "var(--text-secondary)" }} />
    </Link>
  );
}

function Title({ children }: { children: React.ReactNode }) {
  return <h2 className="px-1 text-xs font-bold uppercase tracking-[0.14em]" style={{ color: "var(--text-muted)" }}>{children}</h2>;
}

export default function MobileProfileMenuPanel() {
  const { user, loading } = useAuth();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const displayName = user?.name || "Guest User";
  const workspace = user?.role === "admin"
    ? { href: "/admin", label: "Admin dashboard" }
    : user?.role === "organizer"
      ? { href: "/organizer", label: "Organizer dashboard" }
      : null;

  return (
    <div className="space-y-4 px-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-3 lg:hidden">
      <section className="relative overflow-hidden rounded-[28px] p-5 text-white shadow-xl" style={{ background: "linear-gradient(135deg, #4338ca 0%, #6d28d9 55%, #0ea5e9 130%)" }}>
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-center gap-3.5">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full ring-[3px] ring-white/40">
            {loading ? (
              <div className="h-full w-full animate-pulse bg-white/20" />
            ) : (
              <Image src={user?.avatar || "/assets/profiles/user.webp"} alt={displayName} width={64} height={64} className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight">{loading ? "Loading..." : displayName}</p>
            <p className="truncate text-xs text-white/75">{user?.email || "guest@epicshow.app"}</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur">
              <BadgeCheck className="h-3 w-3" />
              {user?.membership === "pro" ? "Pro Member" : "Free Member"}
            </span>
          </div>
          <Link href="/profile/account-settings" aria-label="Edit profile" className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full bg-white/15 backdrop-blur active:bg-white/30">
            <Pencil className="h-4 w-4" />
          </Link>
        </div>
        <div className="relative mt-4 grid grid-cols-2 divide-x divide-white/20 rounded-2xl py-3 backdrop-blur" style={{ background: "rgba(255,255,255,0.14)" }}>
          <Link href="/profile/wallet" className="px-4">
            <span className="flex items-center gap-1.5 text-[11px] text-white/75"><Wallet className="h-3 w-3" /> Wallet balance</span>
            <span className="mt-0.5 block text-lg font-bold">₹{(user?.walletBalance ?? 0).toLocaleString("en-IN")}</span>
          </Link>
          <div className="px-4">
            <span className="flex items-center gap-1.5 text-[11px] text-white/75"><Gem className="h-3 w-3" /> Reward points</span>
            <span className="mt-0.5 block text-lg font-bold">{(user?.rewardPoints ?? 0).toLocaleString("en-IN")}</span>
          </div>
        </div>
      </section>

      {workspace ? (
        <div className={`${card} p-2`}>
          <Row href={workspace.href} icon={LayoutDashboard} label={workspace.label} color="#6366f1" />
        </div>
      ) : null}

      <div className={`${card} grid grid-cols-4 px-1 py-3`}>
        {shortcuts.map((item) => (
          <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1.5 active:scale-95">
            <span className="relative">
              <Chip icon={item.icon} color={item.color} size="h-12 w-12" />
              {item.href === "/profile/notifications" && unreadCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </span>
            <span className="text-[11px] font-semibold" style={{ color: "var(--text-primary)" }}>{item.label}</span>
          </Link>
        ))}
      </div>

      <section className="space-y-2">
        <Title>My bookings</Title>
        <div className="grid grid-cols-2 gap-3">
          {bookings.map(({ href, icon: Icon, label, color }) => (
            <Link key={href} href={href} className={`${card} relative overflow-hidden p-4 active:scale-[0.98]`}>
              <Icon className="pointer-events-none absolute -bottom-3 -right-3 h-20 w-20 opacity-10" style={{ color }} />
              <Chip icon={Icon} color={color} />
              <span className="mt-2.5 block text-sm font-bold" style={{ color: "var(--text-primary)" }}>{label}</span>
              <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>View tickets</span>
            </Link>
          ))}
        </div>
        <div className={`${card} p-2`}>
          <Row href="/profile/refunds" icon={RotateCcw} label="Refunds" color="#f97316" />
        </div>
      </section>

      {groups.map((group) => (
        <section key={group.title} className="space-y-2">
          <Title>{group.title}</Title>
          <div className={`${card} p-2`}>
            {group.items.map((item) => <Row key={item.href} {...item} />)}
          </div>
        </section>
      ))}

      <div className="empty:hidden [&>button]:w-full [&>button]:justify-center">
        <InstallButton site />
      </div>

      <button
        type="button"
        onClick={() => askLogout()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold"
        style={{ color: "#ef4444", background: "rgba(239,68,68,0.12)" }}
      >
        <LogOut className="h-4 w-4" />
        Log out
      </button>
    </div>
  );
}
