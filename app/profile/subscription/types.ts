export type BillingCycle = "monthly" | "quarterly" | "yearly";

export type SubscriptionStatus = "active" | "cancelled" | "expired" | "past_due";

export type SubscriptionRecord = {
  _id: string;
  plan: "free" | "pro";
  status: SubscriptionStatus;
  startDate: string;
  endDate: string;
  paymentProvider: "razorpay";
  externalSubscriptionId?: string;
};

export type SubscriptionPayment = { amount: number; method: string | null; paidAt: string };

export type SubscriptionStatusResponse = {
  membership: "free" | "pro";
  isPro: boolean;
  planPrice: number;
  subscription: SubscriptionRecord | null;
  billingCycle: BillingCycle | null;
  payment: SubscriptionPayment | null;
  /** Set when a payment left unfinished earlier was found and settled just now. */
  notice: { type: "activated" | "refunded"; message: string; walletBalance?: number } | null;
};
