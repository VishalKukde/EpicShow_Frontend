"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import styles from "./share.module.css";
import {
  ArrowUpRight,
  Check,
  Copy,
  Facebook,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  Ticket,
  Twitter,
} from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/lib/toast";
import { useThemeStore } from "@/store/themeStore";

type ReferralSummary = {
  code: string;
  rewardAmount: number;
  invited: number;
  rewarded: number;
  pending: number;
  awaiting: number;
  earnings: number;
};

function getDefaultOrigin() {
  return process.env.NEXT_PUBLIC_SITE_URL || "https://epicshow.vercel.app";
}

function subscribeToOriginChange(onStoreChange: () => void) {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("hashchange", onStoreChange);

  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("hashchange", onStoreChange);
  };
}

function getClientOrigin() {
  return window.location.origin;
}

async function copyToClipboard(value: string) {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textArea = document.createElement("textarea");
  textArea.value = value;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "fixed";
  textArea.style.left = "-9999px";
  textArea.style.top = "0";

  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  const copied = document.execCommand("copy");
  document.body.removeChild(textArea);

  if (!copied) {
    throw new Error("Copy command failed");
  }
}

export default function SharePage() {
  const dark = useThemeStore((s) => s.mode === "dark");
  const { user, loading } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<(ReferralSummary & { userId: string }) | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    apiFetch<ReferralSummary>("/referrals/me", { notifyOnError: false })
      .then((data) => {
        if (cancelled) return;
        setSummary({ ...data, userId });
        setLoadFailed(false);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Links shared before /invite existed point here; send new visitors to sign-up.
  useEffect(() => {
    if (loading || userId) return;
    const code = new URLSearchParams(window.location.search).get("code")?.replace(/[^a-z0-9]/gi, "");
    if (code) router.replace(`/register?code=${code.slice(0, 20)}`);
  }, [loading, userId, router]);

  const [copiedTarget, setCopiedTarget] = useState<"code" | "link" | null>(null);

  const origin = useSyncExternalStore(
    subscribeToOriginChange,
    getClientOrigin,
    getDefaultOrigin
  );

  // Ignore a summary left over from a previously signed-in account.
  const referral = summary && summary.userId === userId ? summary : null;
  const inviteCode = referral?.code || "";
  const inviteLink = inviteCode ? `${origin}/invite?code=${inviteCode}` : `${origin}/register`;
  const ogImageUrl = `/api/og/invite?code=${inviteCode}`;
  const reward = referral?.rewardAmount || 0;
  const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;
  const statusText = !loading && !user
    ? "Sign in to get your invite code."
    : loadFailed
      ? "Could not load your invite code. Refresh to try again."
      : "Loading your invite code...";

  const shareTitle = "Join me on EpicShow";
  const shareText = `Join me on EpicShow. My invite code is ${inviteCode}.`;
  const fullShareText = `${shareText}\n${inviteLink}`;
  const encodedShareText = encodeURIComponent(fullShareText);
  const encodedLink = encodeURIComponent(inviteLink);

  const copyValue = async (target: "code" | "link", value: string) => {
    try {
      await copyToClipboard(value);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
      toast.success(target === "code" ? "Invite code copied." : "Invite link copied.");
    } catch {
      toast.error("Copy failed. Please try again.");
    }
  };

  const shareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: inviteLink,
        });
        toast.success("Invite shared.");
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyValue("link", inviteLink);
  };

  const quickShares = [
    {
      label: "WhatsApp",
      icon: MessageCircle,
      href: `https://wa.me/?text=${encodedShareText}`,
      tone: dark ? "text-emerald-400 border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20" : "text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100",
    },
    {
      label: "Telegram",
      icon: Send,
      href: `https://t.me/share/url?url=${encodedLink}&text=${encodeURIComponent(shareText)}`,
      tone: dark ? "text-sky-400 border-sky-500/20 bg-sky-500/10 hover:bg-sky-500/20" : "text-sky-700 border-sky-200 bg-sky-50 hover:bg-sky-100",
    },
    {
      label: "Facebook",
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedLink}`,
      tone: dark ? "text-blue-400 border-blue-500/20 bg-blue-500/10 hover:bg-blue-500/20" : "text-blue-700 border-blue-200 bg-blue-50 hover:bg-blue-100",
    },
    {
      label: "X",
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodedShareText}`,
      tone: dark ? "text-zinc-200 border-zinc-700 bg-zinc-800 hover:bg-zinc-700" : "text-slate-800 border-slate-200 bg-slate-100 hover:bg-slate-200",
    },
  ];

  return (
    <div className="select-none space-y-4 px-3 py-2 pb-6 sm:px-4 lg:px-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 border-slate-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${dark
                  ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
                  : "border-indigo-200 bg-indigo-50 text-indigo-700"
                }`}
            >
              <Sparkles className="h-3 w-3" />
              Invite Friends
            </span>
          </div>
          <h1 className={`mt-1.5 text-xl font-black tracking-tight ${dark ? "text-white" : "text-slate-900"} dark:text-white`}>
            Invite & Share
          </h1>
          <p className={`text-xs font-medium ${dark ? "text-zinc-400" : "text-slate-500"} dark:text-zinc-400`}>
            Share your invite code and link with friends.
          </p>
        </div>

        <button
          type="button"
          onClick={shareInvite}
          disabled={!inviteCode}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition shadow-xs disabled:cursor-not-allowed disabled:opacity-60 ${dark ? "bg-indigo-600 hover:bg-indigo-500" : "bg-indigo-600 hover:bg-indigo-700"
            }`}
        >
          <Share2 className="h-3.5 w-3.5" />
          Share Invite
        </button>
      </div>

      {/* Main Invite Card */}
      <section
        className={`rounded-2xl border p-4 sm:p-5 shadow-xs ${dark ? "border-zinc-800 bg-[#18181b]" : "border-slate-200 bg-white"
          } dark:bg-[#18181b] dark:border-zinc-800`}
      >
        <div className="grid grid-cols-1 gap-4">
          {/* Code Box */}
          <div
            className={`rounded-xl border p-4 flex flex-col justify-between ${dark ? "border-zinc-800 bg-zinc-900/60" : "border-indigo-100 bg-indigo-50/50"
              }`}
          >
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-500">
                <Ticket className="h-3.5 w-3.5" />
                Your Invite Code
              </span>
              {inviteCode ? (
                <p className="mt-3 text-3xl font-black tracking-widest text-indigo-500">
                  {inviteCode}
                </p>
              ) : (
                <p role="status" className="mt-3 text-sm font-bold text-indigo-500">
                  {statusText}
                </p>
              )}
              {referral && (
                <p className={styles.terms}>
                  {reward > 0
                    ? `When a friend signs up with your link and pays ${rupees(reward)} or more for their first booking, you each get ${rupees(reward)} in your wallet after that show, match or journey has started. If they cancel it or it is refunded, a later booking of ${rupees(reward)} or more can count instead. A smaller first booking earns no reward.`
                    : "Referral rewards are switched off at the moment."}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyValue("code", inviteCode)}
                disabled={!inviteCode}
                className="inline-flex disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-500"
              >
                {copiedTarget === "code" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedTarget === "code" ? "Copied" : "Copy Code"}
              </button>
              <button
                type="button"
                onClick={() => copyValue("link", inviteLink)}
                disabled={!inviteCode}
                className={`inline-flex disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${dark ? "border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
              >
                {copiedTarget === "link" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                Copy Link
              </button>
            </div>
          </div>

        </div>

        {referral && (
          <div className={`${styles.stats} ${dark ? "text-white" : "text-slate-900"}`}>
            {[
              { label: "Friends joined", value: String(referral.invited) },
              { label: "Rewarded", value: String(referral.rewarded) },
              { label: "You earned", value: rupees(referral.earnings) },
            ].map((stat) => (
              <div key={stat.label} className={styles.stat}>
                <span className={styles.value}>{stat.value}</span>
                <span className={styles.label}>{stat.label}</span>
              </div>
            ))}
          </div>
        )}
        {referral && referral.pending > 0 && (
          <p className={`${styles.terms} ${dark ? "text-zinc-300" : "text-slate-600"}`}>
            {referral.pending} yet to make a qualifying booking.
          </p>
        )}
        {referral && referral.awaiting > 0 && (
          <p className={`${styles.terms} ${dark ? "text-zinc-300" : "text-slate-600"}`}>
            {referral.awaiting} booked. The reward arrives after their show or journey starts.
          </p>
        )}

        {inviteCode && (
        <>
        {/* Quick Share Links */}
        <div className="mt-4 border-t pt-4 border-slate-100 dark:border-zinc-800/80">
          <span className={`block text-xs font-bold uppercase tracking-wider mb-2.5 ${dark ? "text-zinc-400" : "text-slate-600"}`}>
            Quick Share Options
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {quickShares.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex h-9 items-center justify-center gap-2 rounded-xl border text-xs font-bold transition duration-150 cursor-pointer ${item.tone}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </a>
              );
            })}
          </div>
        </div>

        {/* OG Social Preview Card */}
        <div className="mt-4 border-t pt-4 border-slate-100 dark:border-zinc-800/80">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className={`text-xs font-bold uppercase tracking-wider ${dark ? "text-zinc-400" : "text-slate-600"}`}>
              Social Card Preview (OG Image)
            </span>
            <a
              href={ogImageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-500 hover:underline"
            >
              Open Image <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <div
            className={`overflow-hidden rounded-xl border max-w-md ${dark ? "border-zinc-800 bg-zinc-900" : "border-slate-200 bg-slate-50"
              }`}
          >
            <Image
              src={ogImageUrl}
              alt={`EpicShow invite preview for ${inviteCode}`}
              width={600}
              height={315}
              className="w-full h-auto aspect-[1200/630] object-cover"
              unoptimized
            />
          </div>
        </div>
        </>
        )}
      </section>
    </div>
  );
}
