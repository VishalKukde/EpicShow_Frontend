"use client";

import { Download } from "lucide-react";

// Where the Android app is downloaded from. Set NEXT_PUBLIC_ANDROID_APK_URL to the direct .apk link
// (or the EAS build page) to change it without touching code.
const DEFAULT_URL =
  "https://expo.dev/accounts/vishal1921/projects/epicshow-mobile/builds/6165455c-e342-4aaa-94fd-ad4f6e40634d";
const APP_URL = process.env.NEXT_PUBLIC_ANDROID_APK_URL || DEFAULT_URL;

/** "Download the Android app" button. A plain link, so it works without JavaScript and opens the installer on a phone. */
export function DownloadAppButton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const direct = APP_URL.toLowerCase().split("?")[0].endsWith(".apk");
  return (
    <a
      href={APP_URL}
      target="_blank"
      rel="noopener noreferrer"
      {...(direct ? { download: "EpicShow.apk" } : {})}
      className={`inline-flex items-center gap-1.5 ${className}`}
      style={style}
      aria-label="Download the EpicShow Android app"
    >
      <Download size={14} aria-hidden="true" />
      Download app
    </a>
  );
}
