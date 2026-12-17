"use client";

import { Copy, Users, X } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import styles from "./split.module.css";

type SplitShare = {
  id: string;
  email: string;
  amount: number;
  status: "pending" | "paid" | "closed";
  link: string | null;
};

type SplitState = {
  canCreate: boolean;
  closed: boolean;
  paidAmount: number;
  maxFriends: number;
  shares: SplitShare[];
  emailsSent?: number;
};

const STATUS_LABEL = { pending: "Not paid", paid: "Paid", closed: "Closed" };

/**
 * "Book with friends" for one booking. Renders nothing unless the booking can be
 * split or already has been.
 */
export default function SplitCostButton({
  bookingId,
  seatCount,
  className,
}: {
  bookingId: string;
  seatCount: number;
  className: string;
}) {
  const [state, setState] = useState<SplitState | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [emailText, setEmailText] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setState(await apiFetch<SplitState>(`/splits/booking/${bookingId}`, { notifyOnError: false }));
    } catch {
      // Splitting is optional: the ticket works without it.
    }
  }, [bookingId]);

  useEffect(() => {
    if (seatCount < 2) return;
    void load();
  }, [load, seatCount]);

  if (!state || (!state.canCreate && state.shares.length === 0)) return null;

  const emails = emailText
    .split(/[\s,;]+/)
    .map((email) => email.trim())
    .filter(Boolean);
  const tooMany = emails.length > state.maxFriends;
  const perPerson = Math.floor(Math.round(state.paidAmount * 100) / (emails.length + 1)) / 100;
  const showForm = state.canCreate && (editing || state.shares.length === 0);

  const openDialog = () => {
    setOpen(true);
    void load();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const next = await apiFetch<SplitState>(`/splits/booking/${bookingId}`, {
        method: "POST",
        body: JSON.stringify({ emails }),
      });
      setState(next);
      setEditing(false);
      setEmailText("");
      if (next.emailsSent === emails.length) {
        toast.success("Requests emailed to your friends.");
      } else {
        toast.warning("Some emails were not sent. Copy the links and share them yourself.");
      }
    } catch {
      // apiFetch has already shown the reason.
      void load();
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied.");
    } catch {
      toast.error("Unable to copy. Select the link and copy it yourself.");
    }
  };

  return (
    <>
      <button type="button" onClick={openDialog} className={className}>
        Split cost
      </button>

      {open &&
        createPortal(
          <div className={styles.overlay} onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Book with friends"
              className={`${styles.panel} ${styles.dialog}`}
              onClick={(event) => event.stopPropagation()}
              data-lenis-prevent
            >
              <div className={styles.header}>
                <div>
                  <h3 className={styles.title}>Book with friends</h3>
                  <p className={styles.muted}>
                    You paid ₹{state.paidAmount.toFixed(2)}. Friends pay their equal share into your
                    EpicShow wallet.
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              {!showForm && state.shares.length > 0 && (
                <ul className={styles.list}>
                  {state.shares.map((share) => (
                    <li key={share.id} className={styles.item}>
                      <div className={styles.itemRow}>
                        <span className={styles.email}>{share.email}</span>
                        <span>₹{share.amount.toFixed(2)}</span>
                        <span className={styles[share.status]}>{STATUS_LABEL[share.status]}</span>
                      </div>
                      {share.link && (
                        <div className={styles.linkRow}>
                          <input
                            readOnly
                            value={share.link}
                            className={styles.field}
                            onFocus={(event) => event.target.select()}
                            aria-label={`Payment link for ${share.email}`}
                          />
                          <button
                            type="button"
                            className={styles.secondary}
                            onClick={() => void copyLink(share.link as string)}
                          >
                            <Copy size={14} />
                            Copy
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {showForm && (
                <form onSubmit={handleSubmit}>
                  <label className={styles.label} htmlFor="split-emails">
                    Friends&rsquo; email addresses (up to {state.maxFriends})
                  </label>
                  <textarea
                    id="split-emails"
                    className={`${styles.field} ${styles.textarea}`}
                    value={emailText}
                    onChange={(event) => setEmailText(event.target.value)}
                    placeholder="friend@example.com, another@example.com"
                  />
                  <p className={styles.muted}>
                    {tooMany
                      ? `You can add up to ${state.maxFriends} for this booking.`
                      : emails.length > 0
                        ? `Each friend pays ₹${perPerson.toFixed(2)}. You cover ₹${(
                            state.paidAmount -
                            perPerson * emails.length
                          ).toFixed(2)}.`
                        : "Separate addresses with commas or new lines."}
                  </p>
                  <div className={styles.actions}>
                    <button
                      type="submit"
                      className={styles.primary}
                      disabled={saving || tooMany || emails.length === 0}
                    >
                      <Users size={15} />
                      {saving ? "Sending..." : "Send requests"}
                    </button>
                  </div>
                </form>
              )}

              {state.canCreate && state.shares.length > 0 && (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => setEditing((value) => !value)}
                  >
                    {editing ? "Keep current requests" : "Change friends (old links stop working)"}
                  </button>
                </div>
              )}

              <p className={styles.note}>
                {state.closed
                  ? "This booking was cancelled or refunded, so unpaid requests are closed. Shares already paid stay with you, as the refund goes to you."
                  : "If this booking is cancelled or refunded, unpaid requests close. Shares already paid stay with you, as the refund goes to you."}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
