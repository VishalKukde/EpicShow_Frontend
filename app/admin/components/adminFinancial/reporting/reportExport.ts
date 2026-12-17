import { jsPDF } from "jspdf";

export type ReportRow = {
    id: string;
    transactionId: string;
    orderId: string;
    customerName: string;
    customerEmail: string;
    category: "Movies" | "Sports" | "Events" | "Gaming" | "Trains";
    itemTitle: string;
    venue: string;
    eventDate: string;
    tickets: number;
    grossRevenue: number;
    discount: number;
    revenue: number;
    paymentMethod: "Credit Card" | "UPI / QR" | "NetBanking" | "EpicWallet";
    date: string;
    status: "Confirmed" | "Pending" | "Refund pending" | "Refunded" | "Failed" | "Cancelled";
    refundId: string;
    currency: string;
};

export type ReportMeta = {
    generatedAt: Date;
    scopeLabel: string;
    filters: { search: string; category: string; status: string; dateRange: string };
    summary: { totalNet: number; count: number; confirmedCount: number; avgOrderValue: number };
};

const BRAND = {
    name: "EpicShow",
    tagline: "Booking & Ticketing Platform",
    ink: [17, 17, 17] as [number, number, number],
    primary: [79, 70, 229] as [number, number, number],
    primaryDark: [49, 46, 129] as [number, number, number],
    muted: [110, 114, 128] as [number, number, number],
    line: [226, 228, 233] as [number, number, number],
    zebra: [247, 248, 250] as [number, number, number],
};

const intFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Indian-format amount. The rupee sign is omitted in PDFs — see buildPdf. */
const amount = (value: number) => intFormat.format(Math.round(value || 0));

const fileStamp = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const readableStamp = (date: Date) =>
    new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeStyle: "short" }).format(date);

/** One column definition, shared by all three formats so they never drift apart. */
type Column = {
    label: string;
    value: (row: ReportRow, index: number) => string | number;
    /** Excel cell type — text keeps long IDs from being mangled into numbers. */
    excel: "text" | "number" | "currency";
    align?: "right";
    /** Width in points for the PDF table; omitted columns are PDF-only excluded. */
    pdfWidth?: number;
    /** Shorter heading for the PDF, where the full label would be clipped. */
    pdfLabel?: string;
};

export const REPORT_COLUMNS: Column[] = [
    { label: "#", value: (_r, i) => i + 1, excel: "number", align: "right", pdfWidth: 22 },
    { label: "Transaction ID", value: (r) => r.transactionId, excel: "text", pdfWidth: 86 },
    { label: "Order ID", value: (r) => r.orderId, excel: "text" },
    { label: "Booked On", value: (r) => r.date, excel: "text", pdfWidth: 76 },
    { label: "Customer Name", value: (r) => r.customerName, excel: "text", pdfWidth: 94 },
    { label: "Customer Email", value: (r) => r.customerEmail, excel: "text" },
    { label: "Category", value: (r) => r.category, excel: "text", pdfWidth: 50 },
    { label: "Title / Item", value: (r) => r.itemTitle, excel: "text", pdfWidth: 148 },
    { label: "Venue", value: (r) => r.venue, excel: "text" },
    { label: "Event Date", value: (r) => r.eventDate, excel: "text" },
    { label: "Tickets", value: (r) => r.tickets, excel: "number", align: "right", pdfWidth: 34 },
    { label: "Gross (INR)", value: (r) => r.grossRevenue, excel: "currency", align: "right", pdfWidth: 56, pdfLabel: "Gross" },
    { label: "Discount (INR)", value: (r) => r.discount, excel: "currency", align: "right", pdfWidth: 50, pdfLabel: "Discount" },
    { label: "Net Revenue (INR)", value: (r) => r.revenue, excel: "currency", align: "right", pdfWidth: 62, pdfLabel: "Net Revenue" },
    { label: "Payment Mode", value: (r) => r.paymentMethod, excel: "text", pdfWidth: 56, pdfLabel: "Mode" },
    { label: "Status", value: (r) => r.status, excel: "text", pdfWidth: 46 },
    { label: "Refund ID", value: (r) => r.refundId, excel: "text" },
    { label: "Currency", value: (r) => r.currency, excel: "text" },
];

