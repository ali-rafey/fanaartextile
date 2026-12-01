import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/site/reveal";
import SiteFooter from "@/components/site/site-footer";
import SiteHeader from "@/components/site/site-header";
import MakingBadge from "@/components/site/making-badge";
import { trackCard } from "@/components/analytics/track";
import { FABRICS_CATEGORIES, FABRICS_INDEX } from "@/content/fabrics";
import { listPublishedFabrics } from "@/lib/db/fabrics";
import JsonLd from "@/components/seo/json-ld";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

/** "A, B and C" */
const listOf = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

// Built from the live catalogue: the old fixed description named six
// constructions the library no longer carries.
export async function generateMetadata(): Promise<Metadata> {
  const fabrics = await listPublishedFabrics();
  const names = listOf(fabrics.map((fabric) => fabric.name.toLowerCase()));
  return pageMetadata({
    title: "Fabrics",
    description: `Explore the Fanaar fabric library${names ? ` — ${names}` : ""}. Full specifications for each: composition, GSM, dye class, finish and width.`,
    path: "/fabrics",
  });
}

export default async function FabricsPage() {
  const fabrics = await listPublishedFabrics();

  const catalogueJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "The Fanaar fabric library",
    itemListElement: fabrics.map((fabric, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${fabric.name} Fabric`,
      url: absoluteUrl(`/fabrics/${fabric.slug}`),
    })),
  };

  return (
    <>
      <JsonLd data={catalogueJsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Fabrics", path: "/fabrics" },
        ])}
      />
      <SiteHeader />
      <main className="bg-ivory">
        {/* ── Opening frame — phones only. On a laptop the library itself is
               the better opening: a full-height masthead pushed the first
               fabric below the fold for no gain. Desktop starts at the
               constructions. ── */}
        <section className="mx-auto flex max-w-7xl flex-col justify-between px-6 pt-12 pb-10 md:hidden">
          {/* Masthead + meta */}
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between md:gap-12">
            <Reveal>
              <p className="font-display text-6xl leading-[0.92] tracking-tight text-ink sm:text-7xl">
                {FABRICS_INDEX.heading}
              </p>
            </Reveal>
            <Reveal delay={100}>
              <div className="font-display text-base leading-relaxed text-ink/60 md:pt-4 md:text-right">
                {FABRICS_INDEX.metaLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <p>
                  <a
                    href={`mailto:${FABRICS_INDEX.email}`}
                    className="transition-colors duration-300 ease-lux hover:text-clay"
                  >
                    {FABRICS_INDEX.email}
                  </a>
                </p>
              </div>
            </Reveal>
          </div>

          {/* One continuous shot behind a row of empty frames. The mask cuts
              the windows, an overlay grid on the same column maths draws their
              borders, and the figure crossing the clip passes out of one frame
              and into the next while the footage underneath never breaks. */}
          <Reveal className="relative mt-16 md:mt-0">
            <video
              src="/videos/fabric-frames.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden
              className="aperture-row block h-[34vh] w-full object-cover"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 grid grid-cols-2 gap-4"
            >
              <span className="border border-ink/20" />
              <span className="border border-ink/20" />
            </div>
          </Reveal>
        </section>

        {/* ── Categories: the full construction list, and the page's own
               opening on anything wider than a phone ── */}
        <section className="mt-24 border-t border-ink/10 py-20 md:mt-0 md:border-t-0 md:pt-16 md:pb-28">
          <div className="mx-auto max-w-7xl px-6 md:px-10">
            <Reveal>
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-clay">
                {FABRICS_CATEGORIES.eyebrow}
              </p>
              <h1 className="mt-4 max-w-2xl font-display text-4xl tracking-tight text-ink md:text-5xl">
                {FABRICS_CATEGORIES.heading}
              </h1>
            </Reveal>

            {/* The cloth is the point, so the frame gets the room: a wider
                track, a taller crop, and the caption cut back to the name and
                what the construction is. The whole card is the link, so it
                never needed a "view fabric" line of its own. */}
            <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {fabrics.map((fabric, i) => (
                <Reveal key={fabric.slug} delay={(i % 3) * 110}>
                  <Link
                    href={`/fabrics/${fabric.slug}`}
                    {...trackCard("fabric", fabric.slug)}
                    className="group block"
                  >
                    <div className="relative aspect-3/4 overflow-hidden rounded-2xl bg-ink/5">
                      <Image
                        src={fabric.image}
                        alt={fabric.alt}
                        fill
                        sizes="(min-width: 1024px) 32vw, (min-width: 640px) 46vw, 100vw"
                        className="object-cover transition-transform duration-[1100ms] ease-lux group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                      {fabric.status === "in-making" ? (
                        <MakingBadge overlay className="absolute top-4 left-4" />
                      ) : null}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between gap-4">
                      <h3 className="font-display text-2xl tracking-tight text-ink transition-colors duration-300 ease-lux group-hover:text-clay">
                        {fabric.name}
                      </h3>
                      <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-ink/60">
                        {fabric.family}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-clay">
                      {fabric.category}
                    </p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
