"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOrganizer } from "../components/OrganizerContext";
import { ALL_ORG_ITEMS } from "../components/nav";
import { Notice } from "@/components/marketplace/ui";
import ListingsPanel from "../components/ListingsPanel";
import ListingForm from "../components/ListingForm";
import { BookingsPanel, CheckInPanel, InventoryPanel } from "../components/OperationsPanels";
import { AnalyticsPanel, EarningsPanel, OverviewPanel } from "../components/BusinessPanels";
import { CouponsPanel } from "../components/CouponsPanel";
import { FoodMenuPanel, FoodOrdersPanel } from "../components/FoodPanels";
import { NotificationsPanel, ProfilePanel, SoonPanel, TeamPanel } from "../components/OrganizationPanels";


export default function OrganizerPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = use(params);
  const path = slug.join("/");
  const { can } = useOrganizer();
  const router = useRouter();
  const item = ALL_ORG_ITEMS.find((i) => i.slug === path);
  const allowed = !item?.perm || can(item.perm);

  // Staff without an overview (e.g. check-in) land on their first allowed screen.
  const home = ALL_ORG_ITEMS.find((i) => !i.soon && (!i.perm || can(i.perm)));
  useEffect(() => {
    if (path === "" && !can("analytics.view") && home) router.replace(`/organizer/${home.slug}`);
  }, [path, can, home, router]);

  const editing = slug[0] === "listings" && slug.length === 2 && slug[1] !== "new";
  if (editing) return can("booking.view") ? <ListingForm key={slug[1]} listingId={slug[1]} /> : <Notice>Your role cannot open listings.</Notice>;
  if (path === "listings/new") return can("listing.create") ? <ListingForm key="new" /> : <Notice>Your role cannot create listings.</Notice>;
  if (!item) return <Notice>That page does not exist.</Notice>;
  if (!allowed) return <Notice>Your role does not include access to {item.label}.</Notice>;
  if (item.soon) return <SoonPanel title={item.label} />;

  switch (path) {
    case "": return <OverviewPanel />;
    case "listings": return <ListingsPanel mode="all" />;
    case "approvals": return <ListingsPanel mode="approvals" />;
    case "bookings": return <BookingsPanel mode="bookings" />;
    case "attendees": return <BookingsPanel mode="attendees" />;
    case "reports": return <BookingsPanel mode="reports" />;
    case "inventory": return <InventoryPanel />;
    case "checkin": return <CheckInPanel />;
    case "food-orders": return <FoodOrdersPanel />;
    case "food-menu": return <FoodMenuPanel />;
    case "analytics": return <AnalyticsPanel />;
    case "earnings": return <EarningsPanel />;
    case "coupons": return <CouponsPanel />;
    case "team": return <TeamPanel />;
    case "notifications": return <NotificationsPanel />;
    case "profile": return <ProfilePanel />;
    default: return <SoonPanel title={item.label} />;
  }
}
