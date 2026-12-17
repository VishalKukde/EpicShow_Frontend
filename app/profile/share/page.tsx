import type { Metadata } from "next";
import SharePage from "./ShareContent";

type ShareProps = {
  searchParams: Promise<{ code?: string | string[] }>;
};

// The preview shows the code carried by the shared link. Without one, the
// site-wide preview image from the root layout is used.
export async function generateMetadata({ searchParams }: ShareProps): Promise<Metadata> {
  const { code } = await searchParams;
  const inviteCode = typeof code === "string" ? code.replace(/[^a-z0-9]/gi, "").slice(0, 14) : "";
  const title = "Join me on EpicShow";
  const description = "Book movies, sports, events, and more on EpicShow.";
  const images = inviteCode
    ? [
        {
          url: `/api/og/invite?code=${encodeURIComponent(inviteCode.toUpperCase())}`,
          width: 1200,
          height: 630,
          alt: "EpicShow invite preview",
        },
      ]
    : ["/opengraph-image.png"];

  return {
    title,
    description,
    alternates: { canonical: "/profile/share" },
    openGraph: { title, description, url: "/profile/share", siteName: "EpicShow", type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function Page() {
  return <SharePage />;
}
