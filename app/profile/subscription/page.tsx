"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Instrument_Serif, Sora } from "next/font/google";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { ArrowLeft, CheckCircle2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { usePlatformStore } from "@/store/platformStore";
import ConfirmDialog from "./components/ConfirmDialog";
import CurrentSubscriptionDetails from "./components/CurrentSubscriptionDetails";
import PlanComparison from "./components/PlanComparison";
import ProPlanCard from "./components/ProPlanCard";
import { formatPlanDate, formatRupees, getPlanBenefits, proPrices } from "./data";
import type { BillingCycle, SubscriptionStatusResponse } from "./types";

const display = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic" });

export default function SubscriptionPage() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [status, setStatus] = useState<SubscriptionStatusResponse | null>(null);
  const [checkedAt, setCheckedAt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyAction, setBusyAction] = useState<"upgrade" | "cancel" | null>(null);
  const [dialog, setDialog] = useState<"upgrade" | "cancel" | null>(null);
  const [justPaid, setJustPaid] = useState(false);
  const [buyingAgain, setBuyingAgain] = useState(false);
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const settings = usePlatformStore((s) => s.settings);
  const fetchSettings = usePlatformStore((s) => s.fetchSettings);
  const benefits = useMemo(() => getPlanBenefits(settings), [settings]);
  const closeDialog = useCallback(() => setDialog(null), []);
  const name = user?.name || "Member";

  const loadStatus = useCallback(async () => {
    try {
      const data: SubscriptionStatusResponse = await apiFetch("/subscription/status", { method: "GET" });
      setStatus(data);
      setCheckedAt(Date.now());
      setLoadFailed(false);
      updateUser({
        membership: data.membership,
        ...(typeof data.notice?.walletBalance === "number" ? { walletBalance: data.notice.walletBalance } : {}),
      });
      if (data.notice) toast.success(data.notice.message);
      // Shown once: a reload of the page should not celebrate the same payment again.
      if (new URLSearchParams(window.location.search).get("payment") === "success") {
        setJustPaid(data.isPro);
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch {
      // Show a retry instead of the offer, which a Pro member could take for real.
      setLoadFailed(true);
    }
  }, [updateUser]);

  useEffect(() => {
    void loadStatus();
    void fetchSettings();
  }, [loadStatus, fetchSettings]);

  const handleConfirmUpgrade = async () => {
    setBusyAction("upgrade");
    try {
      await apiFetch("/subscription/checkout/prepare", {
        method: "POST",
        body: JSON.stringify({ billingCycle: cycle }),
      });
      setDialog(null);
      router.push(`/profile/subscription/payment?cycle=${cycle}`);
    } catch {
      // apiFetch has already shown the error.
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancel = async () => {
    setBusyAction("cancel");
    try {
      const data = await apiFetch("/subscription/cancel", {
        method: "POST",
        body: JSON.stringify({ reason: "user_requested" }),
      });
      toast.success(data?.message || "Subscription cancelled");
      setJustPaid(false);
      await loadStatus();
      setDialog(null);
    } catch {
      // apiFetch has already shown the error.
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`${display.className} mx-auto w-full max-w-6xl space-y-5 px-3 py-3 pb-8 sm:px-4 lg:px-0 lg:py-6`}>
        {loadFailed && !status ? (
          <div className="rounded-[28px] border border-slate-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-[#131318]">
            <h1 className="m-0 text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              We couldn&rsquo;t load your plan
            </h1>
            <p className="m-0 mt-2 text-sm text-slate-600 dark:text-zinc-400">Check your connection and try again.</p>
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="mt-6 cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Try again
            </button>
          </div>
        ) : !status ? (
          <div role="status" aria-label="Loading your plan" className="space-y-5">
            <div className="h-[520px] animate-pulse rounded-[28px] bg-[#0a0b1a]/90" />
            <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-zinc-900" />
          </div>
        ) : status.isPro && !buyingAgain ? (
          <>
            {justPaid && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-4 text-sm text-indigo-950 sm:px-5 dark:border-indigo-400/30 dark:bg-indigo-500/12 dark:text-indigo-100"
              >
                <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                <p className="m-0 flex-1 leading-relaxed">
                  <strong className="font-semibold">Payment successful.</strong> Pro is active until{" "}
                  {formatPlanDate(status.subscription?.endDate)}.
                </p>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setJustPaid(false)}
                  className="cursor-pointer rounded-lg p-0.5 opacity-70 transition-opacity hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <CurrentSubscriptionDetails
              name={name}
              subscription={status.subscription}
              billingCycle={status.billingCycle}
              payment={status.payment}
              benefits={benefits}
              checkedAt={checkedAt}
              serifClass={serif.className}
              busy={busyAction !== null}
              onCancelClick={() => setDialog("cancel")}
              onBuyAgain={() => setBuyingAgain(true)}
            />
          </>
        ) : (
          <>
            {buyingAgain && (
              <button
                type="button"
                onClick={() => setBuyingAgain(false)}
                className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
              >
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Back to your plan
              </button>
            )}
            <ProPlanCard
              extendsFrom={status.isPro ? status.subscription?.endDate : undefined}
              name={name}
              cycle={cycle}
              busy={busyAction !== null}
              serifClass={serif.className}
              onCycleChange={setCycle}
              onUpgrade={() => setDialog("upgrade")}
            />
            <PlanComparison benefits={benefits} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={dialog === "upgrade"}
        title="Continue to payment?"
        confirmLabel="Continue"
        cancelLabel="Go back"
        className={display.className}
        busy={busyAction === "upgrade"}
        onConfirm={handleConfirmUpgrade}
        onClose={closeDialog}
      >
        <p className="m-0">You choose how to pay on the next page.</p>
        <p className="m-0 mt-4 flex items-center justify-between rounded-2xl bg-slate-100 px-4 py-3.5 font-semibold text-slate-900 dark:bg-zinc-800 dark:text-white">
          <span>Pro, {cycle}</span>
          <span>{formatRupees(proPrices[cycle].amount)}</span>
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "cancel"}
        title="Cancel your Pro plan?"
        confirmLabel="Cancel plan"
        cancelLabel="Keep Pro"
        danger
        className={display.className}
        busy={busyAction === "cancel"}
        onConfirm={handleCancel}
        onClose={closeDialog}
      >
        <p className="m-0">You keep your benefits until the plan ends. After that, your account moves back to Free.</p>
      </ConfirmDialog>
    </MotionConfig>
  );
}
