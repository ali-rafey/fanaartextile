"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { parseItemRef } from "@/lib/analytics/shared";

/**
 * The pixel's base code reports the landing page. This reports everything
 * after it: a PageView for each client-side navigation (the base code sets
 * fbq.disablePushState so Meta doesn't double-count them) and a ViewContent
 * on fabric and thread pages, which is what lets Meta build audiences of
 * people who looked at a specific cloth.
 */
export default function MetaPixelEvents() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const previous = lastPath.current;
    lastPath.current = pathname;
    if (pathname.startsWith("/admin")) return;

    // The pixel stub appears once next/script has run the base code; give it
    // up to five seconds. Off the live host it never appears and this stops.
    let tries = 0;
    let timer = 0;
    const fire = () => {
      const fbq = window.fbq;
      if (!fbq) {
        if (++tries < 40) timer = window.setTimeout(fire, 125);
        return;
      }
      if (previous !== null && previous !== pathname) fbq("track", "PageView");

      const marker = document.querySelector<HTMLElement>("[data-track-view]");
      const item = parseItemRef(marker?.dataset.trackView);
      if (item && item.kind !== "blog") {
        fbq("track", "ViewContent", {
          content_type: "product",
          content_ids: [item.slug],
          content_name: marker?.dataset.trackTitle || item.slug,
          content_category: item.kind === "fabric" ? "Fabric" : "Stitching thread",
        });
      }
    };
    fire();
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
