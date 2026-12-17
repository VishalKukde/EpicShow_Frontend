// The OG routes fetch the poster on the server, so only the image hosts the app
// uses are allowed. Keep in step with images.remotePatterns in next.config.ts.
const ALLOWED_HOSTS = new Set([
  "res.cloudinary.com",
  "api.qrserver.com",
  "image.tmdb.org",
  "api.dicebear.com",
]);

export function sanitizeImageUrl(value: string | null | undefined, origin: string) {
  if (!value) return null;

  try {
    const url = new URL(value, origin);
    // Files served by this site, but not its own API routes.
    if (url.origin === origin) {
      return url.pathname.startsWith("/api/") ? null : url.toString();
    }
    return url.protocol === "https:" && ALLOWED_HOSTS.has(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}
