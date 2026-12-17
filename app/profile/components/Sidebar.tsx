"use client";

import { useEffect,useState } from "react";
import Image from "next/image";
import {
User,
Ticket,
CalendarDays,
CreditCard,
Settings,
Shield,
LogOut,
Film,
Trophy,
Gamepad2,
ChevronDown,
Wallet,
HelpCircle,
MessageCircle,
Info,
Activity,
Star,
Send,
Bug,
Crown,
SlidersHorizontal,
Heart,TicketPercent,
RotateCcw,
Bell,
Share2
} from "lucide-react";

import { motion, MotionConfig } from "framer-motion";
import SidebarItem, { ActivePill } from "./SidebarItem";
import Link from "next/link";
import { usePathname,useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useNotificationStore } from "@/store/notificationStore";

export default function Sidebar() {
  const route = useRouter();
  const pathname = usePathname();
  const { user, logout, loading } = useAuth();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const [openBookings, setOpenBookings] = useState(true);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showSupportChatNewMessage, setShowSupportChatNewMessage] = useState(false);

  useEffect(() => {
    const updateBadge = () => {
      const hasUnread =
        typeof window !== "undefined" &&
        !!window.localStorage.getItem("epicshow_support_chat_new_message");
      const onChatPage = pathname === "/profile/chat";
      setShowSupportChatNewMessage(Boolean(hasUnread && !onChatPage));
    };

    updateBadge();
    const onNewMessage = () => updateBadge();
    const onRead = () => updateBadge();
    window.addEventListener("support-chat:new-message", onNewMessage);
    window.addEventListener("support-chat:read", onRead);
    window.addEventListener("storage", onRead);

    return () => {
      window.removeEventListener("support-chat:new-message", onNewMessage);
      window.removeEventListener("support-chat:read", onRead);
      window.removeEventListener("storage", onRead);
    };
  }, [pathname]);

  // 🔥 Improved active check
  const isActive = (path: string) => pathname.startsWith(path);

  const handleConfirmLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      route.replace("/login");
    } finally {
      setIsLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* layoutRoot + layoutScroll: keep the sliding highlight accurate inside a
          fixed, scrolling sidebar while the page itself scrolls. */}
      <motion.aside layoutRoot className="hidden lg:flex fixed left-0 top-0 h-screen w-[250px] bg-white border-r border-gray-200 flex-col select-none dark:bg-[#121214] dark:border-zinc-800">
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-zinc-800 cursor-pointer" onClick={() => route.push("/")}>
          <span className="font-semibold text-2xl text-gray-900 dark:text-white tracking-tight">
            EpicShow
          </span>
        </div>

        {/* CONTENT */}
        <motion.div layoutScroll className="flex-1 overflow-y-auto px-6 py-6 space-y-6">

          {/* USER */}
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div
              className={`w-12 h-12 shrink-0 rounded-full overflow-hidden flex items-center justify-center text-lg font-semibold
             ${loading ? "bg-gray-200 dark:bg-gray-700 animate-pulse" : "bg-white text-white"}`}
            >
              {loading ? (
                <div className="w-full h-full bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 dark:from-gray-200 dark:via-gray-300 dark:to-gray-200 animate-[shimmer_1.5s_infinite]"></div>
              ) : (
                <div
                  className={`relative h-12 w-12 rounded-full p-[2px] ${user?.membership === "pro"
                    ? "bg-gradient-to-br from-purple-300 via-indigo-500 to-purple-500 shadow-[0_0_18px_rgba(234,179,8,0.45)]"
                    : ""
                    }`}
                >
                  <div className="h-full w-full overflow-hidden rounded-full">
                    <Image
                      src={user?.avatar || "/assets/profiles/user.webp"}
                      alt="avatar"
                      width={48}
                      height={48}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* User Info */}
            <div className="min-w-0 flex-1">
              {loading ? (
                <>
                  <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-1"></div>
                  <div className="h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  {/* LEFT SIDE */}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900 dark:text-white">
                      {user?.name || "Guest"}
                    </p>

                    <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                      {user?.email}
                    </p>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* MAIN */}
          <div>
            <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase mb-2">
              Home
            </p>

            <nav className="space-y-1">
              <SidebarItem href="/profile" icon={User}>
                Overview
              </SidebarItem>

              <SidebarItem href="/profile/wallet" icon={Wallet}>
                Wallet
              </SidebarItem>

              <SidebarItem href="/profile/favorite" icon={Heart}>
                Favorites
              </SidebarItem>

              <SidebarItem href="/profile/my-coupons" icon={TicketPercent}>
                My Coupons
              </SidebarItem>
            </nav>
          </div>

          {/* BOOKINGS */}
          <div>
            <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase mb-2">
              Bookings
            </p>

            <button
              onClick={() => setOpenBookings(!openBookings)}
              aria-expanded={openBookings}
              className="flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-zinc-800/60 transition cursor-pointer"
            >
              <div className="flex items-center gap-2 font-semibold">
                <Ticket className="w-4 h-4" />
                My Bookings
              </div>

              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${openBookings ? "rotate-180" : ""
                  }`}
              />
            </button>

            <motion.div
              initial={false}
              animate={openBookings ? "open" : "closed"}
              variants={{
                // Clipped only while moving, so the highlight can slide in from outside.
                open: { height: "auto", opacity: 1, visibility: "visible", transitionEnd: { overflow: "visible" } },
                closed: { height: 0, opacity: 0, overflow: "hidden", transitionEnd: { visibility: "hidden" } },
              }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mt-2 mb-1 ml-6 space-y-1 border-l border-gray-200 dark:border-zinc-800 pl-3">

                <SubLink
                  href="/profile/bookings/movies"
                  icon={Film}
                  label="Movies"
                  active={isActive("/profile/bookings/movies")}
                />

                <SubLink
                  href="/profile/bookings/sports"
                  icon={Trophy}
                  label="Sports"
                  active={isActive("/profile/bookings/sports")}
                />

                <SubLink
                  href="/profile/bookings/gaming"
                  icon={Gamepad2}
                  label="Gaming"
                  active={isActive("/profile/bookings/gaming")}
                />

                <SubLink
                  href="/profile/bookings/events"
                  icon={CalendarDays}
                  label="Events"
                  active={isActive("/profile/bookings/events")}
                />
              </div>
            </motion.div>

            <SidebarItem href="/profile/refunds" icon={RotateCcw}>
              Refunds History
            </SidebarItem>
          </div>

          {/* ACTIVITY */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">
              Activity
            </p>

            <nav className="space-y-1">
              <SidebarItem href="/profile/notifications" icon={Bell}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span>Notifications</span>
                  {unreadCount > 0 ? (
                    <span
                      className="ml-auto inline-flex items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10.5px] font-bold text-white shadow-xs min-w-[19px] leading-tight"
                      aria-label={`${unreadCount} unread notifications`}
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </span>
              </SidebarItem>

              <SidebarItem href="/profile/reviews" icon={Star}>
                Your Reviews
              </SidebarItem>

              <SidebarItem href="/profile/activity" icon={Activity}>
                Your Activity
              </SidebarItem>
            </nav>
          </div>

          {/* ACCOUNT */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">
              Account
            </p>

            <nav className="space-y-1">
              <SidebarItem href="/profile/payments" icon={CreditCard}>
                Payments
              </SidebarItem>

              <SidebarItem href="/profile/security" icon={Shield}>
                Security
              </SidebarItem>

              <SidebarItem href="/profile/account-settings" icon={Settings}>
                Account Settings
              </SidebarItem>

              <SidebarItem href="/profile/subscription" icon={Crown}>
                Subscription
              </SidebarItem>

              <SidebarItem href="/profile/preferences" icon={SlidersHorizontal}>
                Preferences
              </SidebarItem>

              <SidebarItem href="/profile/share" icon={Share2}>
                Invite & Share
              </SidebarItem>


            </nav>
          </div>

          {/* SUPPORT */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">
              Help & Support
            </p>

            <nav className="space-y-1">
              <SidebarItem href="/profile/faqs" icon={HelpCircle}>
                FAQs
              </SidebarItem>

              <SidebarItem href="/profile/chat" icon={MessageCircle}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span>Chat with us</span>
                  {showSupportChatNewMessage ? (
                    <span className="ml-auto inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0_2px_rgba(16,185,129,0.18)]" aria-label="new support message" />
                  ) : null}
                </span>
              </SidebarItem>

              <SidebarItem href="/profile/about" icon={Info}>
                About Us
              </SidebarItem>

              <SidebarItem href="/profile/feedback" icon={Send}>
                Share Feedback
              </SidebarItem>

              <SidebarItem href="/profile/report-issue" icon={Bug}>
                Report an Issue
              </SidebarItem>
            </nav>
          </div>

          {/* 🔥 PRO CARD */}
          {user?.membership !== "pro" && (
            <div className="bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-xl p-4 shadow-md">
              <div className="flex items-center gap-2 mb-2">
                <Star className="w-5 h-5" />
                <p className="font-semibold">Upgrade to Pro</p>
              </div>

              <p className="text-xs opacity-90 mb-3">
                Get priority booking, exclusive deals & rewards.
              </p>

              <button
                onClick={() => route.push("/profile/subscription")}
                className="w-full bg-white text-indigo-600 text-sm font-medium py-1.5 rounded-md hover:bg-gray-100 transition cursor-pointer"
              >
                Upgrade Now
              </button>
            </div>
          )}
        </motion.div>

        {/* FOOTER */}
        <div className="px-6 py-4 border-t border-gray-200">
          <button
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-100  transition cursor-pointer"
            onClick={() => setShowLogoutConfirm(true)}
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </motion.aside>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-semibold text-gray-900">Confirm Logout</h3>
            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to logout from your account?
            </p>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
                className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLogout}
                disabled={isLoggingOut}
                className=" cursor-pointer  rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isLoggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </MotionConfig>
  );
}

/* 🔹 SUB LINK COMPONENT */
function SubLink({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm transition-colors duration-200 ${active
        ? "text-white font-bold dark:text-white"
        : "text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200"
        }`}
    >
      {active && <ActivePill />}
      <Icon className="relative w-3.5 h-3.5" />
      <span className="relative">{label}</span>
    </Link>
  );
}
