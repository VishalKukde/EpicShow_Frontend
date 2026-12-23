"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useAuth } from "@/context/AuthContext";
import { useNotificationStore } from "@/store/notificationStore";

type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  amount?: number | null;
  readAt?: string | null;
  createdAt: string;
};

const SUPPORT_CHAT_STORAGE_KEY = "epicshow_support_chat_new_message";
const TOASTED_STORAGE_KEY = "epicshow_toasted_notification_ids";

// Remembered across tabs and browser restarts (localStorage), per account, so an unread
// notification is toasted once ever and not on every new session.
const toastedKey = (userId?: string) => `${TOASTED_STORAGE_KEY}:${userId || "anon"}`;

function getStoredToastedIds(userId?: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(toastedKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function recordToastedId(id: string, userId?: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const current = getStoredToastedIds(userId);
    current.add(id);
    const slice = Array.from(current).slice(-500); // Keep last 500 IDs
    localStorage.setItem(toastedKey(userId), JSON.stringify(slice));
  } catch {
    // Ignore storage issues
  }
}

function isWalletRefund(notification: AppNotification) {
  return notification.type === "wallet_refund";
}

function setSupportChatUnread(value: boolean) {
  if (typeof window === "undefined") return;
  if (value) {
    window.localStorage.setItem(SUPPORT_CHAT_STORAGE_KEY, "1");
    window.dispatchEvent(new CustomEvent("support-chat:new-message"));
    return;
  }

  window.localStorage.removeItem(SUPPORT_CHAT_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent("support-chat:read"));
}

export default function NotificationBridge() {
  const { user, accessToken } = useAuth();
  const seenIds = useRef<Set<string>>(new Set());
  const socketRef = useRef<Socket | null>(null);

  const fetchUnreadCount = useNotificationStore((s) => s.fetchUnreadCount);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  useEffect(() => {
    let cancelled = false;

    // Load previously toasted IDs (persisted per user) so each notification toasts only once
    const userId = user?.id;
    getStoredToastedIds(userId).forEach((id) => seenIds.current.add(id));

    // A notification is marked read as soon as it has been shown, so it never comes back
    // as a toast or stays counted as unread.
    const markReadSupportChat = async (ids: string[]) => {
      if (!ids.length) return;
      try {
        const res = await apiFetch<{ unreadCount?: number }>("/notifications/read", {
          method: "PATCH",
          body: JSON.stringify({ ids }),
          notifyOnError: false,
        });
        if (typeof res?.unreadCount === "number") setUnreadCount(res.unreadCount);
        else void fetchUnreadCount();
      } catch {
        // Best-effort
      }
    };

    const handleIncomingNotification = (
      notification: AppNotification
    ) => {
      if (!notification?.id) return;

      const alreadySeen = seenIds.current.has(notification.id);
      if (alreadySeen) return;

      seenIds.current.add(notification.id);
      recordToastedId(notification.id, userId);

      const safeMessage =
        typeof notification.message === "string" ? notification.message.trim() : "";
      const isChatPage =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/profile/chat");

      if (notification.type === "support_chat") {
        if (!isChatPage) {
          setSupportChatUnread(true);
          if (safeMessage) {
            toast.info(safeMessage);
          }
        }
        void markReadSupportChat([notification.id]);
        return;
      }

      // Display existing alert/toast
      if (isWalletRefund(notification)) {
        toast.walletCredit(safeMessage || notification.title);
      } else if (safeMessage || notification.title) {
        toast.info(
          safeMessage || notification.title,
          safeMessage ? notification.title : undefined
        );
      }

      // Shown once, so mark it read right away. The unread count comes back from the server.
      void markReadSupportChat([notification.id]);

      // Dispatch global event so active pages (like /profile/notifications) can react instantly
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("epicshow:notification:new", {
            detail: { ...notification, readAt: notification.readAt ?? new Date().toISOString() },
          })
        );
      }
    };

    const fetchUnread = async () => {
      try {
        const [notifData, countData] = await Promise.all([
          apiFetch<{ notifications?: AppNotification[]; unreadCount?: number }>(
            "/notifications?unread=true&limit=10",
            { notifyOnError: false }
          ),
          apiFetch<{ unreadCount?: number }>("/notifications/unread-count", {
            notifyOnError: false,
          }).catch(() => null),
        ]);

        if (cancelled) return;

        // Synchronize unread badge count
        const totalUnread =
          typeof countData?.unreadCount === "number"
            ? countData.unreadCount
            : typeof notifData?.unreadCount === "number"
            ? notifData.unreadCount
            : notifData?.notifications?.length || 0;

        setUnreadCount(totalUnread);

        // Toast unread notifications that haven't been shown in this session
        (notifData?.notifications || [])
          .reverse()
          .forEach((n) => handleIncomingNotification(n));
      } catch {
        // Keep quiet if notification fetch has a transient problem
      }
    };

    if (!user?.id) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      seenIds.current.clear();
      setUnreadCount(0);
      return;
    }

    void fetchUnread();

    const socket = io(process.env.NEXT_PUBLIC_API_URL || "", {
      auth: { token: accessToken || "" },
      withCredentials: true,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 20,
      forceNew: true,
    });

    socketRef.current = socket;

    socket.on("notification:new", (data: AppNotification) => {
      handleIncomingNotification(data);
    });

    socket.on("notification:read", (payload: { unreadCount?: number }) => {
      if (typeof payload?.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      } else {
        void fetchUnreadCount();
      }
    });

    socket.on("connect", () => {
      void fetchUnread();
    });

    return () => {
      cancelled = true;
      socket.off("notification:new");
      socket.off("notification:read");
      socket.off("connect");
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [accessToken, user?.id, fetchUnreadCount, setUnreadCount]);

  return null;
}
