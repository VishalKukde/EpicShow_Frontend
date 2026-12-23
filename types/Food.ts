export type FoodCategory = "popcorn" | "snacks" | "meals" | "desserts" | "combo" | "drinks" | "other";
export type FoodOrderStatus = "pending" | "ready" | "completed" | "cancelled";

/** A menu item as the API returns it. Prices are rupees. */
export interface FoodItem {
  id: string;
  theatreId: string;
  name: string;
  description: string;
  category: FoodCategory;
  price: number;
  image: string;
  /** null = unlimited */
  stock: number | null;
  isAvailable: boolean;
  soldOut: boolean;
  disabledByAdmin?: boolean;
  disabledReason?: string;
}

export interface FoodMenu {
  enabled: boolean;
  limits?: { maxQtyPerItem: number; maxItemsPerOrder: number };
  items: FoodItem[];
  message?: string;
}

/** What the customer picked. Name and price are for display only; the server prices the order. */
export interface FoodLine {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
}

export interface FoodOrder {
  id: string;
  orderNo: string;
  bookingId: string;
  theatreId: string;
  showId: string;
  showStartsAt: string | null;
  screenName: string;
  movieTitle: string;
  customerName: string;
  items: { foodItemId: string; name: string; price: number; qty: number }[];
  totalAmount: number;
  status: FoodOrderStatus;
  readyAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string;
  createdAt: string;
  itemCount?: number;
  isLate?: boolean;
  organizationId?: string | null;
}

export const FOOD_CATEGORY_LABEL: Record<FoodCategory | "all", string> = {
  all: "All",
  popcorn: "Popcorn",
  snacks: "Snacks",
  meals: "Meals",
  desserts: "Desserts",
  combo: "Combos",
  drinks: "Beverages",
  other: "Other",
};

/** Menus are managed as two groups: everything that is not a drink is food. */
export type FoodGroup = "food" | "beverage";
export const foodGroupOf = (category: FoodCategory): FoodGroup => (category === "drinks" ? "beverage" : "food");

export interface FoodTemplate {
  id: string;
  name: string;
  description: string;
  category: FoodCategory;
  /** Rupees */
  suggestedPrice: number;
  image: string;
  isActive: boolean;
  /** Already on the selected theatre menu */
  added: boolean;
}
