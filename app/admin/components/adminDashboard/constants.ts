import {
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
};

export const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Dashboard",
    items: [{ key: "dashboard", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Bookings",
    items: [
      { key: "movies", label: "Movies", icon: Film },
      { key: "sports", label: "Sports", icon: Trophy },
      { key: "gaming", label: "Gaming & Esports", icon: Gamepad2 },
      { key: "events", label: "Events", icon: CalendarDays },
    ],
  },
  {
    label: "Catalog & Add Content",
    items: [
      { key: "add-movie", label: "Manage Movie", icon: Film, badge: "TMDB" },
      { key: "add-sport", label: "Manage Sports", icon: Trophy },
      { key: "add-gaming", label: "Manage Gaming", icon: Gamepad2 },
      { key: "add-event", label: "Manage Events", icon: CalendarDays },
    ],
  },
  {
    label: "Operations",
    items: [
      { key: "orders", label: "Orders", icon: ReceiptText },
      { key: "venues", label: "Venues & Seats", icon: WalletCards },
      { key: "refunds", label: "Refunds & Claims", icon: RefreshCcw },
      { key: "customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Marketing & Growth",
    items: [
      { key: "coupons", label: "Coupons & Offers", icon: Gift },
      { key: "segments", label: "Customer Segments", icon: UsersRound },
    ],
  },
  {
    label: "Financial Analytics",
    items: [
      { key: "revenue", label: "Revenue Intelligence", icon: BarChart3 },
      { key: "reporting", label: "Reports & Export", icon: FileSpreadsheet },
    ],
  },
  {
    label: "System & Security",
    items: [
      { key: "staff", label: "Staff Access", icon: ShieldCheck },
      { key: "chat", label: "Support Chat", icon: MessagesSquare },
      { key: "notifications", label: "Push Broadcast", icon: Bell },
      { key: "settings", label: "Portal Settings", icon: Settings },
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

  if (section === "marketing") {
    if (leaf === "coupons") return "coupons";
    if (leaf === "segments") return "segments";
  }
  if (section === "analytics") {
    if (leaf === "revenue") return "revenue";
    if (leaf === "reporting" || leaf === "reports") return "reporting";
  }
  if (section === "system") {
    if (leaf === "staff") return "staff";
    if (leaf === "chat") return "chat";
    if (leaf === "notifications") return "notifications";
    if (leaf === "settings") return "settings";
  }

  return "dashboard";
}

export function isBookingType(value: ActivePage): value is BookingType {
  return BOOKING_TYPES.has(value);
}

export function getActiveArea(activeItem: ActivePage) {
  if (activeItem === "dashboard") return "Overview";
  if (["movies", "sports", "gaming", "trains", "events"].includes(activeItem)) return "Bookings";
  if (["add-movie", "add-sport", "add-gaming", "add-train", "add-event"].includes(activeItem)) return "Catalog";
  if (["orders", "venues", "refunds", "customers"].includes(activeItem)) return "Operations";
  if (["coupons", "segments"].includes(activeItem)) return "Marketing";
  if (["revenue", "reporting"].includes(activeItem)) return "Analytics";
  return "System";
}
