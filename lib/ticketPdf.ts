import { addTicketQrToPdf } from "@/lib/ticketQr";

export type TicketPdfRow = [label: string, value: string | number | null | undefined];

// Builds a plain text ticket. jsPDF is loaded only when someone asks for a download.
export async function downloadTicketPdf({
  title,
  rows,
  fileName,
  bookingId,
}: {
  title: string;
  rows: TicketPdfRow[];
  fileName: string;
  /** Adds the entry QR when the server issues one for this booking. */
  bookingId?: string;
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(title, 20, 24);

  doc.setDrawColor(37, 99, 235);
  doc.line(20, 32, 190, 32);

  doc.setFontSize(12);
  let y = 46;
  rows.forEach(([label, value]) => {
    if (value === null || value === undefined || value === "") return;
    // The built-in PDF fonts have no rupee sign.
    const lines: string[] = doc.splitTextToSize(String(value).replace(/₹/g, "Rs "), 125);
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 20, y);
    doc.setFont("helvetica", "normal");
    doc.text(lines, 65, y);
    y += 8 + lines.length * 6;
  });

  if (bookingId) await addTicketQrToPdf(doc, bookingId, y);

  doc.save(fileName);
}
