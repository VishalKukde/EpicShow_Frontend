"use client";

import { Suspense, useEffect, useState } from "react";
import { Sora } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { ArrowLeft, Loader2, Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import {
  canUsePaymentMethod,
  getDisabledPaymentMethods,
  persistPaymentPreferences,
  resolvePreferredPaymentMethod,
} from "@/lib/paymentPreferences";
import { toast } from "@/lib/toast";
import type { PaymentMethod } from "@/types/Auth";
import MembershipCard from "../components/MembershipCard";
import MidnightPanel from "../components/MidnightPanel";
import PaymentMethodPicker from "../components/PaymentMethodPicker";
import { formatPlanDate, formatRupees } from "../data";
import type { BillingCycle, SubscriptionStatusResponse } from "../types";

const display = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

type CheckoutPreview = {
  billingCycle: BillingCycle;
  amount: number;
  durationDays: number;
  validUntil: string;
};

type CheckoutOrder = {
  checkoutId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
};

type SettleResult = {
  paid: boolean;
  unconfirmed?: boolean;
  refundedToWallet?: boolean;
  walletBalance?: number;
  message?: string;
};

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayConstructor = new (options: unknown) => { open: () => void };

const messageOf = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/** The wallet page caches its list; a failed refresh must never look like a failed payment. */
const refreshWalletHistory = () =>
  fetch("/api/wallet/transactions/revalidate", { method: "POST" }).catch(() => undefined);

function SubscriptionPaymentContent() {
  const router = useRouter();
  const cycle = useSearchParams().get("cycle") || "monthly";
  const { user, updateUser } = useAuth();
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [chosen, setChosen] = useState<PaymentMethod | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const walletBalance = Number(user?.walletBalance ?? 0);
  const amount = Number(preview?.amount ?? 0);
  const hidden = getDisabledPaymentMethods(user);
  const method =
    chosen && canUsePaymentMethod(chosen, user, amount) ? chosen : resolvePreferredPaymentMethod(user, amount);
  const canPay = Boolean(preview) && canUsePaymentMethod(method, user, amount);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const status: SubscriptionStatusResponse = await apiFetch("/subscription/status", { method: "GET" });
        if (!active) return;
        if (status.notice) {
          toast.success(status.notice.message);
          if (typeof status.notice.walletBalance === "number") {
            updateUser({ walletBalance: status.notice.walletBalance });
          }
        }
        if (status.isPro && status.subscription?.status === "active") {
          // Already paid for, perhaps a moment ago in another tab.
          router.replace("/profile/subscription");
          return;
        }
        const data: CheckoutPreview = await apiFetch("/subscription/checkout/prepare", {
          method: "POST",
          body: JSON.stringify({ billingCycle: cycle }),
          notifyOnError: false,
        });
        if (active) setPreview(data);
      } catch (err) {
        if (active) setError(messageOf(err, "We couldn't load this plan. Please try again."));
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [cycle, router, updateUser, loadAttempt]);

  const finishSuccess = async () => {
    updateUser({ membership: "pro" });
    await persistPaymentPreferences({ preferences: { lastUsedMethod: method }, updateUser }).catch(() => undefined);
    router.replace("/profile/subscription?payment=success");
  };

  /** Asks the server what really happened to an order that did not finish normally. */
  const settle = async (checkoutId: string, problem: string) => {
    setProcessing("Checking your payment...");
    let result: SettleResult;
    try {
      result = await apiFetch("/subscription/checkout/fail", {
        method: "POST",
        body: JSON.stringify({ checkoutId }),
        notifyOnError: false,
      });
    } catch {
      result = { paid: false, unconfirmed: true };
    }

    if (result.paid) {
      await finishSuccess();
      return;
    }

    if (typeof result.walletBalance === "number") {
      updateUser({ walletBalance: result.walletBalance });
      await refreshWalletHistory();
    }

    setProcessing(null);
    setError(
      result.unconfirmed
        ? "We couldn't confirm your payment yet. If money was taken, open the Subscription page in a few minutes and we'll check again."
        : result.message || problem,
    );
  };

  const payWithWallet = async (checkoutId: string) => {
    setProcessing("Paying from your wallet...");
    const result = await apiFetch("/subscription/checkout/wallet-pay", {
      method: "POST",
      body: JSON.stringify({ checkoutId }),
      notifyOnError: false,
    });
    if (typeof result?.walletBalance === "number") updateUser({ walletBalance: result.walletBalance });
    await refreshWalletHistory();
    await finishSuccess();
  };

  const verify = async (checkoutId: string, response: RazorpayResponse) => {
    setProcessing("Activating Pro...");
    try {
      await apiFetch("/subscription/checkout/verify", {
        method: "POST",
        body: JSON.stringify({ checkoutId, ...response }),
        notifyOnError: false,
      });
    } catch (err) {
      // The amount may have gone to the wallet instead.
      try {
        const profile = await apiFetch("/profile/me", { notifyOnError: false });
        updateUser({ walletBalance: profile.user.walletBalance });
        await refreshWalletHistory();
      } catch {
        // The balance refreshes on the next page load.
      }
      await settle(checkoutId, messageOf(err, "We couldn't verify your payment."));
      return;
    }
    await finishSuccess();
  };

  const openRazorpay = (order: CheckoutOrder) => {
    const Razorpay = (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
    if (!Razorpay) {
      throw new Error("The payment window couldn't load. Check your connection and try again.");
    }

    new Razorpay({
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY,
      amount: Math.round(order.amount * 100),
      currency: order.currency,
      order_id: order.razorpayOrderId,
      name: "EpicShow",
      description: `EpicShow Pro, ${preview?.billingCycle}`,
      prefill: {
        // Opens on the method picked here.
        method,
        name: user?.name || "",
        email: user?.email || "",
        ...(user?.phone && /^\d{10}$/.test(String(user.phone)) ? { contact: String(user.phone) } : {}),
      },
      handler: (response: RazorpayResponse) => void verify(order.checkoutId, response),
      modal: {
        ondismiss: () => void settle(order.checkoutId, "The payment wasn't completed. You can try again."),
      },
      theme: { color: "#4f46e5" },
    }).open();
  };

  const handlePay = async () => {
    if (!preview) return;
    setError(null);
    setProcessing("Opening secure payment...");
    try {
      const order: CheckoutOrder = await apiFetch("/subscription/checkout/create-order", {
        method: "POST",
        body: JSON.stringify({ billingCycle: preview.billingCycle }),
        notifyOnError: false,
      });

      if (method === "wallet") {
        await payWithWallet(order.checkoutId);
      } else {
        openRazorpay(order);
      }
    } catch (err) {
      setProcessing(null);
      setError(messageOf(err, "We couldn't start the payment. Please try again."));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <div className={`${display.className} mx-auto w-full max-w-5xl px-3 py-3 pb-8 sm:px-4 lg:px-0 lg:py-6`}>
        <Link
          href="/profile/subscription"
          className="mb-4 hidden items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 lg:inline-flex dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Back to plans
        </Link>

        <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_1fr]">
          <section className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-8 dark:border-zinc-800 dark:bg-[#131318]">
            <h1 className="m-0 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              How would you like to pay?
            </h1>
            <div className="mt-6">
              <PaymentMethodPicker
                method={method}
                hidden={hidden}
                walletBalance={walletBalance}
                amount={amount}
                onChange={(next) => {
                  setError(null);
                  setChosen(next);
                }}
              />
            </div>

            {hidden.upi && hidden.card && (hidden.wallet || walletBalance < amount) && (
              <p className="m-0 mt-4 text-sm text-slate-600 dark:text-zinc-300">
                UPI and card are turned off in your{" "}
                <Link href="/profile/payments" className="font-semibold text-indigo-600 underline dark:text-indigo-300">
                  payment settings
                </Link>
                .
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-2xl bg-red-50 px-4 py-3.5 text-sm leading-relaxed text-red-800 dark:bg-red-500/12 dark:text-red-200"
              >
                {error}
                {!preview && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setLoadAttempt((attempt) => attempt + 1);
                    }}
                    className="ml-2 cursor-pointer font-semibold underline underline-offset-4"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}
          </section>

          <MidnightPanel>
            <div className="p-5 sm:p-8">
              <MembershipCard
                name={user?.name || "Member"}
                footLabel="Valid until"
                footValue={preview ? formatPlanDate(preview.validUntil) : "..."}
                className="mx-auto"
              />

              <dl className="m-0 mt-8 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Plan</dt>
                  <dd className="m-0 font-medium text-white">
                    Pro, <span>{preview?.billingCycle ?? "..."}</span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Length</dt>
                  <dd className="m-0 font-medium text-white">{preview ? `${preview.durationDays} days` : "..."}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t border-white/12 pt-4">
                  <dt className="font-medium text-white">Total</dt>
                  <dd className="m-0 text-2xl font-semibold tracking-tight text-white tabular-nums">
                    {preview ? formatRupees(amount) : "..."}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={handlePay}
                disabled={!canPay || processing !== null}
                className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-[15px] font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {processing ? (
                  <>
                    <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                    <span role="status">{processing}</span>
                  </>
                ) : (
                  <>
                    <Lock aria-hidden className="h-4 w-4" />
                    {preview ? `Pay ${formatRupees(amount)}` : "Loading..."}
                  </>
                )}
              </button>
              <p className="m-0 mt-4 text-center text-[13px] text-slate-400">One payment, no auto-renewal.</p>
            </div>
          </MidnightPanel>
        </div>
      </div>
    </MotionConfig>
  );
}

export default function SubscriptionPaymentPage() {
  return (
    <Suspense fallback={null}>
      <SubscriptionPaymentContent />
    </Suspense>
  );
}
