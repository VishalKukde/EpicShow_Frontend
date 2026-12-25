"use client";

import Link from "next/link";
import { ArrowUpRight, Heart, ShieldCheck, Armchair, Ticket } from "lucide-react";
import { OrganizerCta } from "@/components/marketplace/OrganizerCta";
import { DownloadAppButton } from "@/components/DownloadAppButton";
import styles from "../landingV2.module.css";

type FooterLink = { label: string; href: string };

const BOOK_LINKS: FooterLink[] = [
  { label: "Movies", href: "/movies" },
  { label: "Sports", href: "/sports" },
  { label: "Gaming", href: "/gaming" },
  { label: "Events", href: "/events" },
];

const ACCOUNT_LINKS: FooterLink[] = [
  { label: "My bookings", href: "/profile/bookings/movies" },
  { label: "Wallet", href: "/profile/wallet" },
  { label: "Notifications", href: "/profile/notifications" },
  { label: "Offers", href: "/offers" },
];

const TRUST = [
  { Icon: Armchair, label: "Real-time seat lock" },
  { Icon: ShieldCheck, label: "Razorpay-secured payments" },
  { Icon: Ticket, label: "Instant e-tickets" },
];

function FooterColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <p className={styles.eyebrow}>{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={styles.footerLink}>
              {link.label}
              <ArrowUpRight size={13} className={styles.footerLinkIcon} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LandingFooter() {
  const companyLinks: FooterLink[] = [
    { label: "Explore", href: "/explore" },
    { label: "Support chat", href: "/profile/chat" },
    { label: "Testimonials", href: "/testimonial" },
  ];

  return (
    <footer className={styles.footer} data-landing-footer="">
      <div className="mx-auto w-full max-w-7xl px-5 pb-8 pt-16 sm:px-8 lg:px-6 lg:pb-6 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          {/* Brand */}
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-linear-to-br from-[#6366f1] to-[#38bdf8] text-sm font-extrabold text-white shadow-[0_12px_30px_-12px_rgba(99,102,241,0.8)]">
                E
              </span>
              <span className={`${styles.display} text-xl font-bold`} style={{ color: "var(--lx-text)" }}>
                EpicShow
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed" style={{ color: "var(--lx-muted)" }}>
              Premium booking for cinema, stadiums, express rail and esports — pick your seat, pay securely and walk in
              with an instant e-ticket.
            </p>
            <ul className="mt-6 space-y-2.5">
              {TRUST.map(({ Icon, label }) => (
                <li key={label} className="flex items-center gap-2.5 text-[13px] font-medium" style={{ color: "var(--lx-text)" }}>
                  <span className={styles.footerTrustIcon}>
                    <Icon size={14} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <FooterColumn title="Book" links={BOOK_LINKS} />
            <FooterColumn title="Your account" links={ACCOUNT_LINKS} />
            <div>
              <FooterColumn title="EpicShow" links={companyLinks} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <OrganizerCta className={styles.footerProLink} style={{ color: "var(--lx-accent)", borderColor: "color-mix(in srgb, var(--lx-accent) 40%, transparent)", background: "color-mix(in srgb, var(--lx-accent) 10%, transparent)", cursor: "pointer" }} />
                <DownloadAppButton className={styles.footerProLink} style={{ color: "var(--lx-accent)", borderColor: "color-mix(in srgb, var(--lx-accent) 40%, transparent)", background: "color-mix(in srgb, var(--lx-accent) 10%, transparent)", cursor: "pointer" }} />
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Giant wordmark — stretched edge to edge */}
      <div className={styles.footerWordmark} aria-hidden="true">
        <svg viewBox="0 0 1000 180" width="100%" role="presentation" focusable="false">
          <defs>
            <linearGradient id="epicshow-wordmark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--lx-accent)" stopOpacity="0.62" />
              <stop offset="55%" stopColor="var(--lx-sky)" stopOpacity="0.26" />
              <stop offset="100%" stopColor="var(--lx-sky)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <text
            x="500"
            y="150"
            textAnchor="middle"
            textLength="1000"
            lengthAdjust="spacingAndGlyphs"
            fontSize="180"
            fontWeight="800"
            letterSpacing="-6"
            fill="url(#epicshow-wordmark)"
            style={{ fontFamily: "var(--font-lx-display), Sora, sans-serif" }}
          >
            EpicShow
          </text>
        </svg>
      </div>

      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-6">
        {/* Bottom bar */}
        <div
          className="flex flex-col gap-1.5 border-t py-4 text-xs sm:flex-row sm:flex-wrap sm:gap-3 sm:py-6 sm:items-center sm:justify-between"
          style={{ borderColor: "var(--lx-line)", color: "var(--lx-muted)" }}
        >
          <p>© {new Date().getFullYear()} EpicShow. All rights reserved.</p>
          <p className="order-last sm:basis-full">
            Epic Show is an educational, non-commercial learning project. No real tickets are sold, and third-party names and media belong to their owners.{" "}
            <Link href="/disclaimer" className="font-semibold underline underline-offset-2">
              Read the disclaimer
            </Link>
          </p>
          <p className="inline-flex items-center gap-1.5">
            Made with
            <Heart size={13} className="text-rose-500" fill="currentColor" />
            by Vishal
          </p>
        </div>
      </div>
    </footer>
  );
}
