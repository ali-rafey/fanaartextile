import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Media served from Supabase storage (hero video poster, uploaded imagery).
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
    // Modern formats keep Largest Contentful Paint (a ranking signal) down.
    formats: ["image/avif", "image/webp"],
  },
  // Strip the "X-Powered-By: Next.js" fingerprint.
  poweredByHeader: false,
  // Trailing-slash-free URLs, one canonical form per page.
  trailingSlash: false,

  async headers() {
    return [
      {
        // Baseline hardening for every response. HSTS is already sent by Vercel.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
        ],
      },
      {
        // API responses are never search results.
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Belt and braces with the admin layout's robots meta tag.
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
