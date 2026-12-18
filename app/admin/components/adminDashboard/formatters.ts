export const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatCurrency = (val: number) => currency.format(val || 0);

export const compact = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatActiveLabel(item: string) {
  if (!item) return "Overview";
  if (item === "dashboard") return "Overview";
  if (item === "movies") return "Movies Booking";
  if (item === "sports") return "Sports Booking";
  if (item === "gaming") return "Gaming & Esports Booking";
  if (item === "trains") return "Transit & Trains Booking";
  if (item === "events") return "Event Bookings";
  if (item === "add-event") return "Events & Concerts";
  if (item === "add-movie") return "Movies & Screenings";
  if (item === "add-sport") return "Sports";
  if (item === "add-gaming") return "Gaming & Esports";
  if (item === "approvals") return "Listing Approvals";
  if (item === "organizers") return "Organizer Management";
  if (item === "payouts") return "Organizer Payouts";
  if (item === "audit") return "Audit Logs";
  if (item === "add-train") return "Manage Trains & Routes Catalog";
  if (item === "orders") return "All Orders";
  if (item === "venues") return "Venues & Seat Layouts";
  if (item === "refunds") return "Refunds & Claims";
  if (item === "customers") return "Customer Directory";
  if (item === "coupons") return "Coupons & Promo Offers";
  if (item === "segments") return "Customer Segments";
  if (item === "revenue") return "Revenue Intelligence";
  if (item === "reporting") return "Reports & Data Export";
  if (item === "staff") return "Staff Access & Roles";
  if (item === "chat") return "Support Management";
  if (item === "notifications") return "Push Broadcast Center";
  if (item === "settings") return "Platform Settings";
  return item.charAt(0).toUpperCase() + item.slice(1);
}
