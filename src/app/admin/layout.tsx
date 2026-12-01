import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Admin",
  // The portal must never appear in search results.
  robots: { index: false, follow: false, nocache: true },

  // Installable on a phone as its own app: Safari → Share → Add to Home
  // Screen on any admin page gives a "Fanaar Admin" icon that opens the
  // portal full-screen. These replace the storefront's manifest and icons.
  manifest: "/manifest-admin.webmanifest",
  icons: {
    icon: [{ url: "/icons/admin-icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/admin-apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Fanaar Admin",
    // White status bar with dark text, matching the portal.
    statusBarStyle: "default",
  },
  // Next renders appleWebApp.capable as the unprefixed tag; iPhones before
  // iOS 16.4 only open full-screen with Apple's original one.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  // Lets the bottom tab bar reach behind the home indicator; the shell pads
  // itself with env(safe-area-inset-*).
  viewportFit: "cover",
};

// Thin wrapper for everything under /admin. The login page renders bare; the
// authenticated dashboard chrome + guard live in (dashboard)/layout.tsx.
export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
