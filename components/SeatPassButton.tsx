"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Send, Trash2, UserPlus, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import styles from "./SeatPassButton.module.css";

type Pass = { id: string; name: string; seats: string[]; used: boolean; token: string };
type Summary = { mine: string[]; used: string[]; passes: Pass[]; valid?: boolean; reason?: string | null };

const linkOf = (token: string) => `${window.location.origin}/ticket/pass/${token}`;

/** Sends some of a booking's seats to a friend, each as an entry code of their own. */
export default function SeatPassButton({ bookingId, seatCount, className }: { bookingId: string; seatCount: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Summary | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  useEscapeKey(open, () => setOpen(false));

  // With a single seat there is nothing to hand out: use it yourself.
  if (seatCount < 2) return null;

  const fail = (error: unknown) => toast.error(error instanceof Error ? error.message : "Something went wrong");

  const show = async () => {
    setOpen(true);
    setData(null);
    setPicked([]);
    try {
      setData(await apiFetch<Summary>(`/tickets/passes/${bookingId}`, { notifyOnError: false }));
    } catch (error) {
      setOpen(false);
      fail(error);
    }
  };

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(linkOf(token));
      toast.success("Link copied. Send it to your friend.");
    } catch {
      toast.error("Could not copy the link on this device.");
    }
  };

  const send = async (pass: Pass) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Your EpicShow ticket", text: "Here is your seat. Show this code at the entrance.", url: linkOf(pass.token) });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copy(pass.token);
  };

  const create = async () => {
    setBusy(true);
    try {
      setData(await apiFetch<Summary>("/tickets/passes", { method: "POST", notifyOnError: false, body: JSON.stringify({ bookingId, seats: picked, name }) }));
      setPicked([]);
      setName("");
      toast.success("Pass created. Now send it to your friend.");
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async (pass: Pass) => {
    setBusy(true);
    try {
      setData(await apiFetch<Summary>(`/tickets/passes/${pass.id}`, { method: "DELETE", notifyOnError: false }));
      toast.success("Pass withdrawn. The seats are back on your ticket.");
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const shareable = data ? data.mine.filter((s) => !data.used.includes(s)) : [];

  return (
    <>
      <button type="button" onClick={show} className={className || "inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 px-6 py-2.5 text-sm font-semibold text-gray-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gray-100 hover:shadow-md"}>
        <UserPlus size={16} />
        Send a seat
      </button>

      {open && createPortal(
        <div className={styles.overlay} onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Send a seat to a friend" className={styles.sheet} onClick={(e) => e.stopPropagation()}>
            <div className={styles.head}>
              <div>
                <h3 className={styles.title}>Send a seat to a friend</h3>
                <p className={styles.note}>They get their own entry code for that seat. Your code then admits only the seats you keep.</p>
              </div>
              <button type="button" className={styles.icon} onClick={() => setOpen(false)} aria-label="Close"><X size={16} /></button>
            </div>

            {!data && <div className="skeleton mt-4 h-28 rounded-2xl" role="status" aria-label="Loading" />}

            {data && data.valid === false && <p className={styles.note}>{data.reason}</p>}

            {data && data.valid !== false && (
              shareable.length > 0 && data.mine.length > 1 ? (
                <>
                  <p className={styles.label}>Pick seats</p>
                  <div className={styles.seats}>
                    {shareable.map((seat) => {
                      const on = picked.includes(seat);
                      return (
                        <button key={seat} type="button" aria-pressed={on} className={`${styles.seat} ${on ? styles.picked : ""}`} onClick={() => setPicked((list) => (on ? list.filter((s) => s !== seat) : [...list, seat]))}>
                          {seat}
                        </button>
                      );
                    })}
                  </div>
                  <input className={styles.input} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Friend's name (optional)" aria-label="Friend's name" />
                  <button type="button" className={styles.primary} disabled={busy || !picked.length || picked.length >= data.mine.length} onClick={create}>
                    {picked.length >= data.mine.length && picked.length > 0 ? "Keep at least one seat for yourself" : "Create pass"}
                  </button>
                </>
              ) : (
                <p className={styles.note} style={{ marginTop: 16 }}>You have no more seats to hand out.</p>
              )
            )}

            {data && data.passes.length > 0 && (
              <>
                <p className={styles.label}>Sent</p>
                {data.passes.map((pass) => (
                  <div key={pass.id} className={styles.pass}>
                    <span className={styles.passText}>
                      {pass.name || "Friend"}
                      <small>{pass.seats.join(", ")}{pass.used ? " · entered" : ""}</small>
                    </span>
                    {!pass.used && (
                      <>
                        <button type="button" className={styles.icon} onClick={() => send(pass)} aria-label="Send link" title="Send link"><Send size={15} /></button>
                        <button type="button" className={styles.icon} onClick={() => copy(pass.token)} aria-label="Copy link" title="Copy link"><Copy size={15} /></button>
                        <button type="button" className={styles.icon} disabled={busy} onClick={() => withdraw(pass)} aria-label="Withdraw pass" title="Withdraw"><Trash2 size={15} /></button>
                      </>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
