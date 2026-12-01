import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Refresh everything a content edit can touch. Fabrics, threads and articles
 * show up on their own pages, the index pages, the homepage, the navbar panels
 * rendered into every page, the sitemap and llms.txt — so after any edit the
 * whole site is marked stale and rebuilds on its next visit. On a site this
 * size that costs nothing and nothing is ever left showing old content.
 */
export function revalidateSite() {
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
}
