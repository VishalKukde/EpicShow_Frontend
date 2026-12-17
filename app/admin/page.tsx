"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { apiFetch } from "@/lib/api";
import AdminPageTitle from "./components/adminDashboard/AdminPageTitle";
import AdminSidebar from "./components/adminDashboard/AdminSidebar";
import AdminTopbar from "./components/adminDashboard/AdminTopbar";
import DashboardOverview from "./components/adminDashboard/DashboardOverview";
import RouteOverview from "./components/adminDashboard/RouteOverview";
import { getActiveArea, getActivePageFromPath, getAdminRoute, isBookingType } from "./components/adminDashboard/constants";
import { formatActiveLabel } from "./components/adminDashboard/formatters";
import type { ActivePage, DashboardData } from "./components/adminDashboard/types";

function PanelLoading() {
  return (
    <div className="app-state" role="status" aria-label="Loading">
      <span className="app-state-spinner" />
    </div>
  );
}

// Each admin screen is its own chunk, fetched when it is first opened.
const AdminBookingTable = dynamic(() => import("./components/adminBookings/AdminBookingTable"), { loading: PanelLoading });
const AdminCustomersTable = dynamic(() => import("./components/adminOperations/customer/AdminCustomersTable"), { loading: PanelLoading });
const AdminOrdersTable = dynamic(() => import("./components/adminOperations/orders/AdminOrdersTable"), { loading: PanelLoading });
const AdminRefundsPanel = dynamic(() => import("./components/adminOperations/refunds/AdminRefundsPanel"), { loading: PanelLoading });
const AdminVenuesPanel = dynamic(() => import("./components/adminOperations/venue/AdminVenuesPanel"), { loading: PanelLoading });
const AdminCouponsPanel = dynamic(() => import("./components/adminMarketing/coupons/AdminCouponsPanel"), { loading: PanelLoading });
const AdminSegmentsPanel = dynamic(() => import("./components/adminMarketing/segments/AdminSegmentsPanel"), { loading: PanelLoading });
const AdminRevenuePanel = dynamic(() => import("./components/adminFinancial/revenue/AdminRevenuePanel"), { loading: PanelLoading });
const AdminReportingPanel = dynamic(() => import("./components/adminFinancial/reporting/AdminReportingPanel"), { loading: PanelLoading });
const AdminStaffPanel = dynamic(() => import("./components/adminSystem/staff/AdminStaffPanel"), { loading: PanelLoading });
const AdminChatPanel = dynamic(() => import("./components/adminSystem/chat/AdminChatPanel"), { loading: PanelLoading });
const AdminNotificationsPanel = dynamic(() => import("./components/adminSystem/notifications/AdminNotificationsPanel"), { loading: PanelLoading });
const AdminSettingsPanel = dynamic(() => import("./components/adminSystem/settings/AdminSettingsPanel"), { loading: PanelLoading });
const AdminAddMoviePanel = dynamic(() => import("./components/adminCatalog/AdminAddMoviePanel"), { loading: PanelLoading });
const AdminAddSportPanel = dynamic(() => import("./components/adminCatalog/AdminAddSportPanel"), { loading: PanelLoading });
const AdminAddGamingPanel = dynamic(() => import("./components/adminCatalog/AdminAddGamingPanel"), { loading: PanelLoading });
const AdminEventsPanel = dynamic(() => import("./components/adminCatalog/events/AdminEventsPanel"), { loading: PanelLoading });
const AdminAddTrainPanel = dynamic(() => import("./components/adminCatalog/AdminAddTrainPanel"), { loading: PanelLoading });
const AdminComingSoonPanel = dynamic(() => import("./components/adminDashboard/AdminComingSoonPanel"), { loading: PanelLoading });

