import { after, NextResponse, type NextRequest } from "next/server";
import {
  isItemKind,
  isTrackedPage,
  isValidSlug,
  parseItemRef,
} from "@/lib/analytics/shared";
import {
  classifyEntry,
  deviceFromAgent,
  hasAdminSession,
  isBotAgent,
  visitorKey,
} from "@/lib/analytics/server";
import { SITE_HOST } from "@/lib/seo";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Collector for first-party analytics (see components/analytics/tracker.tsx).
 *
 * Every request is re-checked here rather than trusted: it must come from one
 * of our own pages on the live host, crawlers are rejected by user agent and
 * tallied as filtered, signed-in admins are skipped, and only known page
 * paths and well-formed item slugs are stored. The visitor key is a daily-
 * rotating hash — no IP address or cookie identifier is kept.
 */

export const runtime = "nodejs";

const MAX_BODY_BYTES = 4096;
const SITE_DOMAIN = SITE_HOST.replace(/^www\./, "");
const DEV = process.env.NODE_ENV !== "production";

const log = (...args: unknown[]) => {
  if (DEV) console.info("[analytics]", ...args);
};

const noContent = () =>
  new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });

const viewResult = (id: number | null) =>
  NextResponse.json({ id }, { headers: { "cache-control": "no-store" } });

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const clampInt = (value: unknown, min: number, max: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

/** Fetch metadata first; fall back to comparing Origin with Host. */
function fromOwnPage(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function rpc(name: string, args: Record<string, unknown>) {
  const { data, error } = await getSupabaseAdminClient().rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

function recordFiltered(reason: string) {
  after(async () => {
    try {
      await rpc("analytics_record_filtered", { p_reason: reason });
    } catch (error) {
      log("filtered hit not stored:", (error as Error).message);
    }
  });
}

export async function POST(request: NextRequest) {
  // Previews and local development never write to the live numbers.
  if (request.headers.get("host") !== SITE_HOST) return noContent();
  if (!fromOwnPage(request)) return new NextResponse(null, { status: 403 });

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return noContent();
    body = JSON.parse(raw);
  } catch {
    return noContent();
  }
  if (!body || typeof body !== "object") return noContent();

  const type = body.t;
  const userAgent = request.headers.get("user-agent") ?? "";

  if (isBotAgent(userAgent)) {
    // One tally per page, not per beacon.
    if (type === "view") recordFiltered("bot");
    log("filtered crawler:", userAgent.slice(0, 90));
    return type === "view" ? viewResult(null) : noContent();
  }

  if (hasAdminSession(request.cookies.getAll().map((cookie) => cookie.name))) {
    log("skipped signed-in admin");
    return type === "view" ? viewResult(null) : noContent();
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "0.0.0.0";
  const visitor = visitorKey(ip, userAgent);

  // ── A page view ───────────────────────────────────────────────────────────
  if (type === "view") {
    const kind = body.kind;
    const slug = body.slug;
    const valid =
      kind === "page" ? isTrackedPage(slug) : isItemKind(kind) && isValidSlug(slug);
    if (!valid) return viewResult(null);

    const refHost = text(body.ref, 253).toLowerCase();
    const internal =
      Boolean(body.nav) || refHost === SITE_DOMAIN || refHost.endsWith(`.${SITE_DOMAIN}`);
    const entry = internal
      ? { channel: "Internal", referrer: null }
      : classifyEntry({
          ref: refHost,
          utmSource: text(body.us, 60),
          utmMedium: text(body.um, 40),
          paidClick: body.paid === 1,
          metaClick: body.fb === 1,
        });
    const country = request.headers.get("x-vercel-ip-country");

    try {
      const id = await rpc("analytics_record_view", {
        p_kind: kind,
        p_slug: slug,
        p_visitor: visitor,
        p_channel: entry.channel,
        p_referrer: entry.referrer,
        p_country: country && /^[A-Z]{2}$/.test(country) ? country : null,
        p_device: deviceFromAgent(userAgent),
      });
      log("view", `${kind}:${slug}`, entry.channel, entry.referrer ?? "", "→ id", id);
      return viewResult(Number(id) || null);
    } catch (error) {
      log("view not stored:", (error as Error).message);
      return viewResult(null);
    }
  }

  // ── Time on page and scroll depth, sent when the reader leaves ────────────
  if (type === "engage") {
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id <= 0) return noContent();
    const ms = clampInt(body.ms, 0, 1_800_000);
    const depth = clampInt(body.d, 0, 100);
    after(async () => {
      try {
        await rpc("analytics_record_engagement", {
          p_id: id,
          p_visitor: visitor,
          p_ms: ms,
          p_depth: depth,
        });
        log("engagement", id, `${ms}ms`, `${depth}%`);
      } catch (error) {
        log("engagement not stored:", (error as Error).message);
      }
    });
    return noContent();
  }

  // ── Listing-card impressions and clicks ───────────────────────────────────
  if (type === "imp" || type === "click") {
    const items = (Array.isArray(body.items) ? body.items : [])
      .slice(0, 40)
      .map((ref) => (typeof ref === "string" ? parseItemRef(ref) : null))
      .filter((item): item is NonNullable<typeof item> => item !== null);
    if (items.length === 0) return noContent();
    const field = type === "imp" ? "impressions" : "clicks";
    after(async () => {
      try {
        await rpc("analytics_record_cards", { p_items: items, p_field: field });
        log(field, items.map((item) => `${item.kind}:${item.slug}`).join(", "));
      } catch (error) {
        log(`${field} not stored:`, (error as Error).message);
      }
    });
    return noContent();
  }

  // ── Automation the browser caught itself (webdriver, headless) ────────────
  if (type === "filtered" && (body.r === "automation" || body.r === "headless")) {
    recordFiltered(body.r);
    log("filtered automation:", body.r);
  }
  return noContent();
}
