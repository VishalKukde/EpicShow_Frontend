"use client";

import { useEffect } from "react";
import { pageControls } from "@/store/voiceBookingStore";

/** Lets the assistant open the payment page from a summary. Paying is always the person's own tap. */
export function useVoiceReviewControls(openPayment: () => unknown) {
  // Refreshed on every render so it uses the current selection.
  useEffect(() => {
    pageControls.review = {
      proceed: () => {
        void openPayment();
        return "Opening payment. Choose how to pay and confirm it yourself; I never pay for you.";
      },
    };
    return () => {
      pageControls.review = undefined;
    };
  });
}
