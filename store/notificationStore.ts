"use client";

import { create } from "zustand";
import { apiFetch } from "@/lib/api";

type NotificationState = {
  unreadCount: number;
  loading: boolean;
  setUnreadCount: (count: number) => void;
  incrementUnreadCount: (by?: number) => void;
  decrementUnreadCount: (by?: number) => void;
  fetchUnreadCount: () => Promise<void>;
  markAllRead: () => Promise<void>;
  markRead: (ids: string[]) => Promise<void>;
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  unreadCount: 0,
  loading: false,

  setUnreadCount: (count: number) => {
    const safeCount = Math.max(0, count);
    set({ unreadCount: safeCount });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("epicshow:notifications:count", { detail: safeCount })
      );
    }
  },

  incrementUnreadCount: (by = 1) => {
    const next = Math.max(0, get().unreadCount + by);
    set({ unreadCount: next });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("epicshow:notifications:count", { detail: next })
      );
    }
  },

  decrementUnreadCount: (by = 1) => {
    const next = Math.max(0, get().unreadCount - by);
    set({ unreadCount: next });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("epicshow:notifications:count", { detail: next })
      );
    }
  },

  fetchUnreadCount: async () => {
    try {
      set({ loading: true });
      const data: { unreadCount?: number } = await apiFetch(
        "/notifications/unread-count",
        { notifyOnError: false }
      );
      if (typeof data.unreadCount === "number") {
        const count = Math.max(0, data.unreadCount);
        set({ unreadCount: count });
      }
    } catch {
      // Best-effort
    } finally {
      set({ loading: false });
    }
  },

  markAllRead: async () => {
    try {
      const data: { unreadCount?: number } = await apiFetch("/notifications/read", {
        method: "PATCH",
        body: JSON.stringify({ all: true }),
        notifyOnError: false,
      });
      const count = typeof data?.unreadCount === "number" ? Math.max(0, data.unreadCount) : 0;
      set({ unreadCount: count });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("epicshow:notifications:read-all"));
      }
    } catch {
      // Best-effort
    }
  },

  markRead: async (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    try {
      const data: { unreadCount?: number } = await apiFetch("/notifications/read", {
        method: "PATCH",
        body: JSON.stringify({ ids }),
        notifyOnError: false,
      });
      if (typeof data?.unreadCount === "number") {
        set({ unreadCount: Math.max(0, data.unreadCount) });
      } else {
        get().decrementUnreadCount(ids.length);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("epicshow:notifications:read-ids", { detail: ids })
        );
      }
    } catch {
      // Best-effort
    }
  },
}));
