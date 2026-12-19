"use client";


import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  ArrowUpRight,
  Check,
  Copy,
  Facebook,
  MessageCircle,
  Send,
  Share2,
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

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";
  const label = `text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "text-zinc-500" : "text-slate-400"}`;
  const secondaryBtn = dark
    ? "bg-white/8 text-zinc-100 hover:bg-white/12"
    : "bg-slate-100 text-slate-700 hover:bg-slate-200";
  const card = `rounded-3xl border ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`;

  const steps = [
    "Share your code or link with a friend.",
    reward > 0
      ? `They sign up and pay ${rupees(reward)} or more for a first booking.`
      : "They sign up and make a first booking.",
    reward > 0
      ? `You each get ${rupees(reward)} in your wallet after the show starts.`
      : "Rewards are credited after the show starts.",
  ];

  return (
    <div className="select-none space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0">
      {/* Referral card */}
      <section className={`${card} p-4 sm:p-5`}>
        <span className={`inline-flex items-center gap-1.5 ${label}`}>
          <Ticket className="h-3.5 w-3.5" />
          Your invite code
        </span>

        <div
          className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3 ${
            dark ? "border-indigo-400/30 bg-indigo-500/5" : "border-indigo-300 bg-indigo-50/50"
          }`}
        >
          {inviteCode ? (
            <p className={`min-w-0 break-all text-2xl font-semibold tracking-[0.25em] sm:text-3xl ${dark ? "text-indigo-300" : "text-indigo-600"}`}>
              {inviteCode}
            </p>
          ) : (
            <p role="status" className={`text-sm font-medium ${muted}`}>
              {statusText}
            </p>
          )}
          <button
            type="button"
            onClick={() => copyValue("code", inviteCode)}
            disabled={!inviteCode}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {copiedTarget === "code" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedTarget === "code" ? "Copied" : "Copy Code"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyValue("link", inviteLink)}
            disabled={!inviteCode}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${secondaryBtn}`}
          >
            {copiedTarget === "link" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedTarget === "link" ? "Copied" : "Copy Link"}
          </button>
          {inviteCode &&
            quickShares.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${secondaryBtn}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </a>
              );
            })}
        </div>

        {referral && (
          <p className={`mt-4 text-[11px] leading-relaxed ${muted}`}>
            {reward > 0
              ? `When a friend signs up with your link and pays ${rupees(reward)} or more for their first booking, you each get ${rupees(reward)} in your wallet after that show, match or journey has started. If they cancel it or it is refunded, a later booking of ${rupees(reward)} or more can count instead. A smaller first booking earns no reward.`
              : "Referral rewards are switched off at the moment."}
          </p>
        )}
      </section>

      <button
        type="button"
        onClick={shareInvite}
        disabled={!inviteCode}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:self-start"
      >
        <Share2 className="h-4 w-4" />
        Share Invite
      </button>

      {/* Stats */}
      {referral && (
        <section className={card}>
          <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-white/8">
            {[
              { label: "Friends joined", value: String(referral.invited) },
              { label: "Rewarded", value: String(referral.rewarded) },
              { label: "You earned", value: rupees(referral.earnings) },
            ].map((stat) => (
              <div key={stat.label} className="min-w-0 px-4 py-3.5">
                <p className={label}>{stat.label}</p>
                <p className={`mt-0.5 truncate text-lg font-semibold ${strong}`}>{stat.value}</p>
              </div>
            ))}
          </div>
          {(referral.pending > 0 || referral.awaiting > 0) && (
            <div className={`space-y-0.5 border-t px-4 py-2.5 text-[11px] ${dark ? "border-white/8" : "border-slate-100"} ${muted}`}>
              {referral.pending > 0 && <p>{referral.pending} yet to make a qualifying booking.</p>}
              {referral.awaiting > 0 && <p>{referral.awaiting} booked. The reward arrives after their show or journey starts.</p>}
            </div>
          )}
        </section>
      )}

      {/* How it works */}
      <section className={`${card} p-5`}>
        <p className={label}>How it works</p>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {steps.map((text, i) => (
            <li key={i} className="flex items-start gap-3">
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                  dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
                }`}
              >
                {i + 1}
              </span>
              <span className={`text-xs leading-relaxed ${muted}`}>{text}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* OG preview */}
      {inviteCode && (
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className={label}>Social card preview</span>
            <a
              href={ogImageUrl}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline ${dark ? "text-indigo-300" : "text-indigo-600"}`}
            >
              Open image <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
          <div className={`max-w-md overflow-hidden rounded-2xl border ${dark ? "border-white/10 bg-zinc-900" : "border-slate-200 bg-slate-50"}`}>
            <Image
              src={ogImageUrl}
              alt={`EpicShow invite preview for ${inviteCode}`}
              width={600}
              height={315}
              className="aspect-[1200/630] h-auto w-full object-cover"
              unoptimized
            />
          </div>
        </section>
      )}
    </div>
  );
}
