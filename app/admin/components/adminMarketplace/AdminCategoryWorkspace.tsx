"use client";

import dynamic from "next/dynamic";
import UnderlineTabs from "../shared/UnderlineTabs";
import RouteOverview from "../adminDashboard/RouteOverview";
import type { ActivePage, BookingType, DashboardData } from "../adminDashboard/types";

const loading = () => <div className="app-state" role="status" aria-label="Loading"><span className="app-state-spinner" /></div>;
const AdminBookingTable = dynamic(() => import("../adminBookings/AdminBookingTable"), { loading });
const AdminAddMoviePanel = dynamic(() => import("../adminCatalog/AdminAddMoviePanel"), { loading });
const AdminAddSportPanel = dynamic(() => import("../adminCatalog/AdminAddSportPanel"), { loading });
const AdminAddGamingPanel = dynamic(() => import("../adminCatalog/AdminAddGamingPanel"), { loading });
const AdminEventsPanel = dynamic(() => import("../adminCatalog/events/AdminEventsPanel"), { loading });

const CATALOG: Record<BookingType, ActivePage | null> = {
  movies: "add-movie",
  sports: "add-sport",
  gaming: "add-gaming",
  events: "add-event",
  trains: "add-train",
};

type Tab = "catalog" | "bookings";
const TABS: readonly { key: Tab; label: string }[] = [
  { key: "catalog", label: "Catalog & listings" },
  { key: "bookings", label: "Bookings" },
];

/** One screen per category: its catalogue (including organizer listings) and its bookings. */
export default function AdminCategoryWorkspace({
  category,
  tab,
  dashboard,
  loading: dashboardLoading,
  onOpen,
}: {
  category: BookingType;
  tab: Tab;
  dashboard: DashboardData | null;
  loading: boolean;
  onOpen: (page: ActivePage) => void;
}) {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <UnderlineTabs tabs={TABS} value={tab} onChange={(next) => onOpen(next === "bookings" ? category : (CATALOG[category] as ActivePage))} />
      {tab === "bookings" ? (
        <>
          <RouteOverview activeItem={category} dashboard={dashboard} loading={dashboardLoading} />
          <AdminBookingTable key={category} type={category} />
        </>
      ) : category === "movies" ? (
        <AdminAddMoviePanel />
      ) : category === "sports" ? (
        <AdminAddSportPanel />
      ) : category === "gaming" ? (
        <AdminAddGamingPanel />
      ) : (
        <AdminEventsPanel />
      )}
    </div>
  );
}
