import type { MetadataRoute } from "next";
import { listPublishedPosts } from "@/lib/db/blogs";
import { listPublishedFabrics } from "@/lib/db/fabrics";
import { listPublishedThreads } from "@/lib/db/threads";
import { absoluteUrl, toIsoDate } from "@/lib/seo";

// Content comes from the database, so regenerate hourly rather than at build
// (and immediately after any admin save — see lib/revalidate-site.ts).
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/** Most recent of a set of ISO timestamps, if any are known. */
const newest = (dates: (string | Date | undefined)[]) =>
  dates
    .map((date) => (date instanceof Date ? date.toISOString() : date))
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);

const withDate = (entry: Entry, date: string | undefined): Entry =>
  date ? { ...entry, lastModified: date } : entry;

/**
 * Served at /sitemap.xml — every indexable URL: fabrics, threads and journal
 * articles (articles and threads were missing before), each with its real
 * last-edited date and its photograph for image search. Pages whose last
 * change isn't known carry no date rather than a made-up "now": a lastmod
 * that is always today teaches Google to ignore the field.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [fabrics, threads, posts] = await Promise.all([
    listPublishedFabrics().catch(() => []),
    listPublishedThreads().catch(() => []),
    listPublishedPosts().catch(() => []),
  ]);

  const fabricEntries = fabrics.map((fabric) =>
    withDate(
      {
        url: absoluteUrl(`/fabrics/${fabric.slug}`),
        changeFrequency: "monthly",
        priority: 0.8,
        images: [absoluteUrl(fabric.image)],
      },
      fabric.updatedAt
    )
  );

  const threadEntries = threads.map((thread) =>
    withDate(
      {
        url: absoluteUrl(`/threads/${thread.id}`),
        changeFrequency: "monthly",
        priority: 0.6,
        ...(thread.image ? { images: [absoluteUrl(thread.image)] } : {}),
      },
      thread.updatedAt
    )
  );

  const postEntries = posts
    .filter((post) => post.href.startsWith("/blogs/"))
    .map((post) =>
      withDate(
        {
          url: absoluteUrl(post.href),
          changeFrequency: "yearly",
          priority: 0.6,
          ...(post.image ? { images: [absoluteUrl(post.image)] } : {}),
        },
        post.updatedAt ?? toIsoDate(post.date)
      )
    );

  const latest = (entries: Entry[]) => newest(entries.map((entry) => entry.lastModified as string));

  const staticRoutes: Entry[] = [
    withDate(
      { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
      newest([latest(fabricEntries), latest(threadEntries), latest(postEntries)])
    ),
    withDate(
      { url: absoluteUrl("/fabrics"), changeFrequency: "weekly", priority: 0.9 },
      latest(fabricEntries)
    ),
    withDate(
      { url: absoluteUrl("/threads"), changeFrequency: "monthly", priority: 0.7 },
      latest(threadEntries)
    ),
    withDate(
      { url: absoluteUrl("/blogs"), changeFrequency: "weekly", priority: 0.7 },
      latest(postEntries)
    ),
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.5 },
    { url: absoluteUrl("/feedback"), changeFrequency: "yearly", priority: 0.4 },
  ];

  return [...staticRoutes, ...fabricEntries, ...threadEntries, ...postEntries];
}
