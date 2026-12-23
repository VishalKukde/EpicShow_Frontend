"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "@/lib/api";
import TicketShareButton from "@/components/TicketShareButton";
import DirectionsButton from "@/components/DirectionsButton";
import SeatPassButton from "@/components/SeatPassButton";
import SplitCostButton from "@/components/split/SplitCostButton";
import { BOOKING_STATUS } from "@/constants/Constants";
import { toast } from "@/lib/toast";
import { downloadTicketPdf, type TicketPdfRow } from "@/lib/ticketPdf";

type TicketFooterProps = {
  venue?: string;
  showName?: string;
  bookingId: string;
  bookingStatus: string;
  cancelEndpoint?: string;
  cancelMethod?: "PATCH" | "PUT";
  movieId?: string;
  cinemaId?: string;
  date?: string;
  slot?: string;
  seatIds?: string[];
  amount?: number;
  posterUrl?: string;
  pdfRows: TicketPdfRow[];
};

export default function TicketFooter({
  venue,
  showName,
  bookingId,
  bookingStatus,
  cancelEndpoint,
  cancelMethod = "PATCH",
  movieId,
  cinemaId,
  date,
  slot,
  seatIds,
  amount,
  posterUrl,
  pdfRows,
}: TicketFooterProps) {
  const [loading, setLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowCancelModal(false);
      }
    };

    if (showCancelModal) {
      window.addEventListener("keydown", handleEsc);
    }

    return () => window.removeEventListener("keydown", handleEsc);
  }, [showCancelModal]);

  const canDownload =
    bookingStatus !== BOOKING_STATUS.CANCELLED &&
    bookingStatus !== BOOKING_STATUS.FAILED &&
    bookingStatus !== BOOKING_STATUS.REFUNDED;

  const chip = "inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 transition hover:border-gray-300 hover:bg-gray-50 cursor-pointer sm:h-8 sm:w-auto sm:shrink-0 sm:rounded-lg [&_svg]:h-3.5 [&_svg]:w-3.5";

  const handleDownload = async () => {
    try {
      await downloadTicketPdf({
        title: "EpicShow Ticket",
        rows: pdfRows,
        fileName: `EpicShow-Ticket-${bookingId}.pdf`,
        bookingId,
      });
    } catch {
      toast.error("Unable to create the ticket PDF. Please try again.");
    }
  };

  const handleCancelConfirm = async () => {
    try {
      setLoading(true);
      await apiFetch(cancelEndpoint || `/cancel/${bookingId}`, { method: cancelMethod });
      toast.success("Ticket cancelled. The refund reaches your wallet once approved.");
      window.setTimeout(() => window.location.reload(), 650);
    } catch {
      toast.error("Unable to cancel ticket right now. Please try again.");
    } finally {
      setLoading(false);
      setShowCancelModal(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2.5 rounded-xl border border-gray-200 bg-gray-50/70 p-2.5 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-2 sm:p-2">
        <div className="order-2 grid grid-cols-2 gap-2 sm:order-none sm:flex sm:flex-nowrap sm:items-center [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-auto">
          {canDownload && (
            <>
              <DirectionsButton venue={venue} className={chip} />
              <SeatPassButton bookingId={bookingId} seatCount={seatIds?.length ?? 0} className={chip} />
            </>
          )}
          {bookingStatus === BOOKING_STATUS.CANCELLED ? (
            <button
              disabled
              className="h-9 w-full whitespace-nowrap rounded-xl px-2.5 text-xs font-medium border border-red-200 bg-red-50 text-red-700 cursor-not-allowed sm:h-8 sm:w-auto sm:shrink-0 sm:rounded-lg"
            >
              Cancelled
            </button>
          ) : bookingStatus === BOOKING_STATUS.UPCOMING ? (
            <button
              onClick={() => setShowCancelModal(true)}
              disabled={loading}
              className="h-9 w-full whitespace-nowrap rounded-xl px-2.5 text-xs font-medium border border-red-200 bg-white text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer sm:h-8 sm:w-auto sm:shrink-0 sm:rounded-lg"
            >
              {loading ? "Cancelling..." : "Cancel Ticket"}
            </button>
          ) : null}
          <SplitCostButton
            bookingId={bookingId}
            seatCount={seatIds?.length ?? 0}
            className={chip}
          />
        </div>

        <div className="order-1 flex items-center gap-2 sm:order-none sm:ml-auto sm:shrink-0">
          {canDownload && (
            <button
              type="button"
              onClick={handleDownload}
              className="h-10 flex-1 whitespace-nowrap rounded-xl bg-gray-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-black cursor-pointer sm:h-8 sm:flex-none sm:shrink-0 sm:rounded-lg sm:px-2.5 sm:text-xs sm:font-medium"
            >
              Download Ticket
            </button>
          )}

          <TicketShareButton
            iconOnly
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 transition hover:border-gray-300 hover:bg-gray-50 sm:h-8 sm:w-8 sm:rounded-lg"
            movieTitle={showName}
            movieId={movieId}
            bookingId={bookingId}
            cinemaId={cinemaId}
            date={date}
            slot={slot}
            seatIds={seatIds}
            amount={amount}
            status={bookingStatus}
            posterUrl={posterUrl}
          />
        </div>
      </div>

      {showCancelModal &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setShowCancelModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Cancel booking"
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5 animate-in zoom-in-95 duration-200 sm:rounded-3xl sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
                  <AlertTriangle size={24} />
                </div>

                <h3 className="text-base font-bold text-gray-900 sm:text-lg">
                  Cancel Booking?
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm">
                  Are you sure you want to cancel this ticket? This action cannot
                  be undone.
                </p>

                <div className="mt-6 flex w-full gap-3">
                  <button
                    onClick={() => setShowCancelModal(false)}
                    className="flex-1 rounded-xl border border-gray-200 py-2.5 font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                  >
                    Keep Ticket
                  </button>

                  <button
                    onClick={handleCancelConfirm}
                    disabled={loading}
                    className="flex-1 rounded-xl bg-red-600 py-2.5 font-medium text-white shadow-sm transition hover:bg-red-700 cursor-pointer disabled:opacity-70"
                  >
                    {loading ? "Cancelling..." : "Yes, Cancel"}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
