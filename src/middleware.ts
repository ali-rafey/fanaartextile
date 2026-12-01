import { NextResponse, type NextRequest } from "next/server";
import { isBlockedBot } from "@/lib/bots";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  // Turn away commercial scrapers before any work is done. robots.txt asks
  // politely; this enforces it for the ones that ignore it.
  if (isBlockedBot(request.headers.get("user-agent"))) {
    return new NextResponse("Not available.", {
      status: 403,
      headers: { "cache-control": "no-store", "x-robots-tag": "noindex" },
    });
  }

  // Auth/session handling only applies to the admin portal.
  if (request.nextUrl.pathname.startsWith("/admin")) {
    return updateSession(request);
  }

  return NextResponse.next();
}

/*
 * Still `middleware.ts` on purpose. Next.js 16 renames this convention to
 * `proxy.ts`, but a proxy runs on the Node.js runtime only — on Vercel that
 * puts one region in front of every page request, cached ones included, which
 * is slower for overseas buyers than this edge function. Revisit when proxy
 * can run at the edge.
 */
export const config = {
  // Run on pages, but skip static assets, images, the SEO/AI files (any agent
  // may read llms.txt — it is the point of it), the IndexNow key and the
  // analytics collector (it filters bots itself) so the check never adds
  // latency where it isn't needed.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|icons/|images/|videos/|robots.txt|sitemap.xml|manifest.webmanifest|manifest-admin.webmanifest|llms.txt|llms-full.txt|317a2b972d391287c5876b89f6487008.txt|api/seen).*)",
  ],
};
