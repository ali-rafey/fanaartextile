/**
 * /manifest-admin.webmanifest — makes the admin portal its own home-screen
 * app ("Fanaar Admin"): Safari → Share → Add to Home Screen on any admin page
 * installs an icon that opens the portal full-screen, without the browser.
 *
 * Served outside /admin on purpose: everything under /admin redirects to the
 * login page without a session, and the phone fetches this file (and the
 * icons in /icons) without one.
 */
export const dynamic = "force-static";

export function GET() {
  const manifest = {
    id: "/admin",
    name: "Fanaar Admin",
    short_name: "Fanaar Admin",
    description: "Run the Fanaar Textile storefront: analytics, fabrics, journal and messages.",
    start_url: "/admin",
    scope: "/admin",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/admin-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/admin-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/admin-icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "content-type": "application/manifest+json; charset=utf-8" },
  });
}
