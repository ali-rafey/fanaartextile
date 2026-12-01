import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

/**
 * /manifest.webmanifest — the storefront's web app manifest.
 *
 * A route handler rather than app/manifest.ts on purpose: a file-based
 * manifest always wins over metadata, which would leave the admin portal
 * unable to point at its own (/manifest-admin.webmanifest). The root layout
 * links this one; the admin layout replaces the link.
 */
export const dynamic = "force-static";

export function GET() {
  const manifest = {
    id: "/",
    name: SITE_NAME,
    short_name: "Fanaar",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f4",
    theme_color: "#1b1815",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "content-type": "application/manifest+json; charset=utf-8" },
  });
}
