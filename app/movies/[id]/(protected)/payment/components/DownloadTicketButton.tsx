"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import { downloadTicketPdf } from "@/lib/ticketPdf";
import { toast } from "@/lib/toast";

interface Props {
    booking?: {
        _id: string;
        status?: string;
        date?: string;
        slot?: string;
        cinemaId?: string;
        seatIds?: string[];
        amount?: number;
    } | null;
    payment?: {
        paymentId?: string;
        status?: string;
    } | null;
    title?: string;
    venue?: string;
}

const UNUSABLE = ["failed", "cancelled", "refunded", "refund_initiated"];

export default function DownloadTicketButton({ booking, payment, title, venue }: Props) {
    const [loading, setLoading] = useState(false);
    const mode = useThemeStore((s) => s.mode);

    // There is no ticket to download for a missing, failed or cancelled booking.
    if (!booking?._id || UNUSABLE.includes(booking.status ?? "") || UNUSABLE.includes(payment?.status ?? "")) {
        return null;
    }

    const downloadPDF = async () => {
        try {
            setLoading(true);
            await downloadTicketPdf({
                title: "EpicShow Ticket",
                fileName: `EpicShow-Ticket-${booking._id}.pdf`,
                bookingId: booking._id,
                rows: [
                    ["Show", title],
                    ["Venue", venue ?? booking.cinemaId],
                    ["Date", booking.date],
                    ["Time", booking.slot],
                    ["Seats", booking.seatIds?.join(", ")],
                    ["Amount", booking.amount === undefined ? undefined : `Rs ${booking.amount}`],
                    ["Booking ID", booking._id],
                    ["Payment ID", payment?.paymentId],
                ],
            });
        } catch {
            toast.error("Unable to create the ticket PDF. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            type="button"
            onClick={downloadPDF}
            disabled={loading}
            className={`inline-flex cursor-pointer items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all duration-200 hover:shadow-xs disabled:cursor-wait disabled:opacity-70 ${mode === "dark"
                    ? "border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
        >
            {loading ? (
                <Loader2 size={14} className="animate-spin" />
            ) : (
                <Download size={14} strokeWidth={2} />
            )}

            {loading ? "Generating..." : "Download Ticket"}
        </button>
    );
}
