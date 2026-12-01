import AnalyticsOverview from "@/components/admin/analytics/overview";
import { RangeTabs } from "@/components/admin/analytics/parts";
import { PageHeading } from "@/components/admin/list";
import { getAnalytics, isMissingSchema, parseRange } from "@/lib/db/analytics";
import { listAllPosts } from "@/lib/db/blogs";
import { listAllFabrics } from "@/lib/db/fabrics";
import { listAllThreads } from "@/lib/db/threads";
import { SITE_HOST } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * First-party analytics: views, visitors, card impressions and clicks per
 * article, fabric and thread, where visits come from (AI assistants
 * included), countries and devices — people only. See
 * components/analytics/tracker.tsx for how a view is counted.
 */
export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const days = parseRange((await searchParams).range);

  const [result, fabrics, posts, threads] = await Promise.all([
    getAnalytics(days)
      .then((value) => ({ value, error: null }))
      .catch((error: Error) => ({ value: null, error: error.message })),
    listAllFabrics().catch(() => []),
    listAllPosts().catch(() => []),
    listAllThreads().catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <PageHeading
        title="Analytics"
        subtitle="People only — crawlers, bots, automated browsers and your own visits are filtered out."
        action={<RangeTabs days={days} basePath="/admin/analytics" />}
      />

      {result.value ? (
        <AnalyticsOverview
          days={days}
          {...result.value}
          posts={posts}
          fabrics={fabrics}
          threads={threads}
          liveHost={SITE_HOST}
        />
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          {isMissingSchema(result.error ?? "") ? (
            <>
              <p className="font-semibold">Analytics storage isn’t set up yet.</p>
              <p className="mt-1">
                Run the v4 section of{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5">supabase/schema.sql</code> in
                the Supabase SQL editor. Tracking on the site is already in place; nothing is
                stored until the tables exist.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Could not load analytics.</p>
              <p className="mt-1">{result.error}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
