import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import Analytics from "@/components/analytics";
import {
  DEFAULT_TITLE,
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import "./globals.css";

// Display serif for headlines (exposed as the `font-display` utility).
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  // Resolves every relative canonical / OG image to an absolute URL — without
  // this, social previews and canonicals silently break in production.
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "lounge fabric",
    "loungewear fabric",
    "premium fabric supplier",
    "textile house",
    "fabric sourcing",
    "stitching thread",
    "GSM fabric testing",
    "Fanaar Textile",
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  // No canonical here: a layout-level canonical is inherited by any page that
  // forgets its own and quietly tells Google that page is the homepage. Every
  // page sets its own through pageMetadata() in lib/seo.ts.
  //
  // These Open Graph / Twitter values are only the fallback for pages without
  // their own (the 404); pageMetadata() replaces them in full per page.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    images: [OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    // Google Search Console ownership — set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  category: "Textiles",
  formatDetection: { telephone: false },
  // Declared here rather than as app/icon.png / app/manifest.ts: file-based
  // metadata can't be overridden per section, and the admin portal needs its
  // own manifest and icon to install as a separate home-screen app.
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.png", sizes: "512x512", type: "image/png" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#faf8f4",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior: globals.css scrolls smoothly for the navbar's
    // in-page anchors, and since Next.js 16 that also made every page change
    // glide down the old page instead of jumping to the top. This attribute
    // has Next switch smooth scrolling off for navigations only.
    <html lang="en" className={fraunces.variable} data-scroll-behavior="smooth">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