function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function filterSummary(meta: ReportMeta) {
    const parts: string[] = [];
    parts.push(`Category: ${meta.filters.category === "all" ? "All" : meta.filters.category}`);
    parts.push(`Status: ${meta.filters.status === "all" ? "All" : meta.filters.status}`);
    if (meta.filters.dateRange && meta.filters.dateRange !== "all") parts.push(`Range: ${meta.filters.dateRange}`);
    if (meta.filters.search.trim()) parts.push(`Search: "${meta.filters.search.trim()}"`);
    return parts.join("   |   ");
}

/* ───────────────────────────── CSV ───────────────────────────── */

export function downloadCsv(rows: ReportRow[], meta: ReportMeta) {
    const escape = (value: string | number) => {
        const text = String(value ?? "");
        return `"${text.replace(/"/g, '""')}"`;
    };

    const lines = [
        escape(`${BRAND.name} — Financial Report`),
        escape(`Generated: ${readableStamp(meta.generatedAt)}`),
        escape(`Scope: ${meta.scopeLabel} (${rows.length} records)`),
        escape(filterSummary(meta)),
        "",
        REPORT_COLUMNS.map((column) => escape(column.label)).join(","),
        ...rows.map((row, index) =>
            REPORT_COLUMNS.map((column) => {
                const value = column.value(row, index);
                // Numbers stay unquoted so spreadsheets read them as numbers.
                return column.excel === "text" ? escape(value) : String(value ?? 0);
            }).join(",")
        ),
        "",
        escape(`Total Net Revenue (INR),${meta.summary.totalNet}`),
    ];

    triggerDownload(
        new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" }),
        `EpicShow_Financial_Report_${fileStamp(meta.generatedAt)}.csv`
    );
}

/* ──────────────────────────── EXCEL ───────────────────────────
 * Written as an HTML table, not tab-separated text. Excel parses an HTML
 * table into real cells; a .xls file containing TSV is what put every value
 * into one column. The mso-number-format hints keep IDs as text and amounts
 * as numbers.
 * ────────────────────────────────────────────────────────────── */

