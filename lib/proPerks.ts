export type Membership = "free" | "pro";

export type TicketLimits = { free: number; pro: number };

/**
 * Seats a member of each tier may hold in one booking.
 *
 * Admins change these in Portal Settings; `platformStore` pushes the live
 * values in here so the many non-React callers of `getTicketLimit` stay
 * correct without threading the settings through every call site.
 */
const DEFAULT_TICKET_LIMITS: TicketLimits = { free: 2, pro: 5 };

let ticketLimits: TicketLimits = { ...DEFAULT_TICKET_LIMITS };

export function setTicketLimits(limits?: Partial<TicketLimits> | null) {
  ticketLimits = {
    free: Number(limits?.free) > 0 ? Number(limits?.free) : DEFAULT_TICKET_LIMITS.free,
    pro: Number(limits?.pro) > 0 ? Number(limits?.pro) : DEFAULT_TICKET_LIMITS.pro,
  };
}

export function getTicketLimits(): TicketLimits {
  return ticketLimits;
}

export function getTicketLimit(membership?: Membership | string | null) {
  return membership === "pro" ? ticketLimits.pro : ticketLimits.free;
}
