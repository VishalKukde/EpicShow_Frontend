"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import styles from "@/components/split/split.module.css";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";

type Share = {
  organiserName: string;
  title: string;
  when: string;
  amount: number;
  status: "pending" | "paid" | "closed";
  isOrganiser: boolean;
  paidByYou: boolean;
  walletBalance: number;
};

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayCtor = new (options: {
  key: string | undefined;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => Promise<void>;
  modal?: { ondismiss?: () => void };
}) => { open: () => void };

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

export default function SplitPaymentPage() {
  const { token } = useParams<{ token: string }>();
  const { user, loading, updateUser } = useAuth();
  const router = useRouter();
  const userId = user?.id;

  const [share, setShare] = useState<Share | null>(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  const endpoint = `/splits/pay/${encodeURIComponent(token)}`;

  // Friends arrive from an email, so come back here after signing in.
  useEffect(() => {
    if (!loading && !userId) {
      router.replace(`/login?redirect=${encodeURIComponent(`/split/${token}`)}`);
    }
  }, [loading, userId, router, token]);

  const load = useCallback(async () => {
    try {
      setShare(await apiFetch<Share>(endpoint, { notifyOnError: false }));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load this request");
    }
  }, [endpoint]);

  useEffect(() => {
    if (userId) void load();
  }, [load, userId]);

  useEffect(() => {
    if (document.querySelector(`script[src="${CHECKOUT_SRC}"]`)) return;
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const payWithWallet = async () => {
    setPaying(true);
    try {
      const result = await apiFetch<{ walletBalance: number }>(`${endpoint}/wallet`, {
        method: "POST",
      });
      updateUser({ walletBalance: result.walletBalance });
      toast.success("Your share is paid.");
    } catch {
      // apiFetch has already shown the reason.
    } finally {
      await load();
      setPaying(false);
    }
  };

  const payWithRazorpay = async () => {
    const Razorpay = (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;
    if (!Razorpay) {
      toast.error("The payment window is still loading. Please try again.");
      return;
    }

    setPaying(true);
    try {
      const order = await apiFetch<{ orderId: string; amountPaise: number; currency: string }>(
        `${endpoint}/order`,
        { method: "POST" },
      );

      new Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY,
        amount: order.amountPaise,
        currency: order.currency,
        name: "EpicShow",
        description: "Your share of a booking",
        order_id: order.orderId,
        handler: async (response) => {
          try {
            await apiFetch(`${endpoint}/verify`, {
              method: "POST",
              body: JSON.stringify(response),
            });
            toast.success("Your share is paid.");
          } catch {
            // apiFetch has already shown the reason.
          } finally {
            await load();
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      }).open();
    } catch {
      await load();
      setPaying(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        {!share ? (
          <p className={styles.muted}>{error || "Loading..."}</p>
        ) : (
          <>
            <h1 className={styles.title}>{share.title}</h1>
            <p className={styles.muted}>
              {share.when && <>{share.when}. </>}
              {share.isOrganiser ? "You booked this." : `${share.organiserName} booked this.`}
            </p>
            <p className={styles.amount}>₹{share.amount.toFixed(2)}</p>

            {share.status === "paid" ? (
              <p className={styles.paid}>{share.paidByYou ? "Paid by you" : "Paid"}</p>
            ) : share.status === "closed" ? (
              <p className={styles.muted}>This request is closed. No payment is needed here.</p>
            ) : share.isOrganiser ? (
              <p className={styles.muted}>
                This is your own request. Send the link to your friend so they can pay.
              </p>
            ) : (
              <>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={payWithWallet}
                    disabled={paying || share.walletBalance < share.amount}
                  >
                    Pay from wallet (balance ₹{share.walletBalance.toFixed(2)})
                  </button>
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={payWithRazorpay}
                    disabled={paying}
                  >
                    Pay with Razorpay
                  </button>
                </div>
                <p className={styles.note}>
                  Your money goes to {share.organiserName}&rsquo;s EpicShow wallet. It does not buy
                  you a separate ticket. If the booking is cancelled or refunded after you pay, the
                  refund goes to {share.organiserName}, so settle it with them.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
