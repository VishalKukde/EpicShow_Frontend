"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  CheckCheck,
  Clock3,
  Wallet,
  Radio,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useThemeStore } from "@/store/themeStore";
import { useNotificationStore } from "@/store/notificationStore";

type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  amount?: number | null;
  metadata?: {
    broadcastId?: string;
    channel?: string;
    targetSegment?: string;
    deepLink?: string;
    bookingId?: string;
    paymentId?: string;
    refundId?: string;
  };
  readAt?: string | null;
  createdAt: string;
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

export default function NotificationsPage() {
  const dark = useThemeStore((s) => s.mode === "dark");
  const { setUnreadCount, markAllRead, markRead } = useNotificationStore();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    let cancelled = false;

    const loadNotifications = async () => {
      try {
        setLoading(true);
        setError("");
        const data: { notifications?: AppNotification[]; unreadCount?: number } =
          await apiFetch("/notifications?limit=100", { notifyOnError: false });

        if (!cancelled) {
          const list = data.notifications || [];
          setNotifications(list);
          const computedUnread =
            typeof data.unreadCount === "number"
              ? data.unreadCount
              : list.filter((n) => !n.readAt).length;
          setUnreadCount(computedUnread);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load notifications");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadNotifications();

    // Listen for real-time notification arrivals while on page
    const handleNewNotification = (e: Event) => {
      const customEvent = e as CustomEvent<AppNotification>;
      if (!customEvent.detail?.id) return;
      const newNotif = customEvent.detail;
      setNotifications((prev) => {
        if (prev.some((n) => n.id === newNotif.id)) return prev;
        return [newNotif, ...prev];
      });
    };

    // Listen for read status changes
    const handleReadAll = () => {
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
    };

    const handleReadIds = (e: Event) => {
      const customEvent = e as CustomEvent<string[]>;
      const ids = new Set(customEvent.detail || []);
      setNotifications((prev) =>
        prev.map((n) =>
          ids.has(n.id) ? { ...n, readAt: n.readAt || new Date().toISOString() } : n
        )
      );
    };

    window.addEventListener("epicshow:notification:new", handleNewNotification);
    window.addEventListener("epicshow:notifications:read-all", handleReadAll);
    window.addEventListener("epicshow:notifications:read-ids", handleReadIds);

    return () => {
      cancelled = true;
      window.removeEventListener("epicshow:notification:new", handleNewNotification);
      window.removeEventListener("epicshow:notifications:read-all", handleReadAll);
      window.removeEventListener("epicshow:notifications:read-ids", handleReadIds);
    };
  }, [setUnreadCount]);

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      await markAllRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleMarkSingleRead = async (id: string) => {
    await markRead([id]);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    );
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const data: { unreadCount?: number } = await apiFetch(`/notifications/${id}`, {
        method: "DELETE",
      });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (typeof data?.unreadCount === "number") {
        setUnreadCount(data.unreadCount);
      }
    } catch {
      // apiFetch surfaces the error toast
    } finally {
      setDeletingId(null);
    }
  };

  const unreadItemsCount = notifications.filter((n) => !n.readAt).length;
  const visible = filter === "unread" ? notifications.filter((n) => !n.readAt) : notifications;
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div className="space-y-3 px-3 py-1 pb-4 select-none sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={Bell}
        title="Notifications"
        subtitle="Refunds, offers and booking alerts. Cleared automatically after 20 days."
        actions={
          unreadItemsCount > 0 ? (
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {markingAll ? "Marking…" : "Mark all as read"}
            </button>
          ) : null
        }
      />
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter notifications"
          className={`relative inline-flex rounded-2xl border p-1 ${dark ? "border-white/10 bg-black/30" : "border-slate-200 bg-slate-100/80"}`}
        >
          {(["all", "unread"] as const).map((key) => {
            const selected = filter === key;
            const count = key === "all" ? notifications.length : unreadItemsCount;
            return (
              <button
                key={key}
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(key)}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                  selected ? "bg-indigo-600 text-white shadow-md" : dark ? "text-zinc-400 hover:text-zinc-100" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {key === "all" ? "All" : "Unread"}
                <span className={`rounded-full px-1.5 text-[10px] font-bold ${selected ? "bg-white/20 text-white" : dark ? "bg-white/8 text-zinc-400" : "bg-white text-slate-500"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        </div>
      </section>

      <section className={`overflow-hidden rounded-3xl border ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}>
        {loading ? (
          <div className="divide-y divide-slate-100 dark:divide-white/8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex animate-pulse items-start gap-3 px-5 py-4">
                <div className={`h-10 w-10 rounded-xl ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                <div className="flex-1 space-y-2">
                  <div className={`h-3.5 w-1/3 rounded ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                  <div className={`h-3 w-3/4 rounded ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="px-5 py-10 text-center text-sm text-red-500">{error}</p>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <span className={`grid h-14 w-14 place-items-center rounded-2xl ${dark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
              <Bell className="h-6 w-6" />
            </span>
            <p className={`mt-4 text-sm font-semibold ${strong}`}>{filter === "unread" ? "You're all caught up" : "No notifications yet"}</p>
            <p className={`mt-1 max-w-sm text-xs ${muted}`}>
              {filter === "unread" ? "Nothing unread right now." : "Refund credits, announcements and account updates will appear here."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/8">
            {visible.map((item) => {
              const isRefund = item.type === "wallet_refund";
              const isBroadcast = item.type === "broadcast" || item.type === "admin_broadcast";
              const isUnread = !item.readAt;
              const tone = isRefund
                ? dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-600"
                : isBroadcast
                  ? dark ? "bg-violet-500/15 text-violet-300" : "bg-violet-50 text-violet-600"
                  : dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-600";

              return (
                <li
                  key={item.id}
                  className={`group relative flex items-start gap-2.5 px-3 py-2 transition sm:gap-3 sm:px-4 sm:py-2.5 ${
                    isUnread ? (dark ? "bg-indigo-500/[0.06]" : "bg-indigo-50/50") : ""
                  } ${dark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50/70"}`}
                >
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg sm:h-8 sm:w-8 ${tone}`}>
                    {isRefund ? <Wallet className="h-3.5 w-3.5" /> : isBroadcast ? <Radio className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className={`text-[12.5px] font-semibold sm:text-[13px] ${strong}`}>{item.title}</p>
                      {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" title="Unread" aria-label="Unread" />}
                      {isBroadcast && (
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${dark ? "bg-violet-500/15 text-violet-300" : "bg-violet-50 text-violet-700"}`}>Broadcast</span>
                      )}
                      {isRefund && typeof item.amount === "number" && (
                        <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"}`}>
                          +₹{item.amount.toFixed(2)}
                        </span>
                      )}
                    </div>
                    <p className={`mt-0.5 line-clamp-2 text-[11.5px] leading-snug sm:text-xs ${muted}`}>{item.message}</p>
                    <div className={`mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0 text-[10px] sm:mt-1 sm:gap-x-3 sm:text-[10.5px] ${dark ? "text-zinc-500" : "text-slate-400"}`}>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" />
                        {formatDate(item.createdAt)}
                      </span>
                      {item.metadata?.deepLink && (
                        <Link href={item.metadata.deepLink} className="inline-flex items-center gap-1 font-semibold text-indigo-500 hover:underline">
                          Open <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                      {isUnread ? (
                        <button onClick={() => handleMarkSingleRead(item.id)} className="cursor-pointer font-semibold text-indigo-500 hover:underline">
                          Mark as read
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-500">
                          <CheckCircle2 className="h-3 w-3" />
                          Read
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full text-slate-400 sm:h-7 sm:w-7 opacity-60 transition hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
