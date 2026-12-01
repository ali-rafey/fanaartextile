import Link from "next/link";
import type { ItemStats } from "@/lib/db/analytics";
import { RANGES } from "@/lib/db/analytics";
import { change, formatCount, formatDuration, formatPercent } from "./format";

/** Building blocks for the analytics screens, in the admin's plain style. */

export function RangeTabs({ days, basePath }: { days: number; basePath: string }) {
  return (
    <nav aria-label="Date range" className="inline-flex rounded-full bg-neutral-100 p-1">
      {RANGES.map((range) => (
        <Link
          key={range}
          href={`${basePath}?range=${range}`}
          aria-current={range === days ? "page" : undefined}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-200 ${
            range === days ? "bg-neutral-900 text-white" : "text-neutral-600 hover:text-neutral-900"
          }`}
        >
          {range} days
        </Link>
      ))}
    </nav>
  );
}

export function StatTile({
  label,
  value,
  current,
  previous,
  hint,
}: {
  label: string;
  value: string;
  /** Raw numbers for the change against the previous period. */
  current?: number;
  previous?: number;
  hint?: string;
}) {
  const delta = current !== undefined ? change(current, previous) : null;
  return (
    <div className="rounded-xl border border-neutral-200 p-4">
      <p className="text-xs font-semibold text-neutral-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 tabular-nums">{value}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs">
        {delta ? (
          <span
            className={`font-semibold ${
              delta.label === "No change"
                ? "text-neutral-500"
                : delta.up
                  ? "text-emerald-700"
                  : "text-red-700"
            }`}
          >
            <span aria-hidden>{delta.label === "No change" ? "→" : delta.up ? "↑" : "↓"}</span>{" "}
            {delta.label}
          </span>
        ) : null}
        {hint ? <span className="text-neutral-400">{hint}</span> : null}
      </p>
    </div>
  );
}

export function Panel({
  title,
  note,
  children,
  className = "",
}: {
  title: string;
  note?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-neutral-200 p-5 ${className}`}>
      <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
      {note ? <p className="mt-1 text-xs text-neutral-500">{note}</p> : null}
      {children}
    </section>
  );
}

/** Ranked list with a light proportional wash behind each row. */
export function BarList({
  rows,
  empty,
}: {
  rows: { key: string; label: React.ReactNode; value: number }[];
  empty: string;
}) {
  if (rows.length === 0) return <p className="mt-4 text-sm text-neutral-400">{empty}</p>;
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="mt-4 space-y-1">
      {rows.map((row) => (
        <li
          key={row.key}
          className="relative flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-sm"
        >
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-md bg-[#b8562e]/12"
            style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }}
          />
          <span className="relative min-w-0 truncate text-neutral-700">{row.label}</span>
          <span className="relative shrink-0 font-semibold text-neutral-900 tabular-nums">
            {formatCount(row.value)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export const METRIC_HELP = {
  impressions: "Times its card was on screen for at least a second — homepage, index pages, related lists.",
  clicks: "Clicks on those cards.",
  ctr: "Clicks ÷ impressions: how often seeing the card made someone open it.",
  views: "Times the page was opened and looked at for two seconds or more.",
  visitors: "Different people. Someone returning on another day counts again.",
  reads: "Views that scrolled through 75% of the article and stayed ten seconds or more.",
  time: "Average time the page was actually on screen.",
};

export interface ItemRow {
  key: string;
  name: string;
  href?: string;
  sub?: string;
  badge?: string;
  stats: ItemStats;
}

export function ItemTable({
  rows,
  cards = true,
  reads = false,
  empty,
}: {
  rows: ItemRow[];
  /** Show impressions / clicks / CTR (items that have listing cards). */
  cards?: boolean;
  reads?: boolean;
  empty: string;
}) {
  if (rows.length === 0) return <p className="mt-4 text-sm text-neutral-400">{empty}</p>;
  const th = "px-3 py-2 text-right font-semibold whitespace-nowrap";
  return (
    <div className="mt-4 -mx-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm tabular-nums">
        <thead>
          <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
            <th className="px-5 py-2 text-left font-semibold">Name</th>
            {cards ? (
              <>
                <th className={th} title={METRIC_HELP.impressions}>Impressions</th>
                <th className={th} title={METRIC_HELP.clicks}>Clicks</th>
                <th className={th} title={METRIC_HELP.ctr}>CTR</th>
              </>
            ) : null}
            <th className={th} title={METRIC_HELP.views}>Views</th>
            <th className={th} title={METRIC_HELP.visitors}>Visitors</th>
            {reads ? <th className={th} title={METRIC_HELP.reads}>Reads</th> : null}
            <th className={`${th} pr-5`} title={METRIC_HELP.time}>Avg. time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-neutral-100 last:border-b-0 hover:bg-neutral-50">
              <td className="max-w-[18rem] px-5 py-2.5">
                <div className="flex items-center gap-2">
                  {row.href ? (
                    <Link
                      href={row.href}
                      className="truncate font-semibold text-neutral-900 hover:underline"
                    >
                      {row.name}
                    </Link>
                  ) : (
                    <span className="truncate font-semibold text-neutral-900">{row.name}</span>
                  )}
                  {row.badge ? (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      {row.badge}
                    </span>
                  ) : null}
                </div>
                {row.sub ? <p className="truncate text-xs text-neutral-400">{row.sub}</p> : null}
              </td>
              {cards ? (
                <>
                  <td className="px-3 py-2.5 text-right text-neutral-700">
                    {formatCount(row.stats.impressions)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-neutral-700">{formatCount(row.stats.clicks)}</td>
                  <td className="px-3 py-2.5 text-right text-neutral-700">
                    {formatPercent(row.stats.clicks, row.stats.impressions)}
                  </td>
                </>
              ) : null}
              <td className="px-3 py-2.5 text-right font-semibold text-neutral-900">
                {formatCount(row.stats.views)}
              </td>
              <td className="px-3 py-2.5 text-right text-neutral-700">{formatCount(row.stats.visitors)}</td>
              {reads ? (
                <td className="px-3 py-2.5 text-right text-neutral-700">
                  {formatCount(row.stats.reads)}
                  <span className="ml-1 text-xs text-neutral-400">
                    {row.stats.views ? formatPercent(row.stats.reads, row.stats.views) : ""}
                  </span>
                </td>
              ) : null}
              <td className="px-3 py-2.5 pr-5 text-right text-neutral-700">
                {formatDuration(row.stats.avg_ms)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Plain-language definitions, so every number on the screen can be trusted. */
export function HowCounted({ filtered }: { filtered: number }) {
  return (
    <details className="rounded-xl border border-neutral-200 p-5 text-sm text-neutral-600">
      <summary className="cursor-pointer font-semibold text-neutral-900">How these numbers are counted</summary>
      <ul className="mt-3 space-y-2 leading-relaxed">
        <li>
          <strong className="text-neutral-900">People only.</strong> Search-engine and AI crawlers,
          link-preview bots, uptime monitors and automated or headless browsers are rejected —{" "}
          {formatCount(filtered)} automated {filtered === 1 ? "hit was" : "hits were"} turned away in
          this period. Your own visits are never counted once you have opened the admin in that browser,
          or while you are signed in.
        </li>
        <li>
          <strong className="text-neutral-900">Views</strong> — times a page was opened and looked
          at for two seconds or more. A refresh within 30 minutes is not a new view.
        </li>
        <li>
          <strong className="text-neutral-900">Visitors</strong> — different people; someone
          returning on another day counts again. No cookies are set and no IP address is stored.
        </li>
        <li>
          <strong className="text-neutral-900">Impressions and clicks</strong> — times a card was on
          screen for at least a second (homepage, index pages, related lists), and clicks on it. A
          card counts once per visit, not every time it scrolls past.
        </li>
        <li>
          <strong className="text-neutral-900">Reads</strong> — article views that scrolled through
          75% of the piece and stayed ten seconds or more.
        </li>
        <li>
          <strong className="text-neutral-900">Sources</strong> — where a visit began: search engines,
          AI assistants (ChatGPT, Perplexity, Claude, Gemini, Copilot…), social, email, paid ads (an ad
          click id or utm_medium=cpc/paid), other sites, or direct.
        </li>
        <li>Days run midnight to midnight UTC.</li>
      </ul>
    </details>
  );
}
