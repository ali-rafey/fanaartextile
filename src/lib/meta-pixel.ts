type Fbq = ((...args: unknown[]) => void) & { disablePushState?: boolean };

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

/**
 * Fanaar's Meta (Facebook) pixel. A pixel ID is public by design — it ships
 * in every page's HTML — so it lives in code and a deploy is all it takes.
 * NEXT_PUBLIC_META_PIXEL_ID overrides it (e.g. a test pixel).
 */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "1670014211158971";

/**
 * Send a standard Meta event (Lead, ViewContent…) when the pixel is running.
 * It only runs on the live host and never in the admin portal, so anywhere
 * else this is a no-op.
 */
export function metaTrack(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || !window.fbq) return;
  if (window.location.pathname.startsWith("/admin")) return;
  window.fbq("track", event, params);
}
