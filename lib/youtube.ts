const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id of a YouTube URL, or null for anything else. Mirrors the backend check. */
export function getYouTubeId(value?: string | null): string | null {
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (url.hostname === "youtu.be") id = first;
  else if (YOUTUBE_HOSTS.has(url.hostname)) {
    if (first === "watch") id = url.searchParams.get("v");
    else if (first === "embed" || first === "shorts") id = second;
  }

  return id && VIDEO_ID.test(id) ? id : null;
}
