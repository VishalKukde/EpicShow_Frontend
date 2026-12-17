import type { jsPDF } from "jspdf";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";

const PDF_QR_SIZE = 50;

/**
 * The entry QR of one of the signed-in user's bookings, as a data URL.
 * Null when the booking is not good for entry; throws when the request fails.
 */
export async function fetchTicketQr(bookingId: string): Promise<string | null> {
  const data = await apiFetch<{ qr: string | null }>(`/tickets/qr/${encodeURIComponent(bookingId)}`, {
    notifyOnError: false,
  });
  return data.qr;
}

/** Draws the entry QR below `top`, on a new page if it would not fit. */
export async function addTicketQrToPdf(doc: jsPDF, bookingId: string, top: number) {
  let qr: string | null;
  try {
    qr = await fetchTicketQr(bookingId);
  } catch {
    toast.error("The entry QR code could not be added. Please download the ticket again.");
    return;
  }
  if (!qr) return;

  let y = top;
  if (y + PDF_QR_SIZE + 8 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }
  doc.addImage(qr, "PNG", 20, y, PDF_QR_SIZE, PDF_QR_SIZE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Show this code at entry.", 20, y + PDF_QR_SIZE + 5);
}
