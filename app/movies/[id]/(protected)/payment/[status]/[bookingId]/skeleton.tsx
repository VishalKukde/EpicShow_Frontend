"use client";

import luxStyles from "../../../../components/cinemas.module.css";
import styles from "../../../review/review.module.css";

export const PaymentSkeleton = () => (
    <div className={`${luxStyles.lux} flex min-h-screen w-full select-none items-center justify-center bg-background px-4`}>
        <div role="status" className={`${styles.card} w-full max-w-sm text-center`}>
            <div className={styles.spinner} />
            <p className="mt-4 text-base font-semibold">Getting your booking</p>
            <p className={`mt-1 text-sm ${luxStyles.muted}`}>Please wait while we verify your payment.</p>
        </div>
    </div>
);
