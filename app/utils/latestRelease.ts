type FeatureStatus = "live" | "released" | "upcoming" | "planned" | "";

type Feature = {
  title: string;
  status: FeatureStatus;
};

export type SectionVariant = "live" | "upcoming" | "planned" | "default";

export type Release = {
  version: string;
  releaseDate: string;
  status: "latest" | "previous" | "upcoming" | "planned";
  features: Feature[];
};

export const releases: Release[] = [
  {
    version: "1.4.0",
    releaseDate: "December 2026",
    status: "latest",
    features: [
      { title: "New Home Page", status: "live" },
      { title: "New Booking Flow", status: "live" },
      { title: "Profile Redesign", status: "live" },
      { title: "Forgot Password", status: "live" },
      { title: "Refer & Earn", status: "live" },
      { title: "Book With Friends", status: "live" },
      { title: "Global Search", status: "live" },
      { title: "City & Date Filters", status: "live" },
      { title: "Movie Trailers", status: "live" },
      { title: "QR Code Tickets", status: "live" },
      { title: "PDF Ticket Download", status: "live" },
      { title: "Booking Emails", status: "live" },
      { title: "Show Reminders", status: "live" },
      { title: "Release Alerts", status: "live" },
      { title: "Wallet Refunds", status: "live" },
      { title: "Refund Approval Tracking", status: "live" },
      { title: "Event Booking", status: "live" },
      { title: "Event Tickets & Tiers", status: "live" },
      { title: "Faster Ask Epic AI", status: "live" },
      { title: "AI Wallet & Payment Answers", status: "live" },
      { title: "Instant Movie Ask AI", status: "live" },
      { title: "Realistic Stadium Seat Map", status: "live" },
      { title: "Admin Event Manager", status: "live" },
      { title: "Admin Seat Layout Editor", status: "live" },
      { title: "Admin Dashboard Charts", status: "live" },
      { title: "Security Fixes", status: "live" },
    ],
  },
  {
    version: "1.3.0",
    releaseDate: "September 2026",
    status: "previous",
    features: [
      { title: "Train Booking", status: "released" },
      { title: "AI Assistant", status: "released" },
      { title: "Admin Dashboard", status: "released" },

      // Customer-facing
      { title: "Unified Category Design", status: "released" },
      { title: "Stadium Seat Map", status: "released" },
      { title: "Sports Fixture Filters", status: "released" },
      { title: "Gaming Event Filters", status: "released" },
      { title: "Platform Announcements", status: "released" },

      // Admin console
      { title: "Revenue Analytics", status: "released" },
      { title: "PDF & Excel Reports", status: "released" },
      { title: "Refund History", status: "released" },
      { title: "Customer Segments", status: "released" },
      { title: "Admin Support Chat", status: "released" },
      { title: "Auto-expiring Checkouts", status: "released" },
      { title: "Portal Settings", status: "released" },
      { title: "Membership Perk Controls", status: "released" },
      { title: "2FA for Admins", status: "released" },

      { title: "Added more bugs", status: "released" },
    ],
  },
  {
    version: "1.2.0",
    releaseDate: "May 2026",
    status: "previous",
    features: [
      { title: "Favorites", status: "released" },
      { title: "Coupon", status: "released" },
      { title: "Offers and Deals", status: "released" },
      { title: "Cancelled Bookings", status: "released" },
      { title: "User Feedback", status: "released" },
      { title: "Refunded Bookings", status: "released" },
      { title: "Subscription", status: "released" },
      { title: "Notifications", status: "released" },
      { title: "Testimonials", status: "released" },
      { title: "User Reviews and Ratings", status: "released" },
      { title: "Seat Preference", status: "released" },
      { title: "Payment Preferences", status: "released" },
      { title: "Faster Booking Flow", status: "released" },
      { title: "Invite and Share", status: "released" },
      { title: "UI Improvements", status: "released" },
      { title: "Bug Fixes", status: "released" },
    ],
  },

  {
    version: "1.1.0",
    releaseDate: "April 2026",
    status: "previous",
    features: [
      { title: "AI Chatbot", status: "released" },
      { title: "Chat with Assistant", status: "released" },
      { title: "Payments", status: "released" },
      { title: "Security", status: "released" },
      { title: "Seat Booking", status: "released" },
      { title: "Wallet System", status: "released" },
    ],
  },
  {
    version: "1.0.0",
    releaseDate: "February 2026",
    status: "previous",
    features: [
      { title: "Concerts Booking", status: "released" },
      { title: "Gaming Booking", status: "released" },
      { title: "Sports Booking", status: "released" },
      { title: "Event Booking", status: "released" },
    ],
  },
  {
    version: "1.5.0",
    releaseDate: "TBD",
    status: "planned",
    features: [
      { title: "Auto Top-up", status: "planned" },
      { title: "User Activity Log", status: "planned" },
    ],
  },
];
