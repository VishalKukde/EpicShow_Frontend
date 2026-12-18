import { apiDownload } from "@/lib/api";

/** Opens an authenticated settlement invoice (a printable HTML page) in a new tab. */
export async function openInvoice(path: string, headers: Record<string, string> = {}) {
  // Open the tab first so the browser does not treat it as a blocked popup.
  const tab = window.open("", "_blank");
  try {
    const { blob } = await apiDownload(path, { headers, notifyOnError: false });
    const url = URL.createObjectURL(new Blob([blob], { type: "text/html" }));
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