export default function Dashboard() {
  const pathname = usePathname();
  const router = useRouter();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboardData = useCallback(() => {
    setLoading(true);
    apiFetch("/admin/dashboard", { notifyOnError: false })
      .then((payload: { data: DashboardData }) => {
        setDashboard(payload.data);
        setError("");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load admin dashboard");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadDashboardData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboardData]);

  const activeItem = useMemo(() => getActivePageFromPath(pathname || "/admin"), [pathname]);
  const activeLabel = useMemo(() => formatActiveLabel(activeItem), [activeItem]);
  const activeArea = useMemo(() => getActiveArea(activeItem), [activeItem]);

  const handleSelect = (item: ActivePage) => {
    if (item === activeItem) return;
    router.push(getAdminRoute(item));
  };

  const isChatPage = activeItem === "chat";

  return (
    <div
      className="admin-shell"
      style={{
        display: "flex",
        height: "100vh",
        fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        overflow: "hidden",
        fontSize: 13,
      }}
    >
      <AdminSidebar activeItem={activeItem} onSelect={handleSelect} />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <AdminTopbar activeArea={activeArea} activeLabel={activeLabel} />

        <main
          style={{
            flex: 1,
            minHeight: 0,
            display: isChatPage ? "flex" : undefined,
            flexDirection: isChatPage ? "column" : undefined,
            // The chat sizes itself to the viewport and scrolls internally,
            // so the page must not scroll as well.
            overflowY: isChatPage ? "hidden" : "auto",
            padding: isChatPage ? 0 : 24,
            paddingBottom: 0,
          }}
        >
          {/* Data screens skip the heading: the top bar already names them. */}
          {!isChatPage && activeItem !== "dashboard" && !["orders", "refunds", "customers", "reporting", "staff", "notifications", "settings", "venues", "add-event"].includes(activeItem) && !isBookingType(activeItem) && (
            <AdminPageTitle activeItem={activeItem} activeLabel={activeLabel} />
          )}

          {error && (
            <div
              style={{
                background: "var(--auth-error-bg)",
                color: "var(--auth-error-text)",
                border: "1px solid var(--auth-error-border)",
                borderRadius: 16,
                padding: 16,
                marginBottom: 18,
                fontWeight: 800,
              }}
            >
              {error}
            </div>
          )}

          {activeItem === "dashboard" ? (
            <DashboardOverview dashboard={dashboard} loading={loading} />
          ) : isBookingType(activeItem) ? (
            <>
              <RouteOverview activeItem={activeItem} dashboard={dashboard} loading={loading} />
              <AdminBookingTable key={activeItem} type={activeItem} />
            </>
          ) : activeItem === "add-movie" ? (
            <AdminAddMoviePanel />
          ) : activeItem === "add-sport" ? (
            <AdminAddSportPanel />
          ) : activeItem === "add-event" ? (
            <AdminEventsPanel />
          ) : activeItem === "add-gaming" ? (
            <AdminAddGamingPanel />
          ) : activeItem === "add-train" ? (
            <AdminAddTrainPanel />
          ) : activeItem === "orders" ? (
            <AdminOrdersTable />
          ) : activeItem === "venues" ? (
            <AdminVenuesPanel />
          ) : activeItem === "customers" ? (
            <AdminCustomersTable />
          ) : activeItem === "refunds" ? (
            <AdminRefundsPanel />
          ) : activeItem === "coupons" ? (
            <AdminCouponsPanel />
          ) : activeItem === "segments" ? (
            <AdminSegmentsPanel />

          ) : activeItem === "revenue" ? (
            <AdminRevenuePanel dashboard={dashboard} loading={loading} />
          ) : activeItem === "reporting" ? (
            <AdminReportingPanel />
          ) : activeItem === "staff" ? (
            <AdminStaffPanel />
          ) : activeItem === "chat" ? (
            <AdminChatPanel />
          ) : activeItem === "notifications" ? (
            <AdminNotificationsPanel />
          ) : activeItem === "settings" ? (
            <AdminSettingsPanel />
          ) : (
            <AdminComingSoonPanel label={activeLabel} />
          )}
        </main>
      </div>
    </div>
  );
}
