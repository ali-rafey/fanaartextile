import type { Metadata } from "next";
import JsonLd from "@/components/seo/json-ld";
import CategorySection from "@/components/site/category-section";
import FeaturedBlogs from "@/components/site/featured-blogs";
import Hero from "@/components/site/hero";
import ProcessSection from "@/components/site/process-section";
import { SITE_DESCRIPTION, organizationJsonLd, pageMetadata } from "@/lib/seo";

// Homepage keeps the brand-led default title from the root layout.
export const metadata: Metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <main>
        <Hero />
        <ProcessSection />
        <CategorySection />
        <FeaturedBlogs />
      </main>
    </>
  );
}
