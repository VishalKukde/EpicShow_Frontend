import {
  BarChart3, Bell, CalendarClock, CheckCircle2, ClipboardList, Gift, Headset, LayoutDashboard, ListChecks, Megaphone,
  PlusCircle, QrCode, ReceiptText, RefreshCcw, Settings, Store, Ticket, Users, UsersRound, Wallet, FileSpreadsheet, Building2, MapPin, UtensilsCrossed, ChefHat,
  type LucideIcon,
} from "lucide-react";

export type OrgNavItem = {
  slug: string;
  label: string;
  icon: LucideIcon;
  /** Shown only to members holding this permission. Empty means everyone. */
  perm?: string;
  /** Not built yet: shown disabled. */
  soon?: boolean;
};

export const ORG_NAV: { label: string; items: OrgNavItem[] }[] = [
  { label: "Dashboard", items: [{ slug: "", label: "Overview", icon: LayoutDashboard, perm: "analytics.view" }] },
  {
    label: "Listing Management",
    items: [
      { slug: "listings", label: "My Listings", icon: ListChecks, perm: "booking.view" },
      { slug: "listings/new", label: "Create Listing", icon: PlusCircle, perm: "listing.create" },
      { slug: "approvals", label: "Approval Status", icon: CheckCircle2, perm: "booking.view" },
      { slug: "schedule", label: "Schedule & Sessions", icon: CalendarClock, perm: "listing.update", soon: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { slug: "bookings", label: "Orders & Bookings", icon: ReceiptText, perm: "booking.view" },
      { slug: "inventory", label: "Tickets & Inventory", icon: Ticket, perm: "ticket.manage" },
      { slug: "venues", label: "Venues & Seating", icon: MapPin, perm: "ticket.manage", soon: true },
      { slug: "attendees", label: "Attendees & Customers", icon: Users, perm: "attendee.view" },
      { slug: "checkin", label: "QR Check-in", icon: QrCode, perm: "checkin.manage" },
      { slug: "food-orders", label: "Food Orders", icon: UtensilsCrossed, perm: "food.view" },
      { slug: "food-menu", label: "Food Menu", icon: ChefHat, perm: "food.view" },
      { slug: "refunds", label: "Refunds & Claims", icon: RefreshCcw, perm: "booking.view", soon: true },
    ],
  },
  {
    label: "Marketing & Growth",
    items: [
      { slug: "coupons", label: "Coupons & Offers", icon: Gift, perm: "coupon.manage" },
      { slug: "segments", label: "Customer Segments", icon: UsersRound, perm: "analytics.view", soon: true },
      { slug: "promotions", label: "Promotions & Announcements", icon: Megaphone, perm: "analytics.view", soon: true },
    ],
  },
  {
    label: "Business Analytics",
    items: [
      { slug: "analytics", label: "Revenue & Analytics", icon: BarChart3, perm: "analytics.view" },
      { slug: "earnings", label: "Earnings & Payouts", icon: Wallet, perm: "payout.view" },
      { slug: "reports", label: "Reports & Export", icon: FileSpreadsheet, perm: "report.export" },
    ],
  },
  {
    label: "Organization",
    items: [
      { slug: "team", label: "Team & Staff Access", icon: UsersRound, perm: "team.manage" },
      { slug: "notifications", label: "Notifications", icon: Bell },
      { slug: "support", label: "Support Chat", icon: Headset, soon: true },
      { slug: "profile", label: "Organization Profile", icon: Building2 },
      { slug: "settings", label: "Settings", icon: Settings, perm: "org.update", soon: true },
    ],
  },
];

export const ALL_ORG_ITEMS = ORG_NAV.flatMap((s) => s.items);
export const ORG_ICONS = { Store, ClipboardList };
