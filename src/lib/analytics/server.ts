import "server-only";
import { createHash, createHmac } from "node:crypto";

/**
 * Server half of first-party analytics: who counts, where they came from, and
 * an anonymous per-day visitor key. Nothing here stores an IP address.
 */

// ── Bots ────────────────────────────────────────────────────────────────────
// Crawlers that execute JavaScript (Googlebot, Bingbot, Lighthouse, headless
// scrapers) can reach the collector; their user agents give them away. The
// browser half separately drops navigator.webdriver / headless signals.
const BOT_SIGNATURES = [
  "bot\\b", "bot/", "crawl", "spider", "slurp", "scrape", "headless", "phantomjs",
  "puppeteer", "playwright", "selenium", "webdriver", "cypress", "lighthouse",
  "pagespeed", "gtmetrix", "pingdom", "uptime", "statuscake", "site24x7",
  "google-inspectiontool", "googleother", "google-read-aloud", "google-pagerenderer",
  "mediapartners-google", "adsbot", "apis-google", "feedfetcher", "storebot",
  "facebookexternalhit", "facebookcatalog", "meta-externalagent", "meta-externalfetcher",
  "whatsapp", "telegrambot", "discordbot", "slackbot", "skypeuripreview", "embedly",
  "quora link preview", "vkshare", "validator", "linkcheck", "preview",
  "python", "curl/", "wget", "httpie", "go-http-client", "java/", "okhttp", "axios",
  "node-fetch", "undici", "libwww", "httpclient", "aiohttp", "scrapy", "postman",
  "gptbot", "chatgpt-user", "oai-searchbot", "claudebot", "claude-user", "claude-searchbot",
  "anthropic", "perplexity", "cohere", "ccbot", "bytespider", "amazonbot", "applebot",
  "petalbot", "yandex", "baiduspider", "duckduckbot", "duckassist", "semrush", "ahrefs",
  "mj12", "dotbot", "screaming frog", "dataforseo", "archive\\.org", "ia_archiver",
  "bingpreview", "vercel-screenshot", "vercel-favicon", "prerender",
];
const BOT_RE = new RegExp(BOT_SIGNATURES.join("|"), "i");

export function isBotAgent(userAgent: string | null): boolean {
  if (!userAgent || userAgent.length < 25) return true;
  // "Cubot" is a phone brand, not a crawler.
  return BOT_RE.test(userAgent.replace(/cubot/gi, ""));
}

export function deviceFromAgent(userAgent: string): "mobile" | "tablet" | "desktop" {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(userAgent)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)) return "mobile";
  return "desktop";
}

/** Supabase sets sb-<project>-auth-token for signed-in users — on this site, admins only. */
export function hasAdminSession(cookieNames: string[]): boolean {
  return cookieNames.some((name) => /^sb-.+-auth-token/.test(name));
}

// ── Visitors ────────────────────────────────────────────────────────────────
const SECRET = createHash("sha256")
  .update(
    `fanaar-analytics:${process.env.ANALYTICS_SALT ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`
  )
  .digest();

/**
 * Anonymous visitor key: a keyed hash of IP + browser that rotates every UTC
 * day, so a person can't be followed across days and the IP is never kept.
 * The trade-off: someone returning tomorrow counts as a new visitor.
 */
export function visitorKey(ip: string, userAgent: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHmac("sha256", SECRET).update(`${day}|${ip}|${userAgent}`).digest("base64url").slice(0, 22);
}

// ── Channels ────────────────────────────────────────────────────────────────
export type Channel =
  | "AI assistants"
  | "Search"
  | "Social"
  | "Email"
  | "Paid"
  | "Referral"
  | "Direct"
  | "Internal";

const AI_HOST_RE =
  /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|claude\.ai|anthropic\.com|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|copilot\.cloud\.microsoft|you\.com|phind\.com|poe\.com|deepseek\.com|meta\.ai|grok\.com|mistral\.ai|duck\.ai|pi\.ai)$/;
const AI_SOURCE_RE =
  /chatgpt|openai|perplexity|claude|anthropic|gemini|bard|copilot|deepseek|mistral|grok|meta\.ai|phind/;
const EMAIL_HOST_RE =
  /(^|\.)(mail\.google\.com|outlook\.live\.com|outlook\.office\.com|outlook\.office365\.com|mail\.yahoo\.com|mail\.proton\.me|mail\.zoho\.com)$/;
const SEARCH_HOST_RE =
  /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|yandex\.[a-z.]+|baidu\.com|ecosia\.org|search\.brave\.com|naver\.com|seznam\.cz|qwant\.com|startpage\.com|sogou\.com|ask\.com)$/;
const SOCIAL_HOST_RE =
  /(^|\.)(facebook\.com|fb\.com|messenger\.com|instagram\.com|threads\.net|linkedin\.com|lnkd\.in|t\.co|x\.com|twitter\.com|pinterest\.[a-z.]+|pin\.it|reddit\.com|youtube\.com|youtu\.be|tiktok\.com|whatsapp\.com|wa\.me|t\.me|telegram\.org|snapchat\.com|quora\.com|tumblr\.com|vk\.com|weibo\.com|discord\.com)$/;
const SOCIAL_SOURCE_RE =
  /facebook|^fb$|instagram|^ig$|linkedin|twitter|^x$|pinterest|reddit|youtube|tiktok|whatsapp|telegram|threads|snapchat/;
const PAID_MEDIUM_RE = /^(cpc|ppc|paid|paid[_-]?social|paidsocial|display|cpm|cpv|ads?)$/i;

/** Tidy a referring host for display: drop www., mobile and link-shim prefixes. */
function normaliseHost(host: string): string {
  const clean = host.toLowerCase().replace(/^(www|m|l|lm|mobile)\./, "");
  if (/^google\./.test(clean)) return "google.com";
  if (/^yahoo\./.test(clean)) return "yahoo.com";
  return clean;
}

export interface EntrySignals {
  /** Referring hostname, when the visit came from another site. */
  ref?: string;
  /** utm_source / utm_medium on the landing URL. */
  utmSource?: string;
  utmMedium?: string;
  /** Landing URL carried an ad click id (gclid, msclkid…). */
  paidClick?: boolean;
  /** Landing URL carried fbclid (Facebook / Instagram link). */
  metaClick?: boolean;
}

/** Where a visit came from, in the buckets a marketer actually reasons in. */
export function classifyEntry(signals: EntrySignals): { channel: Channel; referrer: string | null } {
  const host = signals.ref ? normaliseHost(signals.ref) : "";
  const source = (signals.utmSource ?? "").toLowerCase().trim().slice(0, 60);
  const medium = (signals.utmMedium ?? "").toLowerCase().trim();
  const referrer = host || source || null;

  if (signals.paidClick || PAID_MEDIUM_RE.test(medium)) return { channel: "Paid", referrer };
  if ((host && AI_HOST_RE.test(host)) || (source && AI_SOURCE_RE.test(source)))
    return { channel: "AI assistants", referrer };
  if (host && EMAIL_HOST_RE.test(host)) return { channel: "Email", referrer };
  if (host && SEARCH_HOST_RE.test(host)) return { channel: "Search", referrer };
  if (
    (host && SOCIAL_HOST_RE.test(host)) ||
    (source && SOCIAL_SOURCE_RE.test(source)) ||
    signals.metaClick
  )
    return { channel: "Social", referrer: referrer ?? (signals.metaClick ? "facebook.com" : null) };
  if (medium === "email" || source === "newsletter") return { channel: "Email", referrer };
  if (referrer) return { channel: "Referral", referrer };
  return { channel: "Direct", referrer: null };
}
