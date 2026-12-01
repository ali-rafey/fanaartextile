import "server-only";
import type { TrackedKind } from "@/lib/analytics/shared";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Reads for the admin analytics screen. All the aggregation happens in
 * Postgres (analytics_report in supabase/schema.sql) so a 90-day view is one
 * round trip, not thousands of rows shipped to the server.
 */

export const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];

export interface ItemStats {
  kind: TrackedKind;
  slug: string;
  views: number;
  visitors: number;
  reads: number;
  avg_ms: number;
  impressions: number;
  clicks: number;
}

export interface DayStats {
  day: string;
  views: number;
  visitors: number;
}

export interface Report {
  totals: { views: number; visitors: number; entries: number; reads: number; avg_ms: number };
  cards: { impressions: number; clicks: number };
  items: ItemStats[];
  daily: DayStats[];
  channels: { channel: string; visits: number }[];
  referrers: { host: string; channel: string; visits: number }[];
  countries: { country: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  filtered: number;
}

const DAY_MS = 86_400_000;

export function parseRange(value: string | undefined): RangeDays {
  const days = Number(value);
  return (RANGES as readonly number[]).includes(days) ? (days as RangeDays) : 30;
}

/** Whole UTC days ending with today, plus the equal-length period before. */
export function rangeWindow(days: number, now = new Date()) {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const start = end - days * DAY_MS;
  return { start: new Date(start), end: new Date(end), previousStart: new Date(start - days * DAY_MS) };
}

const num = (value: unknown) => Number(value) || 0;

function normalise(raw: unknown): Report {
  const data = (raw ?? {}) as Partial<Record<keyof Report, unknown>>;
  const list = <T>(value: unknown, map: (row: Record<string, unknown>) => T): T[] =>
    Array.isArray(value) ? value.map((row) => map(row as Record<string, unknown>)) : [];
  const totals = (data.totals ?? {}) as Record<string, unknown>;
  const cards = (data.cards ?? {}) as Record<string, unknown>;

  return {
    totals: {
      views: num(totals.views),
      visitors: num(totals.visitors),
      entries: num(totals.entries),
      reads: num(totals.reads),
      avg_ms: num(totals.avg_ms),
    },
    cards: { impressions: num(cards.impressions), clicks: num(cards.clicks) },
    items: list(data.items, (row) => ({
      kind: String(row.kind) as TrackedKind,
      slug: String(row.slug),
      views: num(row.views),
      visitors: num(row.visitors),
      reads: num(row.reads),
      avg_ms: num(row.avg_ms),
      impressions: num(row.impressions),
      clicks: num(row.clicks),
    })),
    daily: list(data.daily, (row) => ({
      day: String(row.day),
      views: num(row.views),
      visitors: num(row.visitors),
    })),
    channels: list(data.channels, (row) => ({ channel: String(row.channel), visits: num(row.visits) })),
    referrers: list(data.referrers, (row) => ({
      host: String(row.host),
      channel: String(row.channel),
      visits: num(row.visits),
    })),
    countries: list(data.countries, (row) => ({
      country: String(row.country),
      visitors: num(row.visitors),
    })),
    devices: list(data.devices, (row) => ({ device: String(row.device), visitors: num(row.visitors) })),
    filtered: num(data.filtered),
  };
}

async function report(from: Date, to: Date, filter?: { kind: TrackedKind; slug: string }) {
  const { data, error } = await getSupabaseAdminClient().rpc("analytics_report", {
    p_from: from.toISOString(),
    p_to: to.toISOString(),
    p_kind: filter?.kind ?? null,
    p_slug: filter?.slug ?? null,
  });
  if (error) throw new Error(error.message);
  return normalise(data);
}

/** The period's report and the one before it, for the change figures. */
export async function getAnalytics(days: RangeDays, filter?: { kind: TrackedKind; slug: string }) {
  const window = rangeWindow(days);
  const [current, previous] = await Promise.all([
    report(window.start, window.end, filter),
    report(window.previousStart, window.start, filter).catch(() => null),
  ]);
  return { current, previous, ...window };
}

/** One entry per day of the window, zeros where nothing was recorded. */
export function fillDays(daily: DayStats[], start: Date, end: Date): DayStats[] {
  const byDay = new Map(daily.map((d) => [d.day.slice(0, 10), d]));
  const days: DayStats[] = [];
  for (let t = start.getTime(); t < end.getTime(); t += DAY_MS) {
    const key = new Date(t).toISOString().slice(0, 10);
    days.push(byDay.get(key) ?? { day: key, views: 0, visitors: 0 });
  }
  return days;
}

/** Postgres raises "function … does not exist" until the v4 SQL has been run. */
export const isMissingSchema = (message: string) =>
  /does not exist|could not find the function|schema cache/i.test(message);
