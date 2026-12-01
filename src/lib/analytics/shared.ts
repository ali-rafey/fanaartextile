/**
 * Vocabulary shared by the browser tracker (components/analytics/tracker.tsx)
 * and the collector (app/api/seen/route.ts).
 *
 * A tracked thing is written `kind:slug` — "fabric:cotton", "blog:gsm". Detail
 * pages mark themselves with `data-track-view`, listing cards with
 * `data-track-card`; static pages count as kind "page" under their path.
 */

export const ITEM_KINDS = ["fabric", "blog", "thread"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export type TrackedKind = ItemKind | "page";

/** Static public pages counted as page views. Anything else is ignored. */
export const TRACKED_PAGES = [
  "/",
  "/fabrics",
  "/threads",
  "/blogs",
  "/about",
  "/contact",
  "/feedback",
] as const;

/**
 * Collector endpoint. Deliberately neutral: paths containing "track",
 * "analytics" or "collect" sit on ad-blocker filter lists, and a first-party
 * count is only honest if it isn't silently missing those visitors.
 */
export const COLLECTOR_PATH = "/api/seen";

/** Set in localStorage by the admin portal: this browser is never counted. */
export const NO_TRACK_KEY = "fanaar:no-track";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;

export function isItemKind(value: unknown): value is ItemKind {
  return typeof value === "string" && (ITEM_KINDS as readonly string[]).includes(value);
}

export function isTrackedPage(path: unknown): path is (typeof TRACKED_PAGES)[number] {
  return typeof path === "string" && (TRACKED_PAGES as readonly string[]).includes(path);
}

export function isValidSlug(slug: unknown): slug is string {
  return typeof slug === "string" && SLUG_RE.test(slug);
}

/** "fabric:cotton" → { kind: "fabric", slug: "cotton" }, or null if malformed. */
export function parseItemRef(ref: string | null | undefined): { kind: ItemKind; slug: string } | null {
  if (!ref) return null;
  const at = ref.indexOf(":");
  const kind = ref.slice(0, at);
  const slug = ref.slice(at + 1);
  return at > 0 && isItemKind(kind) && isValidSlug(slug) ? { kind, slug } : null;
}

export const itemRef = (kind: ItemKind, slug: string) => `${kind}:${slug}`;
