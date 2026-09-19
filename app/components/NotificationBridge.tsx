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

function getStoredToastedIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(TOASTED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function recordToastedId(id: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const current = getStoredToastedIds();
    current.add(id);
    const slice = Array.from(current).slice(-200); // Keep last 200 IDs
    sessionStorage.setItem(TOASTED_STORAGE_KEY, JSON.stringify(slice));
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
  const incrementUnreadCount = useNotificationStore((s) => s.incrementUnreadCount);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  useEffect(() => {
    let cancelled = false;

    // Load previously toasted IDs from sessionStorage to prevent spamming on reload
    const toastedInSession = getStoredToastedIds();
    toastedInSession.forEach((id) => seenIds.current.add(id));

    const markReadSupportChat = async (ids: string[]) => {
      if (!ids.length) return;
      try {
        await apiFetch("/notifications/read", {
          method: "PATCH",
          body: JSON.stringify({ ids }),
          notifyOnError: false,
        });
      } catch {
        // Best-effort
      }
    };

    const handleIncomingNotification = (
      notification: AppNotification,
      isRealtimeSocket = false
    ) => {
      if (!notification?.id) return;

      const alreadySeen = seenIds.current.has(notification.id);
      if (alreadySeen) return;

      seenIds.current.add(notification.id);
      recordToastedId(notification.id);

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

      // If this arrived via real-time WebSocket, increment unread count and notify UI
      if (isRealtimeSocket) {
        incrementUnreadCount(1);
      }

      // Dispatch global event so active pages (like /profile/notifications) can react instantly
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("epicshow:notification:new", { detail: notification })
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
          .forEach((n) => handleIncomingNotification(n, false));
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
      handleIncomingNotification(data, true);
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
  }, [accessToken, user?.id, fetchUnreadCount, incrementUnreadCount, setUnreadCount]);

  return null;
}
