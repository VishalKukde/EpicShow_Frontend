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

  const mainClass = isChatRoute
    ? "flex-1 p-0 lg:p-0"
    : "profile-content flex-1 p-0 pb-24 pt-14 lg:p-5 lg:pt-4";

  if (!mounted) {
    return <div className="min-h-screen bg-[var(--background)]" />;
  }

  return (
    <div
      className="min-h-screen transition-colors bg-[var(--profile-mobile-bg)] lg:bg-[var(--profile-desktop-bg)]"
    >
      {/* Sidebar */}
      <Sidebar />

      {/* Right Content Area */}
      <div
        className="flex min-h-screen flex-col lg:ml-[250px]"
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
