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
    version: "2.0.0",
    releaseDate: "December 2026",
    status: "latest",
    features: [
      { title: "Organizer Marketplace", status: "live" },
      { title: "Host an Event (Become an Organizer)", status: "live" },
      { title: "Organizer Workspace & Overview", status: "live" },
      { title: "Step-by-step Listing Builder", status: "live" },
      { title: "One-click Listing Templates", status: "live" },
      { title: "Organizer Orders & Bookings", status: "live" },
      { title: "QR Check-in & Entry Report", status: "live" },
      { title: "Mobile Door Scanner (no account needed)", status: "live" },
      { title: "Staff & Team Roles", status: "live" },
      { title: "Organizer Coupons", status: "live" },
      { title: "Auto Payouts & Invoices", status: "live" },
      { title: "Event Cancellation & Wallet Refunds", status: "live" },
      { title: "Admin Approvals & Organizer Management", status: "live" },
      { title: "Show / Hide Sections with Notify Me", status: "live" },
      { title: "New Hero Styles for Movies, Events & Gaming", status: "live" },
      { title: "Install as an App (PWA)", status: "live" },
      { title: "Mobile-friendly Admin & Organizer Dashboards", status: "live" },
      { title: "Redesigned Profile Pages (Overview, Wallet, Bookings, Refunds & more)", status: "live" },
      { title: "Organizer Sign-in Tab", status: "live" },
      { title: "Focused on Movies, Events, Sports & Gaming", status: "live" },
      { title: "Ask Epic AI Bar (desktop & mobile)", status: "live" },
      { title: "Book by Voice: Movies, Events, Sports & Gaming", status: "live" },
      { title: "Cancel Bookings from the AI Chat, with Confirmation", status: "live" },
      { title: "Scanned Tickets Protected from Cancellation", status: "live" },
      { title: "Poppy, the Popcorn Pet on the Logo", status: "live" },
      { title: "Premium Toast Notifications", status: "live" },
    ],
  },
  {
    version: "1.4.0",
    releaseDate: "December 2026",
    status: "previous",
    features: [
      { title: "New Home Page", status: "released" },
      { title: "New Booking Flow", status: "released" },
      { title: "Profile Redesign", status: "released" },
      { title: "Forgot Password", status: "released" },
      { title: "Refer & Earn", status: "released" },
      { title: "Book With Friends", status: "released" },
      { title: "Global Search", status: "released" },
      { title: "City & Date Filters", status: "released" },
      { title: "Movie Trailers", status: "released" },
      { title: "QR Code Tickets", status: "released" },
      { title: "PDF Ticket Download", status: "released" },
      { title: "Booking Emails", status: "released" },
      { title: "Show Reminders", status: "released" },
      { title: "Release Alerts", status: "released" },
      { title: "Wallet Refunds", status: "released" },
      { title: "Refund Approval Tracking", status: "released" },
      { title: "Event Booking", status: "released" },
      { title: "Event Tickets & Tiers", status: "released" },
      { title: "Faster Ask Epic AI", status: "released" },
      { title: "AI Wallet & Payment Answers", status: "released" },
      { title: "Instant Movie Ask AI", status: "released" },
      { title: "Realistic Stadium Seat Map", status: "released" },
      { title: "Admin Event Manager", status: "released" },
      { title: "Admin Seat Layout Editor", status: "released" },
      { title: "Admin Dashboard Charts", status: "released" },
      { title: "Security Fixes", status: "released" },
    ],
  },
  {
    version: "1.3.0",
    releaseDate: "September 2026",
    status: "previous",
    features: [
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
