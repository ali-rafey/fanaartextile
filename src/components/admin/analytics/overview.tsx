import DailyChart from "./daily-chart";
import { countryFlag, countryName, formatCount, formatDuration, formatPercent } from "./format";
import { BarList, HowCounted, ItemTable, Panel, StatTile, type ItemRow } from "./parts";
import type { ItemKind, TrackedKind } from "@/lib/analytics/shared";
import { fillDays, type ItemStats, type Report } from "@/lib/db/analytics";
import type { BlogRow } from "@/lib/db/blogs";
import type { FabricRow } from "@/lib/db/fabrics";
import type { ThreadRow } from "@/lib/db/threads";

/** The body of /admin/analytics, given the period's report and the catalogue. */

const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/fabrics": "Fabrics",
  "/threads": "Threads",
  "/blogs": "Journal",
  "/about": "About",
  "/contact": "Contact",
  "/feedback": "Feedback",
};

const emptyStats = (kind: TrackedKind, slug: string): ItemStats => ({
  kind,
  slug,
  views: 0,
  visitors: 0,
  reads: 0,
  avg_ms: 0,
  impressions: 0,
  clicks: 0,
});

const byPerformance = (a: ItemRow, b: ItemRow) =>
  b.stats.views - a.stats.views ||
  b.stats.impressions - a.stats.impressions ||
  a.name.localeCompare(b.name);

/**
 * Every catalogue item gets a row, even at zero — a fabric nobody opened is a
 * finding too. Anything counted that is no longer in the catalogue (renamed
 * or deleted) is listed after, so totals always reconcile with the rows.
 */
function rowsFor(
  kind: ItemKind,
  catalogue: { key: string; slug: string; name: string; sub?: string; badge?: string }[],
  report: Report,
  days: number
): ItemRow[] {
  const counted = new Map(
    report.items.filter((item) => item.kind === kind).map((item) => [item.slug, item])
  );
  const rows: ItemRow[] = catalogue.map((entry) => ({
    key: entry.key,
    name: entry.name,
    sub: entry.sub,
    badge: entry.badge,
    href: `/admin/analytics/${kind}/${entry.slug}?range=${days}`,
    stats: counted.get(entry.slug) ?? emptyStats(kind, entry.slug),
  }));
  const known = new Set(catalogue.map((entry) => entry.slug));
  for (const [slug, stats] of counted) {
    if (!known.has(slug)) {
      rows.push({
        key: `gone-${slug}`,
        name: slug,
        sub: "No longer in the catalogue",
        href: `/admin/analytics/${kind}/${slug}?range=${days}`,
        stats,
      });
    }
  }
  return rows.sort(byPerformance);
}

