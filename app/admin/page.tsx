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
const AdminFoodPanel = dynamic(() => import("./components/adminOperations/food/AdminFoodPanel"), { loading: PanelLoading });
const AdminVenuesPanel = dynamic(() => import("./components/adminOperations/venue/AdminVenuesPanel"), { loading: PanelLoading });
const AdminCouponsPanel = dynamic(() => import("./components/adminMarketing/coupons/AdminCouponsPanel"), { loading: PanelLoading });
const AdminSegmentsPanel = dynamic(() => import("./components/adminMarketing/segments/AdminSegmentsPanel"), { loading: PanelLoading });
const AdminRevenuePanel = dynamic(() => import("./components/adminFinancial/revenue/AdminRevenuePanel"), { loading: PanelLoading });
const AdminReportingPanel = dynamic(() => import("./components/adminFinancial/reporting/AdminReportingPanel"), { loading: PanelLoading });
const AdminStaffPanel = dynamic(() => import("./components/adminSystem/staff/AdminStaffPanel"), { loading: PanelLoading });
const AdminChatPanel = dynamic(() => import("./components/adminSystem/chat/AdminChatPanel"), { loading: PanelLoading });
const AdminNotificationsPanel = dynamic(() => import("./components/adminSystem/notifications/AdminNotificationsPanel"), { loading: PanelLoading });
const AdminSettingsPanel = dynamic(() => import("./components/adminSystem/settings/AdminSettingsPanel"), { loading: PanelLoading });
const AdminCategoryWorkspace = dynamic(() => import("./components/adminMarketplace/AdminCategoryWorkspace"), { loading: PanelLoading });
const AdminApprovalsPanel = dynamic(() => import("./components/adminMarketplace/AdminApprovalsPanel"), { loading: PanelLoading });
const AdminOrganizersPanel = dynamic(() => import("./components/adminMarketplace/AdminOrganizersPanel"), { loading: PanelLoading });
const AdminPayoutsPanel = dynamic(() => import("./components/adminMarketplace/AdminPayoutsPanel"), { loading: PanelLoading });
const AdminAuditPanel = dynamic(() => import("./components/adminMarketplace/AdminAuditPanel"), { loading: PanelLoading });
const AdminMarketplaceOverview = dynamic(() => import("./components/adminMarketplace/AdminMarketplaceOverview"), { loading: PanelLoading });
const AdminComingSoonPanel = dynamic(() => import("./components/adminDashboard/AdminComingSoonPanel"), { loading: PanelLoading });

export default function Dashboard() {
  const pathname = usePathname();
  const router = useRouter();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [navOpen, setNavOpen] = useState(false);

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
        height: "100dvh",
        fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        overflow: "hidden",
        fontSize: 13,
      }}
    >
      <AdminSidebar activeItem={activeItem} onSelect={handleSelect} open={navOpen} onClose={() => setNavOpen(false)} />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <AdminTopbar activeArea={activeArea} activeLabel={activeLabel} onMenu={() => setNavOpen(true)} />

        <main
          className={isChatPage ? undefined : "admin-main"}
          style={{
            flex: 1,
            minHeight: 0,
            display: isChatPage ? "flex" : undefined,
            flexDirection: isChatPage ? "column" : undefined,
            // The chat sizes itself to the viewport and scrolls internally,
            // so the page must not scroll as well.
            overflowY: isChatPage ? "hidden" : "auto",
            padding: isChatPage ? 0 : "var(--admin-pad, 24px)",
            paddingBottom: 0,
          }}
        >
          {/* Data screens skip the heading: the top bar already names them. */}
          {!isChatPage && activeItem !== "dashboard" && !["orders", "refunds", "customers", "reporting", "staff", "notifications", "settings", "venues", "food", "add-event", "add-movie", "add-sport", "add-gaming", "approvals", "organizers", "payouts", "audit"].includes(activeItem) && !isBookingType(activeItem) && (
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
            <>
              <DashboardOverview dashboard={dashboard} loading={loading} />
              <AdminMarketplaceOverview />
            </>
          ) : isBookingType(activeItem) ? (
            <AdminCategoryWorkspace category={activeItem} tab="bookings" dashboard={dashboard} loading={loading} onOpen={handleSelect} />
          ) : activeItem === "add-movie" || activeItem === "add-sport" || activeItem === "add-gaming" || activeItem === "add-event" ? (
            <AdminCategoryWorkspace
              category={({ "add-movie": "movies", "add-sport": "sports", "add-gaming": "gaming", "add-event": "events" } as const)[activeItem]}
              tab="catalog"
              dashboard={dashboard}
              loading={loading}
              onOpen={handleSelect}
            />
          ) : isBookingType(activeItem) ? (
            <>
              <RouteOverview activeItem={activeItem} dashboard={dashboard} loading={loading} />
              <AdminBookingTable key={activeItem} type={activeItem} />
            </>
          ) : activeItem === "approvals" ? (
            <AdminApprovalsPanel />
          ) : activeItem === "organizers" ? (
            <AdminOrganizersPanel />
          ) : activeItem === "payouts" ? (
            <AdminPayoutsPanel />
          ) : activeItem === "audit" ? (
            <AdminAuditPanel />
          ) : activeItem === "orders" ? (
            <AdminOrdersTable />
          ) : activeItem === "venues" ? (
            <AdminVenuesPanel />
          ) : activeItem === "food" ? (
            <AdminFoodPanel />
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
