# Fanaar — storefront + admin portal

Next.js 16 App Router · TypeScript · Tailwind v4 · React 19. Sells premium
lounge/loungewear fabric. Public site at `/`, admin portal at `/admin`.
Brand ambition: an emerging leader in global textiles — voice is premium,
confident, craft-led.

## Commands

- `npm run dev` / `npm run build` / `npm run start` / `npm run lint`

## Architecture rules

- **Media storage goes through `src/lib/storage` (`StorageDriver`)** — never
  touch the filesystem or Supabase storage directly from routes/components.
  Driver picked by `STORAGE_DRIVER` env: `local` (default, writes to `var/`)
  or `supabase` (needs keys in `.env.local` + `supabase/schema.sql` run once).
- Hero video: admin uploads via `POST /api/admin/hero-video` — the file is the
  **raw request body** (headers carry `X-File-Name` and the browser-measured
  `X-Video-Width/Height/Duration`) and is streamed to storage, never buffered.
  Local files are streamed back with Range support from
  `/api/hero-video/[filename]`; homepage is static and refreshed with
  `revalidatePath("/")` after mutations.
- **Never transcode, compress or resize uploaded media** — the storage layer
  keeps bytes verbatim so playback matches the source exactly. Soft-looking
  hero video means a low-resolution source being upscaled to full screen, not a
  pipeline fault; the admin surfaces resolution and warns below 1080p.
- Supabase clients live in `src/lib/supabase/` (browser / server / admin).
  The admin (service-role) client is `server-only`.
- Brand palette is defined in `src/app/globals.css` (`@theme`): ivory, sand,
  ink, clay, clay-deep. Headline serif is Fraunces via the `font-display`
  utility (loaded with next/font in `app/layout.tsx`).
- Homepage section copy lives in `src/content/` (e.g. `process.ts`). Process
  photos go in `public/images/process/`; wire one in by setting that step's
  `image` path — placeholders render until then. Scroll-reveal animation is
  `src/components/site/reveal.tsx`.
- **Live host is `https://www.fanaar.online`** (`SITE_URL` in `src/lib/seo.ts`;
  Vercel 308s the bare domain to www). Canonicals, sitemap, llms.txt and the
  only host where the Meta pixel and analytics run all derive from it.
- **Page metadata goes through `pageMetadata()`** in `src/lib/seo.ts` — Next
  replaces nested `openGraph`/`twitter` objects wholesale, so hand-rolled
  per-page metadata loses the share image. No canonical in the root layout.
- **Measurement** (`src/components/analytics.tsx`): Meta pixel (ID in
  `src/lib/meta-pixel.ts`; route-change PageView + ViewContent in
  `analytics/meta-pixel-events.tsx`; `metaTrack("Lead")` on the contact form)
  and the first-party tracker (`analytics/tracker.tsx` → `POST /api/seen` →
  Supabase `analytics_*` tables, read by `/admin/analytics`). Both are
  off in `/admin` and off any host but the live one. Detail pages render
  `<TrackView>`; listing-card links spread `trackCard(kind, slug)`.
- Content edits call `revalidateSite()` (`src/lib/revalidate-site.ts`) — the
  navbar panels put every fabric/thread/article on every page — and ping
  IndexNow (`src/lib/indexnow.ts`, production only).
- `middleware.ts` stays (not `proxy.ts`): proxy is Node-only, which on Vercel
  would put one region in front of every page request.
- Fabric availability: `status` column, `available` | `in-making`, shown with
  `src/components/site/making-badge.tsx`.
- **The admin installs as its own phone app** ("Fanaar Admin": Safari → Share
  → Add to Home Screen). It has its own manifest
  (`/manifest-admin.webmanifest`) and icons (`public/icons/admin-*`), set in
  `app/admin/layout.tsx`. That only works because the storefront's manifest
  and icons are config-based (root layout + `app/manifest.webmanifest/route.ts`)
  — file-based ones would override the admin's. Keep both files outside
  `/admin`: middleware redirects anything there to the login page.
- Admin chrome: sidebar from `lg` up, top bar + bottom tab bar below it
  (`admin-mobile-nav.tsx`); both read `components/admin/nav.ts`. Inside the
  installed app there's no back button — links out of the admin open in a
  new tab.

## Project rules

- **Build ONLY what the owner explicitly asks for.**
- Admin is behind Supabase auth + the `ADMIN_EMAILS` allowlist
  (`src/lib/auth.ts`, `src/lib/supabase/middleware.ts`).
- Schema changes go in `supabase/schema.sql` as a new, re-runnable section;
  the owner runs it in the Supabase SQL editor.
