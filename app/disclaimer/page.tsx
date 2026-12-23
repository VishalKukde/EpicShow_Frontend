import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Educational Project Disclaimer",
  description:
    "Epic Show is an educational, non-commercial learning project by Vishal Kukde. No real tickets are sold. Third-party titles, posters and trademarks belong to their owners.",
  alternates: { canonical: "/disclaimer" },
};

const POINTS = [
  {
    title: "Educational purpose",
    text: "Epic Show was designed and built by Vishal Kukde to learn and demonstrate full-stack web development: seat selection, payments, wallets, notifications and dashboards. It is a portfolio and learning project, not a commercial service.",
  },
  {
    title: "No real tickets or services",
    text: "No real tickets are issued and no real goods or services are provided. Any payment flow runs in test mode, and bookings, wallet balances, food orders and refunds shown on this site have no real-world value.",
  },
  {
    title: "Third-party names and media",
    text: "Movie, event, team and brand names, posters and logos that may appear here belong to their respective owners. They are shown only to illustrate how a booking interface works, for non-commercial educational use. No ownership, affiliation or endorsement is claimed or implied.",
  },
  {
    title: "Original work",
    text: "The source code, design and structure of Epic Show are the original work of the author. Please do not copy, republish or present them as your own, or imply that this project is a registered business.",
  },
  {
    title: "Removal requests",
    text: "If you are a rights holder and believe something here should not be shown, please get in touch through the About page. It will be reviewed and removed promptly where appropriate.",
  },
];

export default function DisclaimerPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-28 pt-24 sm:pt-28" style={{ color: "var(--text-primary)" }}>
      <p className="m-0 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: "var(--text-muted)" }}>
        Legal notice
      </p>
      <h1 className="m-0 mt-2 text-3xl font-bold tracking-tight">Educational Project Disclaimer</h1>
      <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Please read this before using Epic Show.
      </p>

      <div className="mt-8 space-y-6">
        {POINTS.map((point) => (
          <section key={point.title}>
            <h2 className="m-0 text-base font-semibold">{point.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {point.text}
            </p>
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm">
        <Link href="/profile/about" className="font-semibold underline underline-offset-4">
          About the developer
        </Link>
      </p>
    </main>
  );
}