export default function AnalyticsOverview({
  days,
  current,
  previous,
  start,
  end,
  posts,
  fabrics,
  threads,
  liveHost,
}: {
  days: number;
  current: Report;
  previous: Report | null;
  start: Date;
  end: Date;
  posts: BlogRow[];
  fabrics: FabricRow[];
  threads: ThreadRow[];
  liveHost: string;
}) {
  const series = fillDays(current.daily, start, end);
  const nothingYet = current.totals.views === 0 && current.cards.impressions === 0;

  const postRows = rowsFor(
    "blog",
    posts.map((post) => ({
      key: post.id,
      slug: post.slug,
      name: post.title,
      sub: post.published ? post.category || undefined : "Draft",
    })),
    current,
    days
  );
  const fabricRows = rowsFor(
    "fabric",
    fabrics.map((fabric) => ({
      key: fabric.id,
      slug: fabric.slug,
      name: fabric.name,
      sub: fabric.published ? [fabric.family, fabric.category].filter(Boolean).join(" · ") : "Draft",
      badge: fabric.status === "in-making" ? "In making" : undefined,
    })),
    current,
    days
  );
  const threadRows = rowsFor(
    "thread",
    threads.map((thread) => ({
      key: thread.id,
      slug: thread.slug,
      name: thread.name,
      sub: thread.published ? undefined : "Draft",
    })),
    current,
    days
  );
  const pageStats = new Map(
    current.items.filter((item) => item.kind === "page").map((item) => [item.slug, item])
  );
  const pageRows: ItemRow[] = Object.entries(PAGE_LABELS)
    .map(([path, name]) => ({
      key: path,
      name,
      sub: path,
      stats: pageStats.get(path) ?? emptyStats("page", path),
    }))
    .sort(byPerformance);

  const totals = current.totals;
  const before = previous?.totals;

  return (
    <>
      {nothingYet ? (
        <p className="rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
          No visits recorded in this period yet. Counting happens on{" "}
          <span className="font-semibold text-neutral-900">{liveHost}</span> only — local and
          preview sites are never counted.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Views"
          value={formatCount(totals.views)}
          current={totals.views}
          previous={before?.views}
          hint={`vs previous ${days} days`}
        />
        <StatTile
          label="Visitors"
          value={formatCount(totals.visitors)}
          current={totals.visitors}
          previous={before?.visitors}
          hint={`vs previous ${days} days`}
        />
        <StatTile
          label="Card impressions"
          value={formatCount(current.cards.impressions)}
          current={current.cards.impressions}
          previous={previous?.cards.impressions}
          hint={`${formatPercent(current.cards.clicks, current.cards.impressions)} clicked`}
        />
        <StatTile
          label="Avg. time on page"
          value={formatDuration(totals.avg_ms)}
          current={totals.avg_ms}
          previous={before?.avg_ms}
          hint={`${formatCount(totals.reads)} journal reads`}
        />
      </div>

      <Panel
        title="Views per day"
        note={`${formatCount(totals.views)} views from ${formatCount(totals.visitors)} visitors in the last ${days} days.`}
      >
        <div className="mt-4">
          <DailyChart days={series} />
        </div>
      </Panel>

      <Panel title="Journal" note="Each article: how often its card was seen, opened and read.">
        <ItemTable rows={postRows} reads empty="No articles yet." />
      </Panel>

      <Panel title="Fabrics" note="Each fabric: how often its card was seen and its page opened.">
        <ItemTable rows={fabricRows} empty="No fabrics in the catalogue yet." />
      </Panel>

      {threadRows.length ? (
        <Panel title="Threads">
          <ItemTable rows={threadRows} empty="No threads yet." />
        </Panel>
      ) : null}

      <Panel title="Pages">
        <ItemTable rows={pageRows} cards={false} empty="No pages counted yet." />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Where visits come from"
          note="How each visit began. AI assistants covers ChatGPT, Perplexity, Claude, Gemini, Copilot and others."
        >
          <BarList
            rows={current.channels.map((row) => ({
              key: row.channel,
              label: row.channel,
              value: row.visits,
            }))}
            empty="No visits yet."
          />
        </Panel>
        <Panel title="Top sources" note="The sites, apps and campaigns that sent visits.">
          <BarList
            rows={current.referrers.map((row) => ({
              key: `${row.host}-${row.channel}`,
              label: (
                <>
                  {row.host} <span className="text-neutral-400">· {row.channel}</span>
                </>
              ),
              value: row.visits,
            }))}
            empty="No referring sites yet."
          />
        </Panel>
        <Panel title="Countries" note="Visitors by country.">
          <BarList
            rows={current.countries.map((row) => ({
              key: row.country,
              label: (
                <>
                  <span aria-hidden className="mr-1.5">
                    {countryFlag(row.country)}
                  </span>
                  {countryName(row.country)}
                </>
              ),
              value: row.visitors,
            }))}
            empty="No country data yet."
          />
        </Panel>
        <Panel title="Devices" note="Visitors by device.">
          <BarList
            rows={current.devices.map((row) => ({
              key: row.device,
              label: row.device.charAt(0).toUpperCase() + row.device.slice(1),
              value: row.visitors,
            }))}
            empty="No device data yet."
          />
        </Panel>
      </div>

      <HowCounted filtered={current.filtered} />
    </>
  );
}
