"use client";

import { useEffect, useState } from "react";
import { BellRing, Check } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import styles from "./NotifyMeButton.module.css";

type NotifyMeButtonProps = {
  type: "soldout" | "release";
  category: "movie" | "sport" | "gaming";
  itemId: string;
  /** Movie shows only. */
  cinemaId?: string | null;
  date?: string | null;
  slot?: string | null;
};

export default function NotifyMeButton({
  type,
  category,
  itemId,
  cinemaId,
  date,
  slot,
}: NotifyMeButtonProps) {
  const { user } = useAuth();
  const userId = user?.id;
  const target = {
    type,
    category,
    itemId,
    ...(cinemaId && date && slot ? { cinemaId, date, slot } : {}),
  };
  const query = new URLSearchParams(target).toString();
  const key = `${userId}:${query}`;
  // Remembers which show and user the answer belongs to.
  const [subscribedKey, setSubscribedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const subscribed = Boolean(userId) && subscribedKey === key;
  // Catalog rows that are not ours (for example TMDB ids) cannot be subscribed to.
  const validItem = /^[a-f\d]{24}$/i.test(itemId);

  useEffect(() => {
    if (!userId || !validItem) return;
    let active = true;
    apiFetch<{ subscribed: boolean }>(`/alerts?${query}`, { notifyOnError: false })
      .then((data) => {
        if (active && data.subscribed) setSubscribedKey(`${userId}:${query}`);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId, validItem, query]);

  if (!validItem) return null;

  const handleClick = async () => {
    if (!userId) {
      toast.warning("Log in to get notified.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/alerts", {
        method: subscribed ? "DELETE" : "POST",
        body: JSON.stringify(target),
      });
      setSubscribedKey(subscribed ? null : key);
      toast.success(subscribed ? "Alert removed." : "We will notify you.");
    } catch {
      // apiFetch already showed the error.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        onClick={handleClick}
        disabled={saving}
        aria-pressed={subscribed}
        className={`${styles.button} ${subscribed ? styles.subscribed : ""}`}
      >
        {subscribed ? <Check size={14} /> : <BellRing size={14} />}
        {subscribed ? "Alert on - tap to remove" : "Notify me"}
      </button>
      <span className={styles.hint}>
        {type === "release"
          ? "Get an alert when this movie releases."
          : "Sold out. Get an alert if a cancellation frees a seat."}
      </span>
    </div>
  );
}
