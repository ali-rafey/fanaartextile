import type { Metadata } from "next";
import { ABOUT_FOUNDER } from "@/content/about";

/**
 * Single source of truth for SEO metadata. The canonical origin drives
 * metadataBase, canonical URLs, Open Graph, the sitemap, robots.txt, llms.txt
 * and which host analytics count on — override per environment with
 * NEXT_PUBLIC_SITE_URL (no trailing slash).
 *
 * It must be the host the site actually answers on. Vercel serves the site at
 * www.fanaar.online and 308-redirects the bare domain there, so canonicals
 * pointing at https://fanaar.online sent Google to a redirect on every page.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.fanaar.online"
).replace(/\/$/, "");

/** "www.fanaar.online" — analytics and the Meta pixel only run on this host. */
export const SITE_HOST = new URL(SITE_URL).host;

export const SITE_NAME = "Fanaar Textile";
export const SITE_TAGLINE = "Premium Lounge & Loungewear Fabric";
export const DEFAULT_TITLE = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const CONTACT_EMAIL = "hello@fanaar.com";

// Kept free of named constructions: the catalogue lives in the admin portal
// and changes, and a description listing cloth the library no longer carries
// is exactly what search engines and AI assistants would repeat back.
export const SITE_DESCRIPTION =
  "Fanaar Textile makes premium lounge and loungewear fabric — sourced from " +
  "audited mills, lab-tested for GSM, shrinkage and colourfastness, and " +
  "finished to one standard.";

/** Fallback social share image (the brand mark on ivory). */
export const OG_IMAGE = {
  url: "/images/brand/logo-ink.png",
  width: 1131,
  height: 823,
  alt: "Fanaar Textile",
};

export const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Trim generated copy to a search-snippet length on a word boundary. */
export function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,;:—-]+$/, "")}…`;
}

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/**
 * The journal's dates are written for people ("July 2026"); structured data
 * needs ISO 8601. Handles "July 2026", "12 July 2026", "July 12, 2026" and
 * ISO strings; anything else returns undefined rather than a wrong date.
 */
export function toIsoDate(text?: string | null): string | undefined {
  if (!text) return undefined;
  const value = text.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);

  const words = value.toLowerCase().replace(/,/g, " ").split(/\s+/).filter(Boolean);
  const year = words.find((w) => /^\d{4}$/.test(w));
  const monthIndex = words.findIndex((w) => MONTHS.some((m) => m.startsWith(w.slice(0, 3)) && w.length >= 3));
  if (!year || monthIndex === -1) return undefined;
  const month = MONTHS.findIndex((m) => m.startsWith(words[monthIndex].slice(0, 3))) + 1;
  const dayWord = words.find((w) => /^\d{1,2}(st|nd|rd|th)?$/.test(w));
  const day = dayWord ? Math.min(31, Math.max(1, parseInt(dayWord, 10))) : 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface PageMeta {
  /** Omit on the homepage, which keeps the layout's brand-led default title. */
  title?: string;
  description: string;
  /** Path of the page, e.g. "/fabrics/cotton" — becomes the canonical URL. */
  path: string;
  image?: { url: string; alt?: string; width?: number; height?: number } | null;
  article?: { publishedTime?: string; modifiedTime?: string; section?: string };
}

/**
 * Complete per-page metadata. Next.js replaces nested objects like openGraph
 * wholesale when a page defines them, so a page that set only its own title
 * and URL used to lose the share image and inherit the homepage's Twitter
 * title. Building every field here keeps each page's preview whole.
 */
export function pageMetadata({ title, description, path, image, article }: PageMeta): Metadata {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE;
  const shareImage = image?.url
    ? {
        url: image.url,
        alt: image.alt || fullTitle,
        ...(image.width && image.height ? { width: image.width, height: image.height } : {}),
      }
    : OG_IMAGE;

  const shared = {
    siteName: SITE_NAME,
    locale: "en_US",
    url: path,
    title: fullTitle,
    description,
    images: [shareImage],
  };

  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: article
      ? {
          ...shared,
          type: "article",
          ...(article.publishedTime ? { publishedTime: article.publishedTime } : {}),
          ...(article.modifiedTime ? { modifiedTime: article.modifiedTime } : {}),
          ...(article.section ? { section: article.section } : {}),
          authors: [SITE_NAME],
        }
      : { ...shared, type: "website" },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [shareImage.url],
    },
  };
}

/** Publisher block shared by articles and products. */
export const publisherJsonLd = () => ({
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: absoluteUrl(OG_IMAGE.url),
    width: OG_IMAGE.width,
    height: OG_IMAGE.height,
  },
});

/** Organization + WebSite graph — emitted once, on the homepage. */
export function organizationJsonLd() {
  const founderProfiles = ABOUT_FOUNDER.socials.map((social) => {
    try {
      const url = new URL(social.href);
      return `${url.origin}${url.pathname}`;
    } catch {
      return social.href;
    }
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...publisherJsonLd(),
        alternateName: "Fanaar",
        image: absoluteUrl(OG_IMAGE.url),
        description: SITE_DESCRIPTION,
        slogan: "The passion of textile, shown to the world.",
        foundingDate: "2026",
        email: CONTACT_EMAIL,
        founder: {
          "@type": "Person",
          name: ABOUT_FOUNDER.name,
          jobTitle: "Founder",
          url: ABOUT_FOUNDER.site.href,
          sameAs: founderProfiles,
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "sales",
            email: CONTACT_EMAIL,
            url: absoluteUrl("/contact"),
            availableLanguage: ["English"],
          },
        ],
        knowsAbout: [
          "Lounge fabric",
          "Loungewear textiles",
          "Knitted fabric",
          "Woven fabric",
          "Stitching thread",
          "Fabric sourcing",
          "Textile testing",
          "GSM and fabric weight",
          "Colourfastness",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "en",
      },
    ],
  };
}

/** Breadcrumb trail for interior pages. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}
