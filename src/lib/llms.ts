import "server-only";
import { ABOUT_FOUNDER, ABOUT_PSYCHOLOGY, ABOUT_VALUES } from "@/content/about";
import { FABRIC_STATUS_LABEL, type Fabric } from "@/content/fabrics";
import { listPublishedPosts } from "@/lib/db/blogs";
import { listPublishedFabrics } from "@/lib/db/fabrics";
import { listPublishedThreads } from "@/lib/db/threads";
import { CONTACT_EMAIL, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, toIsoDate } from "@/lib/seo";

/**
 * llms.txt (https://llmstxt.org) — a plain-markdown briefing for AI assistants.
 *
 * ChatGPT, Claude, Perplexity and friends read pages to answer questions like
 * "who makes premium loungewear fabric?". This hands them the whole catalogue
 * in one clean document — names, specs, availability, links — instead of
 * leaving them to piece it together from layout HTML. Everything here comes
 * from the live catalogue and the site's own copy; nothing is written for
 * the machines that the people reading the site don't also see.
 *
 * /llms.txt is the index; /llms-full.txt carries every spec and article.
 */

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

function fabricFacts(fabric: Fabric): string {
  const specs = [
    fabric.specs.composition && `composition ${fabric.specs.composition}`,
    fabric.specs.construction && `construction ${fabric.specs.construction}`,
    fabric.specs.weight && `weight ${fabric.specs.weight}`,
    fabric.specs.width && `width ${fabric.specs.width}`,
  ].filter(Boolean);
  return specs.join("; ");
}

const status = (fabric: Fabric) => FABRIC_STATUS_LABEL[fabric.status ?? "available"];

export async function buildLlmsTxt({ full }: { full: boolean }): Promise<string> {
  const [fabrics, threads, posts] = await Promise.all([
    listPublishedFabrics(),
    listPublishedThreads(),
    listPublishedPosts(),
  ]);
  const articles = posts.filter((post) => post.href.startsWith("/blogs/"));

  const out: string[] = [];
  const push = (...lines: string[]) => out.push(...lines);

  push(`# ${SITE_NAME}`, "", `> ${SITE_DESCRIPTION}`, "");
  push(
    `${SITE_NAME} ("Fanaar") is a fabric house for lounge and loungewear cloth, founded in 2026 by ${ABOUT_FOUNDER.name}. ` +
      "Before a fabric carries the name it is traced to its origin, weighed, washed, pulled and tested. " +
      `The library holds ${fabrics.length} ${fabrics.length === 1 ? "fabric" : "fabrics"}` +
      (threads.length ? ` and ${threads.length} stitching ${threads.length === 1 ? "thread" : "threads"}` : "") +
      ", each with a full specification page.",
    "",
    `For samples, production runs or collaborations: ${absoluteUrl("/contact")} or ${CONTACT_EMAIL}.`,
    ""
  );

  // ── Fabrics ──────────────────────────────────────────────────────────────
  push("## Fabrics", "");
  if (!full) {
    for (const fabric of fabrics) {
      const facts = fabricFacts(fabric);
      push(
        `- [${fabric.name}](${absoluteUrl(`/fabrics/${fabric.slug}`)}): ${[
          fabric.family,
          fabric.category,
        ]
          .filter(Boolean)
          .join(", ")}. ${oneLine(fabric.tagline)}${facts ? ` Specs: ${facts}.` : ""} Availability: ${status(fabric)}.`
      );
    }
  } else {
    for (const fabric of fabrics) {
      push(`### ${fabric.name}`, "", `URL: ${absoluteUrl(`/fabrics/${fabric.slug}`)}`, "");
      push(`${[fabric.family, fabric.category].filter(Boolean).join(" · ")}. ${oneLine(fabric.tagline)}`, "");
      if (fabric.intro) push(oneLine(fabric.intro), "");
      push(`- Availability: ${status(fabric)}`);
      const rows: [string, string][] = [
        ["Composition", fabric.specs.composition],
        ["Construction", fabric.specs.construction],
        ["Weight", fabric.specs.weight],
        ["Dye class", fabric.specs.dyeClass],
        ["Finish", fabric.specs.finish],
        ["Width", fabric.specs.width],
      ];
      for (const [label, value] of rows) if (value) push(`- ${label}: ${value}`);
      push("");
      if (fabric.bestFor.length) {
        push(`Best used for${fabric.bestForIntro ? ` — ${oneLine(fabric.bestForIntro)}` : ""}:`);
        for (const use of fabric.bestFor) push(`- ${use}`);
        push("");
      }
      for (const paragraph of fabric.root) push(oneLine(paragraph), "");
    }
  }
  push("");

  // ── Threads ──────────────────────────────────────────────────────────────
  if (threads.length) {
    push("## Stitching threads", "");
    for (const thread of threads) {
      const url = absoluteUrl(`/threads/${thread.id}`);
      if (!full) {
        push(`- [${thread.name}](${url}): ${oneLine(thread.description)}`);
      } else {
        push(`### ${thread.name}`, "", `URL: ${url}`, "", oneLine(thread.description), "");
        for (const property of thread.properties) push(`- ${property}`);
        push("");
      }
    }
    push("");
  }

  // ── Journal ──────────────────────────────────────────────────────────────
  if (articles.length) {
    push("## Journal", "");
    for (const post of articles) {
      const url = absoluteUrl(post.href);
      const date = toIsoDate(post.date);
      if (!full) {
        push(`- [${post.title}](${url}): ${oneLine(post.excerpt)}`);
      } else {
        push(`### ${post.title}`, "", `URL: ${url}`);
        if (date) push(`Published: ${date}`);
        if (post.category) push(`Section: ${post.category}`);
        push("");
        const body = (post.body?.trim() || post.excerpt).split(/\n\s*\n/).map(oneLine).filter(Boolean);
        for (const paragraph of body) push(paragraph, "");
      }
    }
    push("");
  }

  // ── The house ────────────────────────────────────────────────────────────
  push("## About", "");
  push(
    `- [About ${SITE_NAME}](${absoluteUrl("/about")}): why the house exists, how every batch is tested, and the person behind it.`,
    `- [Contact](${absoluteUrl("/contact")}): fabric sourcing, sample requests, production runs and collaborations.`,
    `- [Feedback](${absoluteUrl("/feedback")}): customer feedback that shapes the next collection.`,
    ""
  );
  if (full) {
    for (const paragraph of ABOUT_PSYCHOLOGY.paragraphs) push(oneLine(paragraph), "");
    push("What the house stands for:");
    for (const value of ABOUT_VALUES) push(`- ${value.title}: ${oneLine(value.description)}`);
    push("");
  }

  if (!full) {
    push(
      "## Optional",
      "",
      `- [Full catalogue and articles](${absoluteUrl("/llms-full.txt")}): every specification, use and article in one file.`,
      `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
      ""
    );
  }

  return `${out.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

export function llmsResponse(body: string) {
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      // For AI assistants, not a search result of its own: keep it out of
      // Google so it never outranks the real pages it summarises.
      "x-robots-tag": "noindex",
    },
  });
}