export function downloadExcel(rows: ReportRow[], meta: ReportMeta) {
    const escapeHtml = (value: string | number) =>
        String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    const numberFormat = (type: Column["excel"]) =>
        type === "currency"
            ? String.raw`mso-number-format:'\#\,\#\#0'`
            : type === "number"
                ? String.raw`mso-number-format:'0'`
                : String.raw`mso-number-format:'\@'`;

    const headerCells = REPORT_COLUMNS.map(
        (column) => `<th style="${column.align === "right" ? "text-align:right;" : ""}">${escapeHtml(column.label)}</th>`
    ).join("");

    const bodyRows = rows
        .map((row, index) => {
            const cells = REPORT_COLUMNS.map((column) => {
                const value = column.value(row, index);
                const style = `${numberFormat(column.excel)};${column.align === "right" ? "text-align:right;" : ""}`;
                return `<td style="${style}">${escapeHtml(value)}</td>`;
            }).join("");
            return `<tr>${cells}</tr>`;
        })
        .join("");

    const span = REPORT_COLUMNS.length;

    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
<x:Name>Financial Report</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
</x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
<style>
  table { border-collapse: collapse; font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
  td, th { border: 0.5pt solid #D5D8DE; padding: 5px 8px; vertical-align: middle; }
  th { background: #4F46E5; color: #FFFFFF; font-weight: bold; font-size: 10pt; }
  .brand { font-size: 20pt; font-weight: bold; color: #4F46E5; border: none; }
  .sub { font-size: 10pt; color: #6E7280; border: none; }
  .meta { font-size: 10pt; color: #111111; border: none; }
  .totals { background: #EEF0FF; font-weight: bold; }
</style>
</head>
<body>
<table>
  <tr><td class="brand" colspan="${span}">${BRAND.name} — Financial Report</td></tr>
  <tr><td class="sub" colspan="${span}">${BRAND.tagline}</td></tr>
  <tr><td class="meta" colspan="${span}">Generated: ${escapeHtml(readableStamp(meta.generatedAt))}</td></tr>
  <tr><td class="meta" colspan="${span}">Scope: ${escapeHtml(meta.scopeLabel)} — ${rows.length} records</td></tr>
  <tr><td class="meta" colspan="${span}">${escapeHtml(filterSummary(meta))}</td></tr>
  <tr><td class="meta" colspan="${span}">Total Net Revenue: INR ${escapeHtml(amount(meta.summary.totalNet))}   |   Confirmed: ${meta.summary.confirmedCount}   |   Avg Order Value: INR ${escapeHtml(amount(meta.summary.avgOrderValue))}</td></tr>
  <tr><td colspan="${span}" style="border:none;"></td></tr>
  <tr>${headerCells}</tr>
  ${bodyRows}
  <tr class="totals">
    <td colspan="${span - 7}" style="text-align:right;">Totals</td>
    <td style="text-align:right;${numberFormat("number")}">${rows.reduce((sum, row) => sum + (row.tickets || 0), 0)}</td>
    <td style="text-align:right;${numberFormat("currency")}">${rows.reduce((sum, row) => sum + (row.grossRevenue || 0), 0)}</td>
    <td style="text-align:right;${numberFormat("currency")}">${rows.reduce((sum, row) => sum + (row.discount || 0), 0)}</td>
    <td style="text-align:right;${numberFormat("currency")}">${rows.reduce((sum, row) => sum + (row.revenue || 0), 0)}</td>
    <td colspan="4"></td>
  </tr>
</table>
</body>
</html>`;

    triggerDownload(
        new Blob(["﻿" + html], { type: "application/vnd.ms-excel;charset=utf-8;" }),
        `EpicShow_Financial_Report_${fileStamp(meta.generatedAt)}.xls`
    );
}

/* ───────────────────────────── PDF ─────────────────────────────
 * jsPDF's built-in fonts are WinAnsi-encoded and have no glyph for the rupee
 * sign, so amounts are labelled "INR" in the header instead of prefixed "₹".
 * ────────────────────────────────────────────────────────────── */

export function downloadPdf(rows: ReportRow[], meta: ReportMeta) {
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 30;
    const contentWidth = pageWidth - margin * 2;

    const pdfColumns = REPORT_COLUMNS.filter((column) => column.pdfWidth);
    const totalWidth = pdfColumns.reduce((sum, column) => sum + (column.pdfWidth || 0), 0);
    const scale = contentWidth / totalWidth;
    const widths = pdfColumns.map((column) => (column.pdfWidth || 0) * scale);

    /** Trims text to fit its column, since jsPDF will happily overflow a cell. */
    const fit = (text: string, width: number, size: number) => {
        doc.setFontSize(size);
        const padded = width - 8;
        if (doc.getTextWidth(text) <= padded) return text;
        let clipped = text;
        while (clipped.length > 1 && doc.getTextWidth(`${clipped}...`) > padded) {
            clipped = clipped.slice(0, -1);
        }
        return `${clipped}...`;
    };

    const drawHeader = () => {
        doc.setFillColor(...BRAND.primary);
        doc.rect(0, 0, pageWidth, 66, "F");

        // Logo mark: a rounded tile with the brand initial.
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(margin, 18, 30, 30, 7, 7, "F");
        doc.setTextColor(...BRAND.primary);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(19);
        doc.text("E", margin + 15, 39, { align: "center" });

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(16);
        doc.text(BRAND.name, margin + 40, 32);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text(BRAND.tagline, margin + 40, 44);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text("Financial Report", pageWidth - margin, 30, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(`Generated: ${readableStamp(meta.generatedAt)}`, pageWidth - margin, 44, { align: "right" });
    };

    const drawSummary = (top: number) => {
        const cards = [
            { label: "Total Net Revenue (INR)", value: amount(meta.summary.totalNet) },
            { label: "Transactions", value: intFormat.format(rows.length) },
            { label: "Confirmed", value: intFormat.format(meta.summary.confirmedCount) },
            { label: "Avg Order Value (INR)", value: amount(meta.summary.avgOrderValue) },
        ];
        const gap = 10;
        const cardWidth = (contentWidth - gap * (cards.length - 1)) / cards.length;

        cards.forEach((card, index) => {
            const x = margin + index * (cardWidth + gap);
            doc.setFillColor(248, 249, 252);
            doc.setDrawColor(...BRAND.line);
            doc.roundedRect(x, top, cardWidth, 44, 5, 5, "FD");

            doc.setTextColor(...BRAND.muted);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7);
            doc.text(card.label.toUpperCase(), x + 10, top + 16);

            doc.setTextColor(...BRAND.ink);
            doc.setFontSize(14);
            doc.text(card.value, x + 10, top + 34);
        });

        return top + 44;
    };

    const drawTableHeader = (top: number) => {
        doc.setFillColor(...BRAND.primaryDark);
        doc.rect(margin, top, contentWidth, 20, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);

        let x = margin;
        pdfColumns.forEach((column, index) => {
            const width = widths[index];
            const label = fit(column.pdfLabel ?? column.label, width, 7);
            if (column.align === "right") {
                doc.text(label, x + width - 4, top + 13, { align: "right" });
            } else {
                doc.text(label, x + 4, top + 13);
            }
            x += width;
        });

        return top + 20;
    };

    const drawFooters = () => {
        const pages = doc.getNumberOfPages();
        for (let page = 1; page <= pages; page += 1) {
            doc.setPage(page);
            doc.setDrawColor(...BRAND.line);
            doc.line(margin, pageHeight - 28, pageWidth - margin, pageHeight - 28);
            doc.setTextColor(...BRAND.muted);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);
            doc.text(
                `${BRAND.name} — Confidential. Generated from the admin console for internal use.`,
                margin,
                pageHeight - 15
            );
            doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 15, { align: "right" });
        }
    };

    // ── First page ──
    drawHeader();

    let y = 80;
    doc.setTextColor(...BRAND.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Scope: ${meta.scopeLabel} — ${rows.length} records    |    All amounts in INR`, margin, y);
    doc.text(filterSummary(meta), margin, y + 12);

    y = drawSummary(y + 24) + 18;
    y = drawTableHeader(y);

    const rowHeight = 16;
    doc.setFont("helvetica", "normal");

    rows.forEach((row, index) => {
        if (y + rowHeight > pageHeight - 40) {
            doc.addPage();
            drawHeader();
            y = drawTableHeader(84);
            doc.setFont("helvetica", "normal");
        }

        if (index % 2 === 1) {
            doc.setFillColor(...BRAND.zebra);
            doc.rect(margin, y, contentWidth, rowHeight, "F");
        }

        doc.setTextColor(...BRAND.ink);
        doc.setFontSize(7);

        let x = margin;
        pdfColumns.forEach((column, columnIndex) => {
            const width = widths[columnIndex];
            const raw = column.value(row, index);
            const text =
                column.excel === "currency"
                    ? amount(Number(raw))
                    : column.excel === "number"
                        ? intFormat.format(Number(raw))
                        : String(raw ?? "");

            if (column.align === "right") {
                doc.text(fit(text, width, 7), x + width - 4, y + 11, { align: "right" });
            } else {
                doc.text(fit(text, width, 7), x + 4, y + 11);
            }
            x += width;
        });

        doc.setDrawColor(...BRAND.line);
        doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);
        y += rowHeight;
    });

    // ── Totals ──
    if (y + 22 > pageHeight - 40) {
        doc.addPage();
        drawHeader();
        y = 84;
    }
    doc.setFillColor(238, 240, 255);
    doc.rect(margin, y, contentWidth, 20, "F");
    doc.setTextColor(...BRAND.primaryDark);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(
        `Totals — Tickets: ${intFormat.format(rows.reduce((sum, row) => sum + (row.tickets || 0), 0))}    ` +
        `Gross: INR ${amount(rows.reduce((sum, row) => sum + (row.grossRevenue || 0), 0))}    ` +
        `Discount: INR ${amount(rows.reduce((sum, row) => sum + (row.discount || 0), 0))}    ` +
        `Net Revenue: INR ${amount(rows.reduce((sum, row) => sum + (row.revenue || 0), 0))}`,
        margin + 6,
        y + 13
    );

    drawFooters();
    doc.save(`EpicShow_Financial_Report_${fileStamp(meta.generatedAt)}.pdf`);
}
