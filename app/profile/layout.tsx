"use client";

import ProfileNavbar from "./components/ProfileNavbar";
import Sidebar from "./components/Sidebar";
import MobileProfileHeader from "./components/MobileProfileHeader";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Render the profile only in the browser, so a dark-mode user never gets a
  // light first paint from the server.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isChatRoute = pathname.startsWith("/profile/chat");
  const isBookingRoute = pathname.startsWith("/profile/bookings");

  const mainClass = isChatRoute
    ? "flex-1 p-0 lg:p-0"
    : isBookingRoute
      ? "flex flex-1 min-h-0 flex-col overflow-hidden p-0 py-14 lg:p-8 lg:py-0"
      : "flex-1 p-0 pb-24 pt-14 lg:p-8 lg:pt-0";

  if (!mounted) {
    return <div className="min-h-screen bg-[var(--background)]" />;
  }

  return (
    <div
      className={`transition-colors bg-[var(--profile-mobile-bg)] lg:bg-[var(--profile-desktop-bg)] ${
        isBookingRoute ? "h-screen overflow-hidden" : "min-h-screen"
      }`}
    >
      {/* Sidebar */}
      <Sidebar />

      {/* Right Content Area */}
      <div
        className={`flex flex-col lg:ml-[250px] ${
          isBookingRoute ? "h-screen overflow-hidden" : "min-h-screen"
        }`}
      >
        {/* Navbar */}
        <div className="hidden shrink-0 lg:block">
          <ProfileNavbar />
        </div>
        <div className="shrink-0 lg:hidden">
          <MobileProfileHeader />
        </div>

        {/* Page Content */}
        <main className={mainClass}>
          {children}
        </main>
      </div>
    </div>
  );
}
