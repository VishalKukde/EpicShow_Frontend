import {
  Building2,
  ClipboardCheck,
  Landmark,
  ScrollText,
  BarChart3,
  Bell,
  CalendarDays,
  FileSpreadsheet,
  Film,
  Gamepad2,
  MessagesSquare,
  Gift,
  LayoutDashboard,
  ReceiptText,
  RefreshCcw,
  Settings,
  ShieldCheck,
  Trophy,
  UsersRound,
  Users,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import type { ActivePage, BookingType } from "./types";

type NavItem = {
  key: ActivePage;
  label: string;
  icon: LucideIcon;
  badge?: string;
  /** Other pages that belong to this entry (e.g. its bookings view), so it stays highlighted. */
  also?: ActivePage[];
};

export const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Dashboard",
    items: [{ key: "dashboard", label: "Overview", icon: LayoutDashboard }],
  },
  {
    // Each category keeps its catalogue and its bookings together on one screen.
    label: "Marketplace Management",
    items: [
      { key: "add-movie", label: "Movies & Screenings", icon: Film, badge: "TMDB", also: ["movies"] },
      { key: "add-sport", label: "Sports", icon: Trophy, also: ["sports"] },
      { key: "add-gaming", label: "Gaming & Esports", icon: Gamepad2, also: ["gaming"] },
      { key: "add-event", label: "Events & Concerts", icon: CalendarDays, also: ["events"] },
      { key: "approvals", label: "Listing Approvals", icon: ClipboardCheck },
      { key: "organizers", label: "Organizer Management", icon: Building2 },
    ],
  },
  {
    label: "Operations",
    items: [
      { key: "orders", label: "All Orders", icon: ReceiptText },
      { key: "venues", label: "Venues & Seats", icon: WalletCards },
      { key: "refunds", label: "Refunds & Claims", icon: RefreshCcw },
      { key: "customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Growth & Finance",
    items: [
      { key: "coupons", label: "Coupons & Offers", icon: Gift },
      { key: "segments", label: "Customer Segments", icon: UsersRound },
      { key: "revenue", label: "Revenue Intelligence", icon: BarChart3 },
      { key: "payouts", label: "Organizer Payouts", icon: Landmark },
      { key: "reporting", label: "Reports & Export", icon: FileSpreadsheet },
    ],
  },
  {
    label: "Platform & Security",
    items: [
      { key: "staff", label: "Staff Access & Roles", icon: ShieldCheck },
      { key: "chat", label: "Support Management", icon: MessagesSquare },
      { key: "notifications", label: "Push Broadcast", icon: Bell },
      { key: "audit", label: "Audit Logs", icon: ScrollText },
      { key: "settings", label: "Platform Settings", icon: Settings },
    ],
  },
];

export const BOOKING_TYPES = new Set<string>(["movies", "sports", "gaming", "trains", "events"]);

export const ACTIVE_PAGES = new Set<string>([
  "dashboard",
  "movies",
  "sports",
  "gaming",
  "trains",
  "events",
  "add-event",
  "add-movie",
  "add-sport",
  "add-gaming",
  "add-train",
  "orders",
  "venues",
  "refunds",
  "customers",
  "coupons",
  "segments",
  "revenue",
  "reporting",
  "approvals",
  "organizers",
  "payouts",
  "audit",
  "staff",
  "chat",
  "notifications",
  "settings",
]);

/**
 * Category series colour.
 *
 * The hue belongs to the CATEGORY, never to its position in a list — filtering a
 * category out must not repaint the others. The steps live in globals.css so the
 * light and dark values swap in one place; both were validated for colour-blind
 * separation on their own surface.
 */
export const CATEGORY_COLOR: Record<string, string> = {
  movies: "var(--admin-chart-movies)",
  sports: "var(--admin-chart-sports)",
  gaming: "var(--admin-chart-gaming)",
  trains: "var(--admin-chart-trains)",
  events: "var(--admin-chart-events)",
};

/** Fixed render order, so neighbouring marks are always the validated pairs. */
export const CATEGORY_ORDER = ["movies", "sports", "gaming", "events"] as const;

export const categoryColor = (type?: string) =>
  (type && CATEGORY_COLOR[type]) || "var(--admin-text-muted)";

/** Sorts category rows into CATEGORY_ORDER; unknown types keep their relative order at the end. */
export function sortByCategoryOrder<T extends { type?: string }>(rows: T[]): T[] {
  const rank = (type?: string) => {
    const index = CATEGORY_ORDER.indexOf((type ?? "") as (typeof CATEGORY_ORDER)[number]);
    return index === -1 ? CATEGORY_ORDER.length : index;
  };
  return [...rows].sort((a, b) => rank(a.type) - rank(b.type));
}

export const ADMIN_PAGE_ROUTES: Record<ActivePage, string> = {
  dashboard: "/admin",
  movies: "/admin/bookings/movies",
  sports: "/admin/bookings/sports",
  gaming: "/admin/bookings/gaming",
  trains: "/admin/bookings/trains",
  events: "/admin/bookings/events",
  "add-event": "/admin/catalog/add-event",
  "add-movie": "/admin/catalog/add-movie",
  "add-sport": "/admin/catalog/add-sport",
  "add-gaming": "/admin/catalog/add-gaming",
  "add-train": "/admin/catalog/add-train",
  orders: "/admin/operation/order",
  venues: "/admin/operation/venues",
  refunds: "/admin/operation/refunds",
  customers: "/admin/operation/customers",
  coupons: "/admin/marketing/coupons",
  segments: "/admin/marketing/segments",
  revenue: "/admin/analytics/revenue",
  reporting: "/admin/analytics/reporting",
  approvals: "/admin/marketplace/approvals",
  organizers: "/admin/marketplace/organizers",
  payouts: "/admin/analytics/payouts",
  audit: "/admin/system/audit",
  staff: "/admin/system/staff",
  chat: "/admin/system/chat",
  notifications: "/admin/system/notifications",
  settings: "/admin/system/settings",
};

export function getAdminRoute(activeItem: ActivePage) {
  return ADMIN_PAGE_ROUTES[activeItem] || ADMIN_PAGE_ROUTES.dashboard;
}

export function getActivePageFromPath(pathname: string): ActivePage {
  const cleanPath = pathname.split("?")[0].replace(/\/+$/, "") || "/admin";
  const exactMatch = Object.entries(ADMIN_PAGE_ROUTES).find(([, route]) => route === cleanPath);
  if (exactMatch) return exactMatch[0] as ActivePage;

  const parts = cleanPath.split("/").filter(Boolean);
  const section = parts[1];
  const leaf = parts[2];

  if (section === "catalog") {
    if (leaf === "add-movie" || leaf === "movie") return "add-movie";
    if (leaf === "add-sport" || leaf === "sport") return "add-sport";
    if (leaf === "add-gaming" || leaf === "gaming") return "add-gaming";
    if (leaf === "add-train" || leaf === "train") return "add-train";
    if (leaf === "add-event" || leaf === "event") return "add-event";
  }

  if (section === "bookings" && ACTIVE_PAGES.has(leaf)) {
    return leaf as ActivePage;
  }

  if (section === "operation") {
    if (leaf === "order" || leaf === "orders") return "orders";
    if (leaf === "venue" || leaf === "venues") return "venues";
    if (leaf === "refund" || leaf === "refunds") return "refunds";
    if (leaf === "customer" || leaf === "customers") return "customers";
  }

  if (section === "marketplace") {
    if (leaf === "approvals") return "approvals";
    if (leaf === "organizers") return "organizers";
  }
  if (section === "marketing") {
    if (leaf === "coupons") return "coupons";
    if (leaf === "segments") return "segments";
  }
  if (section === "analytics") {
    if (leaf === "revenue") return "revenue";
    if (leaf === "reporting" || leaf === "reports") return "reporting";
    if (leaf === "payouts") return "payouts";
  }
  if (section === "system") {
    if (leaf === "staff") return "staff";
    if (leaf === "chat") return "chat";
    if (leaf === "notifications") return "notifications";
    if (leaf === "settings") return "settings";
    if (leaf === "audit") return "audit";
  }

  return "dashboard";
}

export function isBookingType(value: ActivePage): value is BookingType {
  return BOOKING_TYPES.has(value);
}

export function getActiveArea(activeItem: ActivePage) {
  if (activeItem === "dashboard") return "Overview";
  if (["movies", "sports", "gaming", "trains", "events"].includes(activeItem)) return "Bookings";
  if (["add-movie", "add-sport", "add-gaming", "add-train", "add-event", "approvals", "organizers"].includes(activeItem)) return "Marketplace";
  if (["orders", "venues", "refunds", "customers"].includes(activeItem)) return "Operations";
  if (["coupons", "segments"].includes(activeItem)) return "Marketing";
  if (["revenue", "reporting", "payouts"].includes(activeItem)) return "Growth & Finance";
  return "System";
}
