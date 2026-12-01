import Link from "next/link";
import { notFound } from "next/navigation";
import DailyChart from "@/components/admin/analytics/daily-chart";
import {
  countryFlag,
  countryName,
  formatCount,
  formatDuration,
  formatPercent,
} from "@/components/admin/analytics/format";
import { BarList, HowCounted, Panel, RangeTabs, StatTile } from "@/components/admin/analytics/parts";
import { isItemKind, isValidSlug, type ItemKind } from "@/lib/analytics/shared";
import { fillDays, getAnalytics, isMissingSchema, parseRange } from "@/lib/db/analytics";
import { listAllPosts } from "@/lib/db/blogs";
import { listAllFabrics } from "@/lib/db/fabrics";
import { listAllThreads } from "@/lib/db/threads";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<ItemKind, string> = { fabric: "Fabric", blog: "Article", thread: "Thread" };
const PUBLIC_BASE: Record<ItemKind, string> = { fabric: "/fabrics", blog: "/blogs", thread: "/threads" };
const ADMIN_BASE: Record<ItemKind, string> = {
  fabric: "/admin/fabrics",
  blog: "/admin/blogs",
  thread: "/admin/threads",
};

/** Name and editor id for the item, from the catalogue it lives in. */
async function lookup(kind: ItemKind, slug: string) {
  if (kind === "fabric") {
    const row = (await listAllFabrics().catch(() => [])).find((f) => f.slug === slug);
    return row ? { name: row.name, id: row.id, making: row.status === "in-making" } : null;
  }
  if (kind === "blog") {
    const row = (await listAllPosts().catch(() => [])).find((p) => p.slug === slug);
    return row ? { name: row.title, id: row.id, making: false } : null;
  }
  const row = (await listAllThreads().catch(() => [])).find((t) => t.slug === slug);
  return row ? { name: row.name, id: row.id, making: false } : null;
}

export default async function ItemAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; slug: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { kind, slug } = await params;
  if (!isItemKind(kind) || !isValidSlug(slug)) notFound();
  const days = parseRange((await searchParams).range);

  const [result, item] = await Promise.all([
    getAnalytics(days, { kind, slug })
      .then((value) => ({ value, error: null }))
      .catch((error: Error) => ({ value: null, error: error.message })),
    lookup(kind, slug),
  ]);

  const name = item?.name ?? slug;
  const publicPath = `${PUBLIC_BASE[kind]}/${slug}`;

  const header = (
    <div>
      <Link
        href={`/admin/analytics?range=${days}`}
        className="text-xs font-semibold text-neutral-500 hover:text-neutral-900"
      >
        ← Analytics
      </Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            {KIND_LABEL[kind]}
            {item?.making ? (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] tracking-normal text-amber-900 normal-case">
                In making
              </span>
            ) : null}
          </p>
          <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-neutral-900">{name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 text-xs">
            <a
              href={publicPath}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-neutral-500 hover:text-neutral-900"
            >
              {publicPath} ↗
            </a>
            {item ? (
              <Link
                href={`${ADMIN_BASE[kind]}/${item.id}`}
                className="font-semibold text-neutral-500 hover:text-neutral-900"
              >
                Edit {KIND_LABEL[kind].toLowerCase()}
              </Link>
            ) : (
              <span className="text-neutral-400">No longer in the catalogue</span>
            )}
          </p>
        </div>
        <RangeTabs days={days} basePath={`/admin/analytics/${kind}/${slug}`} />
      </div>
    </div>
  );

  if (!result.value) {
    return (
      <div className="mx-auto max-w-5xl">
        {header}
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          {isMissingSchema(result.error ?? "")
            ? "Analytics storage isn’t set up yet — run the v4 section of supabase/schema.sql in the Supabase SQL editor."
            : result.error}
        </div>
      </div>
    );
  }

  const { current, previous, start, end } = result.value;
  const totals = current.totals;
  const before = previous?.totals;
  const since = `vs previous ${days} days`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      {header}

      <div className={`grid gap-3 sm:grid-cols-2 ${kind === "blog" ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        <StatTile
          label="Impressions"
          value={formatCount(current.cards.impressions)}
          current={current.cards.impressions}
          previous={previous?.cards.impressions}
          hint={since}
        />
        <StatTile
          label="Card CTR"
          value={formatPercent(current.cards.clicks, current.cards.impressions)}
          hint={`${formatCount(current.cards.clicks)} clicks`}
        />
        <StatTile
          label="Views"
          value={formatCount(totals.views)}
          current={totals.views}
          previous={before?.views}
          hint={`${formatCount(totals.visitors)} visitors`}
        />
        {kind === "blog" ? (
          <StatTile
            label="Reads"
            value={formatCount(totals.reads)}
            current={totals.reads}
            previous={before?.reads}
            hint={`${formatPercent(totals.reads, totals.views)} of views`}
          />
        ) : null}
        <StatTile
          label="Avg. time on page"
          value={formatDuration(totals.avg_ms)}
          current={totals.avg_ms}
          previous={before?.avg_ms}
          hint={since}
        />
      </div>

      <Panel title="Views per day">
        <div className="mt-4">
          <DailyChart days={fillDays(current.daily, start, end)} />
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Where visits come from" note="How visits that started on this page began.">
          <BarList
            rows={current.channels.map((row) => ({ key: row.channel, label: row.channel, value: row.visits }))}
            empty="Every visit here came from elsewhere on the site."
          />
        </Panel>
        <Panel title="Top sources">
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
        <Panel title="Countries">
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
        <Panel title="Devices">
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
    </div>
  );
}
