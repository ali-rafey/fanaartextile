import { itemRef, type ItemKind } from "@/lib/analytics/shared";

/**
 * Marks a detail page as being about one item. The view tracker counts the
 * view against it and the Meta pixel reads it for ViewContent; a page without
 * a marker counts as a plain page view.
 */
export function TrackView({ kind, slug, title }: { kind: ItemKind; slug: string; title: string }) {
  return <span hidden data-track-view={itemRef(kind, slug)} data-track-title={title} />;
}

/** Tells the tracker this page is not worth counting (the 404 page). */
export function TrackSkip() {
  return <span hidden data-track-skip="" />;
}

/**
 * Spread onto a listing card's link so its impressions (seen for a second)
 * and clicks are counted: <Link {...trackCard("fabric", slug)} …>.
 */
export const trackCard = (kind: ItemKind, slug: string) => ({
  "data-track-card": itemRef(kind, slug),
});
