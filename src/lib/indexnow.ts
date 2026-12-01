import "server-only";
import { SITE_HOST, absoluteUrl } from "@/lib/seo";

/**
 * IndexNow: tells Bing (and Yandex, Seznam, Naver) the moment a page changes,
 * instead of waiting for the next crawl. ChatGPT search and Microsoft Copilot
 * answer from Bing's index, so this is the quickest route for a new fabric or
 * article to become something an AI assistant can cite.
 *
 * The key is public by design and must match public/<key>.txt.
 */
export const INDEXNOW_KEY = "317a2b972d391287c5876b89f6487008";

/** Best effort, production only — call it inside after() so saving never waits. */
export async function pingIndexNow(paths: string[]) {
  if (process.env.VERCEL_ENV !== "production") return;
  const urlList = [...new Set(paths)].map((path) => absoluteUrl(path));
  if (urlList.length === 0) return;
  try {
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: SITE_HOST,
        key: INDEXNOW_KEY,
        keyLocation: absoluteUrl(`/${INDEXNOW_KEY}.txt`),
        urlList,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Search engines will still find the change on their next crawl.
  }
}
