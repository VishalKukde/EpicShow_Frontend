import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "api.qrserver.com" },
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "api.dicebear.com" },
    ],
  },
  // Train booking was removed. Old links go to the home page for good, so search engines drop them.
  async redirects() {
    return [
      { source: "/train", destination: "/", permanent: true },
      { source: "/trains", destination: "/", permanent: true },
      { source: "/train/:path*", destination: "/", permanent: true },
      { source: "/trains/:path*", destination: "/", permanent: true },
    ];
  },
  devIndicators: false,
  allowedDevOrigins: [
    "https://epicshow.vercel.app",
    "http://192.168.29.21:3000",
    "http://192.168.29.22:3000",
  ],
}

export default nextConfig;
