import type { Metadata } from "next";
import InviteRedirect from "./InviteRedirect";

type InviteProps = {
  searchParams: Promise<{ code?: string | string[] }>;
};

const cleanCode = (code: string | string[] | undefined) =>
  typeof code === "string" ? code.replace(/[^a-z0-9]/gi, "").slice(0, 14).toUpperCase() : "";

// The shared link lives here so it gets its own preview image and works for
// visitors who have no account yet.
export async function generateMetadata({ searchParams }: InviteProps): Promise<Metadata> {
  const code = cleanCode((await searchParams).code);
  const title = "Join me on EpicShow";
  const description = "Book movies, sports, events, and more on EpicShow.";
  const images = code
    ? [{ url: `/api/og/invite?code=${code}`, width: 1200, height: 630, alt: "EpicShow invite preview" }]
    : ["/opengraph-image.png"];

  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, url: "/invite", siteName: "EpicShow", type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function InvitePage({ searchParams }: InviteProps) {
  return <InviteRedirect code={cleanCode((await searchParams).code)} />;
}
