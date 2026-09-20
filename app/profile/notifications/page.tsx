"use client";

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

  return (
    <div className="space-y-5 px-3 py-2 pb-6 select-none sm:px-4 lg:px-0">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-b pb-4 border-slate-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <h1
              className={`text-xl sm:text-2xl font-black tracking-tight ${
                dark ? "text-zinc-50" : "text-slate-900"
              } dark:text-white`}
            >
              Notifications
            </h1>
            {unreadItemsCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[11px] font-black text-rose-500">
                {unreadItemsCount} new
              </span>
            )}
          </div>
          <p
            className={`text-xs font-medium mt-0.5 ${
              dark ? "text-zinc-400" : "text-slate-500"
            } dark:text-zinc-400`}
          >
            Stay updated with refund credits, announcements, special offers, and booking alerts. Notifications are auto-deleted after 20 days.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadItemsCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>{markingAll ? "Marking..." : "Mark all as read"}</span>
            </button>
          )}

          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
              dark
                ? "bg-zinc-800 text-zinc-300 border border-zinc-700/60"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {notifications.length} {notifications.length === 1 ? "update" : "updates"}
          </span>
        </div>
      </div>

      <section
        className={`rounded-2xl border p-5 shadow-sm ${
          dark ? "border-zinc-800 bg-[#18181b]" : "border-gray-200 bg-white"
        } dark:bg-[#18181b] dark:border-zinc-800`}
      >
        {loading ? (
          <p
            className={`py-10 text-center text-sm ${
              dark ? "text-zinc-400" : "text-gray-500"
            } dark:text-zinc-400`}
          >
            Loading notifications...
          </p>
        ) : error ? (
          <p className="py-10 text-center text-sm text-red-500">{error}</p>
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-500">
              <Bell className="h-6 w-6" />
            </div>
            <p
              className={`text-sm font-semibold ${
                dark ? "text-zinc-300" : "text-slate-700"
              }`}
            >
              No notifications yet
            </p>
            <p
              className={`mt-1 text-xs ${
                dark ? "text-zinc-500" : "text-slate-400"
              }`}
            >
              Broadcast messages, refund credits, and account updates will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => {
              const isRefund = item.type === "wallet_refund";
              const isBroadcast =
                item.type === "broadcast" || item.type === "admin_broadcast";
              const isUnread = !item.readAt;

              return (
                <article
                  key={item.id}
                  className={`relative rounded-xl border p-4 transition-all ${
                    isUnread
                      ? dark
                        ? "border-indigo-500/40 bg-indigo-950/20 shadow-xs"
                        : "border-indigo-200 bg-indigo-50/40 shadow-xs"
                      : dark
                      ? "border-zinc-800 bg-zinc-900/60"
                      : "border-gray-200 bg-gray-50/80"
                  } dark:border-zinc-800`}
                >
                  {/* Unread indicator dot */}
                  {isUnread && (
                    <span
                      className="absolute left-2 top-2 h-2 w-2 rounded-full bg-rose-500"
                      title="Unread notification"
                    />
                  )}

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`rounded-lg p-2 border ${
                          isRefund
                            ? "text-emerald-700 border-emerald-500 dark:text-emerald-400 dark:border-emerald-800/60 dark:bg-emerald-950/40"
                            : isBroadcast
                            ? "text-purple-700 border-purple-500 dark:text-purple-300 dark:border-purple-800/60 dark:bg-purple-950/40"
                            : "text-indigo-700 border-indigo-500 dark:text-indigo-300 dark:border-indigo-800/60 dark:bg-indigo-950/40"
                        }`}
                      >
                        {isRefund ? (
                          <Wallet className="h-4 w-4" />
                        ) : isBroadcast ? (
                          <Radio className="h-4 w-4 animate-pulse" />
                        ) : (
                          <Bell className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`font-semibold ${
                              dark ? "text-zinc-100" : "text-gray-900"
                            } dark:text-white`}
                          >
                            {item.title}
                          </p>

                          {isBroadcast && (
                            <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 text-[10px] font-extrabold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                              Broadcast
                            </span>
                          )}

                          {isRefund && typeof item.amount === "number" && (
                            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                              +₹{item.amount.toFixed(2)}
                            </span>
                          )}
                        </div>

                        <p
                          className={`mt-1 text-sm ${
                            dark ? "text-zinc-400" : "text-gray-600"
                          } dark:text-zinc-400`}
                        >
                          {item.message}
                        </p>

                        {/* Deep link if available */}
                        {item.metadata?.deepLink && (
                          <div className="mt-2.5">
                            <Link
                              href={item.metadata.deepLink}
                              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              <span>Explore Now</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      className={`flex flex-wrap items-center gap-3 text-xs ${
                        dark ? "text-zinc-500" : "text-gray-500"
                      } dark:text-zinc-400`}
                    >
                      {isUnread ? (
                        <button
                          onClick={() => handleMarkSingleRead(item.id)}
                          className="cursor-pointer text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Mark as read
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Read
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" />
                        {formatDate(item.createdAt)}
                      </span>

                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        title="Delete notification"
                        aria-label="Delete notification"
                        className="cursor-pointer rounded-md p-1 text-rose-500 hover:bg-rose-500/10 transition disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
