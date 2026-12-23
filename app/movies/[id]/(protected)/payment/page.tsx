"use client";

import { startTransition, useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { ArrowRight, CreditCard, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import luxStyles from "../../components/cinemas.module.css";
import styles from "../review/review.module.css";
import { useBookingStore } from "@/store/bookingStore";
import { usePaymentStore } from "@/store/paymentStore";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import CheckoutNavbar from "@/components/checkout/CheckoutNavbar";
import {
  getDisabledPaymentMethods,
  persistPaymentPreferences,
  resolvePreferredPaymentMethod,
  resolveWalletFallbackMethod,
} from "@/lib/paymentPreferences";
import type { PaymentMethod } from "@/types/Auth";
import { SectionBookingGuard } from "@/components/section/SectionBookingGate";

const PaymentPage = () => {
  const router = useRouter();
  const params = useParams();
  const movieId = String(params?.id ?? "");
  const { user, updateUser } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState("Confirming your payment...");
  const [actionError, setActionError] = useState<string | null>(null);

  const { verifiedAmount, loading, error } = usePaymentStore();
  const { item, seats, venueId, venue, date, slot, appliedCoupon, type, redeemReward, food } =
    useBookingStore();
  const [method, setMethod] = useState<PaymentMethod>("upi");

  const payableAmount = Number(verifiedAmount ?? 0);
  const walletBalance = Number(user?.walletBalance ?? 0);
  const walletInsufficient = method === "wallet" && walletBalance < payableAmount;
  const disabledMethods = getDisabledPaymentMethods(user);

  useEffect(() => {
    setMethod(resolvePreferredPaymentMethod(user, payableAmount));
  }, [payableAmount, user?.preferences?.payment, user?.walletBalance]);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Nothing to pay for (direct visit, expired hold, finished booking): go back.
  useEffect(() => {
    if (isProcessing) return;

    // Read the stores directly: during hydration the hook values are still empty.
    const booking = useBookingStore.getState();
    const payment = usePaymentStore.getState();
    if (payment.loading) return;

    if (!booking.item?._id || booking.seats.length === 0 || payment.verifiedAmount === null) {
      router.replace(`/movies/${movieId}`);
    }
  }, [isProcessing, item, seats, verifiedAmount, loading, movieId, router]);

  const payButtonLabel = useMemo(() => {
    if (loading) return "Preparing payment...";
    if (method === "wallet") return `Pay via Wallet ₹${payableAmount.toFixed(2)}`;
    return `Pay ₹${payableAmount.toFixed(2)}`;
  }, [loading, method, payableAmount]);

  const goToSuccess = (bookingId: string) => {
    startTransition(() => {
      router.replace(`/movies/${item?._id}/payment/success/${bookingId}`);
    });
  };

  const goToFailed = (bookingId: string) => {
    startTransition(() => {
      router.replace(`/movies/${item?._id}/payment/failed/${bookingId}`);
    });
  };

  const handleSelectMethod = (nextMethod: PaymentMethod) => {
    setActionError(null);

    if (disabledMethods[nextMethod]) return;

    if (nextMethod === "wallet" && walletBalance < payableAmount) {
      const fallbackMethod = resolveWalletFallbackMethod(user, payableAmount);
      setMethod(fallbackMethod);
      setActionError(
        `Wallet balance is low. We selected your last used payment method: ${fallbackMethod.toUpperCase()}.`
      );
      return;
    }

    setMethod(nextMethod);
  };

  const markLastUsedPaymentMethod = async () => {
    try {
      await persistPaymentPreferences({
        preferences: { lastUsedMethod: method },
        updateUser,
      });
    } catch (err) {
      console.error("Failed to update last used payment method", err);
    }
  };

  const handlePayment = async () => {
    try {
      setActionError(null);

      if (!seats.length) {
        setActionError("No seats selected.");
        return;
      }

      if (!user?.id) {
        setActionError("Session expired. Please login again.");
        return;
      }

      if (disabledMethods[method]) {
        setActionError("This payment method is disabled. Please enable another method from payment settings.");
        return;
      }

      if (method === "wallet" && walletBalance < payableAmount) {
        const fallbackMethod = resolveWalletFallbackMethod(user, payableAmount);
        setMethod(fallbackMethod);
        setActionError(
          `Wallet balance is low. We selected your last used payment method: ${fallbackMethod.toUpperCase()}.`
        );
        return;
      }

      setIsProcessing(true);
      setProcessingMessage("Creating your secure order...");

      const orderData = await apiFetch("/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cinemaId: venueId!,
          movieId: item?._id,
          showDate: date,
          showSlot: slot,
          seatIds: seats.map((s) => s.id),
          coupon: appliedCoupon || null,
          redeemReward,
          food: food.map((line) => ({ itemId: line.itemId, qty: line.qty })),
          showType: type,
          userId: user.id,
        }),
      });

      if (method === "wallet") {
        setProcessingMessage("Processing wallet payment...");

        const walletResult = await apiFetch("/payment/wallet-pay", {
          method: "POST",
          body: JSON.stringify({
            bookingId: orderData.bookingId,
          }),
        });

        if (typeof walletResult?.walletBalance === "number") {
          updateUser({ walletBalance: walletResult.walletBalance });
        }
        if (typeof walletResult?.earnedPoints === "number") {
          const prevRewardPoints = Number(user?.rewardPoints ?? 0);
          updateUser({ rewardPoints: prevRewardPoints + walletResult.earnedPoints });
        }
        await markLastUsedPaymentMethod();
        await fetch("/api/wallet/transactions/revalidate", { method: "POST" });

        setProcessingMessage("Getting booking details...");
        useBookingStore.getState().resetBooking();
        usePaymentStore.getState().resetPayment();
        goToSuccess(orderData.bookingId);
        return;
      }

      setIsProcessing(false);

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY,
        amount: orderData.amount * 100,
        currency: "INR",
        order_id: orderData.razorpayOrderId,
        name: "Epic Show",
        description: `Payment for ${item?.name || "movie tickets"}`,
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
          ...(user?.phone && /^\d{10}$/.test(String(user.phone))
            ? { contact: String(user.phone) }
            : {}),
        },
        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          setIsProcessing(true);
          setProcessingMessage("Verifying your payment...");

          try {
            const verification = await apiFetch("/payment/verify", {
              method: "POST",
              body: JSON.stringify({
                bookingId: orderData.bookingId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            if (typeof verification?.earnedPoints === "number") {
              const prevRewardPoints = Number(user?.rewardPoints ?? 0);
              updateUser({
                rewardPoints: prevRewardPoints + verification.earnedPoints,
              });
            }
            await markLastUsedPaymentMethod();
            await fetch("/api/wallet/transactions/revalidate", { method: "POST" });

            setProcessingMessage("Getting booking details...");
            useBookingStore.getState().resetBooking();
            usePaymentStore.getState().resetPayment();
            goToSuccess(orderData.bookingId);
          } catch {
            // The amount may have been returned to the wallet instead.
            try {
              const profile = await apiFetch("/profile/me", { notifyOnError: false });
              updateUser({ walletBalance: profile.user.walletBalance });
              await fetch("/api/wallet/transactions/revalidate", { method: "POST" });
            } catch (refreshErr) {
              console.error("Failed to refresh wallet balance", refreshErr);
            }
            goToFailed(orderData.bookingId);
          }
        },
        modal: {
          ondismiss: async function () {
            setIsProcessing(true);
            setProcessingMessage("Cancelling your payment...");

            try {
              await apiFetch("/payment/fail", {
                method: "POST",
                body: JSON.stringify({
                  bookingId: orderData.bookingId,
                }),
              });
            } catch (dismissErr) {
              console.error("Failed to update payment status", dismissErr);
            } finally {
              useBookingStore.getState().resetBooking();
              usePaymentStore.getState().resetPayment();
              goToFailed(orderData.bookingId);
            }
          },
        },
        theme: {
          color: "#4f46e5",
        },
      };

      const razorpayCtor = (
        window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }
      ).Razorpay;
      const razor = new razorpayCtor(options);
      razor.open();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unable to process payment";
      setActionError(message);
      setIsProcessing(false);
    }
  };

  if (isProcessing) {
    return (
      <div className={`${luxStyles.lux} fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm`}>
        <div role="status" className={`${styles.card} w-full max-w-sm text-center`}>
          <div className={styles.spinner} />
          <p className="mt-4 text-base font-semibold">Please wait</p>
          <p className={`mt-1 text-sm ${luxStyles.muted}`}>{processingMessage}</p>
        </div>
      </div>
    );
  }

  if (verifiedAmount === null && !loading) {
    return (
      <div className={`${luxStyles.lux} flex min-h-screen items-center justify-center bg-background`}>
        <p className={luxStyles.muted}>Preparing payment...</p>
      </div>
    );
  }

  const showDate = date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
    : "-";

  const methods = [
    { value: "upi" as const, title: "Instant UPI", desc: "Google Pay, PhonePe, Paytm, BHIM", Icon: Smartphone },
    { value: "card" as const, title: "Credit / Debit Card", desc: "Visa, Mastercard, RuPay, American Express", Icon: CreditCard },
    {
      value: "wallet" as const,
      title: "Epic Wallet",
      desc: `Balance ₹${walletBalance.toFixed(2)}${walletBalance < payableAmount ? " · not enough for this booking" : ""}`,
      Icon: Wallet,
    },
  ].filter((option) => !disabledMethods[option.value]);

  return (
    <div className={`${luxStyles.lux} min-h-screen select-none bg-background px-4 pb-10 pt-22`}>
      <CheckoutNavbar
        backUrl={`/movies/${item?._id}/review`}
        title="Payment Options"
        badgeText="Step 3 of 3 • Finalize Order"
      />

      <main className={styles.layout}>
        <div className="space-y-3">
          {/* Ticket */}
          <section className={styles.card}>
            <div className="flex items-start gap-4">
              <div className={styles.poster}>
                <Image src={item?.imageUrl || "/dummy.webp"} alt={item?.name || "Movie"} fill sizes="72px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-xl font-bold">{item?.name || "Movie Ticket"}</h1>
                <p className={`truncate text-xs ${luxStyles.muted}`}>
                  {[item?.language, Array.isArray(item?.genre) ? item.genre.join(", ") : item?.genre].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-2 truncate text-sm font-semibold">{venue || "Cinema"}</p>
                <p className={`text-sm ${luxStyles.muted}`}>
                  {showDate} · {slot || "-"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {seats.map((seat) => (
                    <span key={seat.id} className={styles.seat}>
                      {seat.id}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Payment method */}
          <section className={styles.card}>
            <h2 className={styles.label}>Choose how to pay</h2>
            <div role="radiogroup" aria-label="Payment method" className="mt-3 space-y-2">
              {methods.map(({ value, title, desc, Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={method === value}
                  onClick={() => handleSelectMethod(value)}
                  className={`${styles.method} ${method === value ? styles.methodOn : ""}`}
                >
                  <span className={styles.offerIcon}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className={`block text-xs ${luxStyles.muted}`}>{desc}</span>
                  </span>
                  <span className={styles.radio} />
                </button>
              ))}
            </div>
          </section>

          {(error || actionError) && (
            <p role="alert" className={styles.error}>
              {actionError || error}
            </p>
          )}

          {walletInsufficient && (
            <p role="alert" className={styles.error}>
              Wallet balance is too low for this booking. Please choose UPI or card.
            </p>
          )}
        </div>

        {/* Price summary */}
        <aside className={`${styles.card} lg:sticky lg:top-24`}>
          <h2 className={styles.label}>Price summary</h2>

          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className={luxStyles.muted}>Seats</span>
              <span>{seats.length}</span>
            </div>
            {food.length > 0 && (
              <div className="flex justify-between">
                <span className={luxStyles.muted}>Food ({food.reduce((n, l) => n + l.qty, 0)} items)</span>
                <span>₹{food.reduce((sum, l) => sum + l.price * l.qty, 0)}</span>
              </div>
            )}
            {appliedCoupon && (
              <div className={`flex justify-between ${styles.saving}`}>
                <span>Coupon {appliedCoupon.code}</span>
                <span>-₹{appliedCoupon.off.toFixed(2)}</span>
              </div>
            )}
            {redeemReward && (
              <div className={`flex justify-between ${styles.saving}`}>
                <span>Reward points</span>
                <span>Applied</span>
              </div>
            )}
          </div>

          <div className={styles.tear} />

          <div className="flex items-end justify-between">
            <span className="font-semibold">Total payable</span>
            <span className="text-2xl font-bold">₹{payableAmount.toFixed(2)}</span>
          </div>

          <button
            type="button"
            onClick={handlePayment}
            disabled={loading || walletInsufficient}
            className={`${luxStyles.cta} mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {payButtonLabel}
            <ArrowRight size={18} />
          </button>

          <p className={`mt-3 flex items-center justify-center gap-1.5 text-xs ${luxStyles.muted}`}>
            <ShieldCheck size={14} />
            256-bit encrypted, processed by Razorpay
          </p>
        </aside>
      </main>
    </div>
  );
};

export default function PaymentPageRoute() {
  const params = useParams();
  const id = String(params?.id ?? "");

  return (
    <SectionBookingGuard section="movies" backHref={`/movies/${id}`} backLabel="Back to movie">
      <PaymentPage />
    </SectionBookingGuard>
  );
}
