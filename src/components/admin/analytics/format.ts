/** Formatting shared by the analytics screens (server and client). */

const integer = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export const formatCount = (n: number) => (n >= 10_000 ? compact.format(n) : integer.format(n));

/** 42s · 1m 05s · 12m */
export function formatDuration(ms: number): string {
  if (!ms) return "—";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes >= 10 || rest === 0 ? `${minutes}m` : `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

export function formatPercent(part: number, whole: number): string {
  if (!whole) return "—";
  const value = (part / whole) * 100;
  return `${value >= 10 || value === 0 ? Math.round(value) : value.toFixed(1)}%`;
}

/** Change against the previous period, or null when there's nothing to compare. */
export function change(current: number, previous: number | undefined): { label: string; up: boolean } | null {
  if (previous === undefined) return null;
  if (previous === 0) return current > 0 ? { label: "New", up: true } : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { label: "No change", up: true };
  return { label: `${Math.abs(pct)}%`, up: pct > 0 };
}

const regions = new Intl.DisplayNames(["en"], { type: "region" });

export function countryName(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

export function countryFlag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

const dayLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longDayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const formatDay = (iso: string) => dayLabel.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
export const formatLongDay = (iso: string) =>
  longDayLabel.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
