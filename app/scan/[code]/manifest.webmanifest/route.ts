import { NextResponse } from "next/server";

/**
 * The door scanner is its own app, separate from the EpicShow customer app: its own name, id, scope, green
 * icon and splash. One installable scanner per organization; it opens straight on that organization's scanner.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const safe = encodeURIComponent(code);
  const manifest = {
    name: "EpicShow Entry Scanner",
    short_name: "Scanner",
    description: "Scan event tickets and mark entry.",
    id: `/scan/${safe}`,
    start_url: `/scan/${safe}`,
    scope: `/scan/${safe}`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b0e1a",
    theme_color: "#0b0e1a",
    icons: [
      { src: "/icons/scanner-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/scanner-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/scanner-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new NextResponse(JSON.stringify(manifest), { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } });
}
