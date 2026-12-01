-- ─────────────────────────────────────────────────────────────────────────────
-- Fanaar — Supabase schema (v1: hero video)
-- Run this ONCE in the Supabase SQL editor after creating the project,
-- then set the keys in .env.local and STORAGE_DRIVER=supabase.
-- Later features (products, categories, blogs, feedback, auth) will extend
-- this file with their own migrations.
-- ─────────────────────────────────────────────────────────────────────────────

-- Key/value store for site-wide settings (hero video metadata lives here
-- under the key 'hero_video').
create table if not exists public.site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- Hero video metadata is public content — anyone may read it.
-- Writes go through the admin API using the service-role key, which
-- bypasses RLS, so no insert/update/delete policies are needed yet.
drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
  on public.site_settings
  for select
  using (true);

-- Public bucket for site media (hero video now; more site assets later).
-- Objects are written by the admin API (service role); the public URL is
-- what the <video> tag streams from.
insert into storage.buckets (id, name, public)
values ('site-assets', 'site-assets', true)
on conflict (id) do nothing;

-- ─────────────────────────────────────────────────────────────────────────────
-- v2: content modules — fabrics, journal posts, feedback inbox
-- Run this in the Supabase SQL editor (safe to re-run).
-- ─────────────────────────────────────────────────────────────────────────────

-- Fabric catalogue (powers /fabrics and /fabrics/[slug]).
create table if not exists public.fabrics (
  id             uuid primary key default gen_random_uuid(),
  slug           text unique not null,
  name           text not null,
  family         text not null default 'Knit',
  category       text not null default '',
  tagline        text not null default '',
  intro          text not null default '',
  image          text,
  alt            text not null default '',
  specs          jsonb not null default '{}'::jsonb,
  best_for_intro text not null default '',
  best_for       jsonb not null default '[]'::jsonb,
  root           jsonb not null default '[]'::jsonb,
  featured_label text,
  sort_order     integer not null default 0,
  published      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Journal posts (powers /blogs and the homepage journal strip).
create table if not exists public.blog_posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  category     text not null default '',
  excerpt      text not null default '',
  body         text not null default '',
  read_time    text not null default '',
  published_on text not null default '',
  image        text,
  alt          text not null default '',
  sort_order   integer not null default 0,
  published    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Customer feedback + contact messages.
create table if not exists public.feedback (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'feedback',   -- 'feedback' | 'contact'
  name       text not null,
  email      text not null,
  topic      text,
  subject    text,
  rating     integer,
  message    text not null,
  status     text not null default 'new',        -- 'new' | 'read' | 'archived'
  created_at timestamptz not null default now()
);

alter table public.fabrics     enable row level security;
alter table public.blog_posts  enable row level security;
alter table public.feedback    enable row level security;

-- Published content is public; writes go through the admin API (service role,
-- which bypasses RLS), so no write policies are needed here.
drop policy if exists "fabrics_public_read" on public.fabrics;
create policy "fabrics_public_read" on public.fabrics
  for select using (published = true);

drop policy if exists "blog_posts_public_read" on public.blog_posts;
create policy "blog_posts_public_read" on public.blog_posts
  for select using (published = true);

-- Anyone may submit feedback; only the admin API may read it back.
drop policy if exists "feedback_public_insert" on public.feedback;
create policy "feedback_public_insert" on public.feedback
  for insert with check (true);

create index if not exists fabrics_sort_idx    on public.fabrics (sort_order, name);
create index if not exists blog_posts_sort_idx on public.blog_posts (sort_order, created_at desc);
create index if not exists feedback_recent_idx on public.feedback (created_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- v3: stitching threads (powers /threads)
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.threads (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text not null default '',
  properties  jsonb not null default '[]'::jsonb,
  image       text,
  alt         text not null default '',
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.threads enable row level security;

drop policy if exists "threads_public_read" on public.threads;
create policy "threads_public_read" on public.threads
  for select using (published = true);

create index if not exists threads_sort_idx on public.threads (sort_order, name);

-- ─────────────────────────────────────────────────────────────────────────────
-- v4: fabric availability + first-party analytics (safe to re-run)
-- ─────────────────────────────────────────────────────────────────────────────

-- Availability shown on the storefront: 'available', or 'in-making' for cloth
-- that is still being developed or produced.
alter table public.fabrics
  add column if not exists status text not null default 'available';

do $$
begin
  alter table public.fabrics
    add constraint fabrics_status_check check (status in ('available', 'in-making'));
exception
  when duplicate_object then null;
end $$;

-- One row per human page view. The collector (/api/seen) never writes bots,
-- headless browsers or signed-in admins, and a refresh of the same page by
-- the same visitor within 30 minutes reuses the existing row.
create table if not exists public.analytics_views (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  kind        text not null,                    -- 'page' | 'fabric' | 'blog' | 'thread'
  slug        text not null,                    -- item slug, or the path for 'page'
  visitor     text not null,                    -- daily-rotating salted hash, never an IP
  channel     text not null default 'Direct',   -- entry channel; 'Internal' inside the site
  referrer    text,                             -- referring host or utm_source on entry
  country     text,                             -- ISO 3166 code from the edge, when known
  device      text,                             -- 'mobile' | 'tablet' | 'desktop'
  engaged_ms  integer not null default 0,       -- time the page was in the foreground
  depth       smallint not null default 0       -- furthest scroll through the content, %
);

create index if not exists analytics_views_time_idx   on public.analytics_views (created_at desc);
create index if not exists analytics_views_item_idx   on public.analytics_views (kind, slug, created_at desc);
create index if not exists analytics_views_dedupe_idx on public.analytics_views (visitor, kind, slug, created_at desc);

-- Listing cards (fabric, journal and thread tiles): how often each was seen
-- and clicked, per UTC day.
create table if not exists public.analytics_cards (
  day          date not null,
  kind         text not null,
  slug         text not null,
  impressions  integer not null default 0,
  clicks       integer not null default 0,
  primary key (day, kind, slug)
);

-- Automated traffic that reached the collector and was turned away, per day.
create table if not exists public.analytics_filtered (
  day     date not null,
  reason  text not null,
  hits    integer not null default 0,
  primary key (day, reason)
);

-- Analytics are private: RLS on with no policies, so only the service role
-- (the server) can read or write them.
alter table public.analytics_views    enable row level security;
alter table public.analytics_cards    enable row level security;
alter table public.analytics_filtered enable row level security;

create or replace function public.analytics_record_view(
  p_kind text, p_slug text, p_visitor text, p_channel text,
  p_referrer text, p_country text, p_device text
) returns bigint
language plpgsql
set search_path = public
as $$
declare
  existing bigint;
  created  bigint;
begin
  select id into existing
    from analytics_views
   where visitor = p_visitor and kind = p_kind and slug = p_slug
     and created_at > now() - interval '30 minutes'
   order by created_at desc
   limit 1;
  if existing is not null then
    return existing;
  end if;

  insert into analytics_views (kind, slug, visitor, channel, referrer, country, device)
  values (p_kind, p_slug, p_visitor, p_channel, p_referrer, p_country, p_device)
  returning id into created;
  return created;
end $$;

create or replace function public.analytics_record_engagement(
  p_id bigint, p_visitor text, p_ms integer, p_depth integer
) returns void
language sql
set search_path = public
as $$
  update analytics_views
     set engaged_ms = greatest(engaged_ms, least(greatest(p_ms, 0), 1800000)),
         depth      = greatest(depth, least(greatest(p_depth, 0), 100))
   where id = p_id
     and visitor = p_visitor
     and created_at > now() - interval '1 day';
$$;

create or replace function public.analytics_record_cards(p_items jsonb, p_field text)
returns void
language plpgsql
set search_path = public
as $$
begin
  if p_field not in ('impressions', 'clicks') then
    raise exception 'analytics_record_cards: unknown field %', p_field;
  end if;

  insert into analytics_cards as t (day, kind, slug, impressions, clicks)
  select (now() at time zone 'utc')::date,
         x.kind,
         x.slug,
         case when p_field = 'impressions' then x.n else 0 end,
         case when p_field = 'clicks' then x.n else 0 end
    from (
      select item->>'kind' as kind, item->>'slug' as slug, count(*)::int as n
        from jsonb_array_elements(p_items) as item
       group by 1, 2
    ) x
  on conflict (day, kind, slug) do update
    set impressions = t.impressions + excluded.impressions,
        clicks      = t.clicks + excluded.clicks;
end $$;

create or replace function public.analytics_record_filtered(p_reason text)
returns void
language sql
set search_path = public
as $$
  insert into analytics_filtered as t (day, reason, hits)
  values ((now() at time zone 'utc')::date, p_reason, 1)
  on conflict (day, reason) do update set hits = t.hits + 1;
$$;

-- Everything the admin analytics screen needs, in one round trip. Ranges are
-- [p_from, p_to); pass whole UTC days. Filter to one item with kind + slug.
create or replace function public.analytics_report(
  p_from timestamptz,
  p_to   timestamptz,
  p_kind text default null,
  p_slug text default null
) returns jsonb
language sql
stable
set search_path = public
as $$
  with v as (
    select kind, slug, visitor, channel, referrer, country, device, engaged_ms, depth,
           (created_at at time zone 'utc')::date as day
      from analytics_views
     where created_at >= p_from and created_at < p_to
       and (p_kind is null or kind = p_kind)
       and (p_slug is null or slug = p_slug)
  ),
  c as (
    select kind, slug, sum(impressions)::bigint as impressions, sum(clicks)::bigint as clicks
      from analytics_cards
     where day >= (p_from at time zone 'utc')::date
       and day <  (p_to at time zone 'utc')::date
       and (p_kind is null or kind = p_kind)
       and (p_slug is null or slug = p_slug)
     group by kind, slug
  ),
  per_item as (
    select kind, slug,
           count(*) as views,
           count(distinct visitor) as visitors,
           count(*) filter (where depth >= 75 and engaged_ms >= 10000) as reads,
           coalesce(round(avg(engaged_ms) filter (where engaged_ms > 0)), 0)::bigint as avg_ms
      from v
     group by kind, slug
  ),
  items as (
    select coalesce(p.kind, c.kind) as kind,
           coalesce(p.slug, c.slug) as slug,
           coalesce(p.views, 0) as views,
           coalesce(p.visitors, 0) as visitors,
           coalesce(p.reads, 0) as reads,
           coalesce(p.avg_ms, 0) as avg_ms,
           coalesce(c.impressions, 0) as impressions,
           coalesce(c.clicks, 0) as clicks
      from per_item p
      full join c on c.kind = p.kind and c.slug = p.slug
  )
  select jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'views', count(*),
        'visitors', count(distinct visitor),
        'entries', count(*) filter (where channel <> 'Internal'),
        'reads', count(*) filter (where kind = 'blog' and depth >= 75 and engaged_ms >= 10000),
        'avg_ms', coalesce(round(avg(engaged_ms) filter (where engaged_ms > 0)), 0)
      )
      from v
    ),
    'cards', (
      select jsonb_build_object(
        'impressions', coalesce(sum(impressions), 0),
        'clicks', coalesce(sum(clicks), 0)
      )
      from c
    ),
    'items', coalesce(
      (select jsonb_agg(to_jsonb(i) order by i.views desc, i.impressions desc) from items i),
      '[]'::jsonb
    ),
    'daily', coalesce(
      (select jsonb_agg(jsonb_build_object('day', d.day, 'views', d.views, 'visitors', d.visitors) order by d.day)
         from (select day, count(*) as views, count(distinct visitor) as visitors from v group by day) d),
      '[]'::jsonb
    ),
    'channels', coalesce(
      (select jsonb_agg(jsonb_build_object('channel', x.channel, 'visits', x.n) order by x.n desc)
         from (select channel, count(*) as n from v where channel <> 'Internal' group by channel) x),
      '[]'::jsonb
    ),
    'referrers', coalesce(
      (select jsonb_agg(jsonb_build_object('host', x.referrer, 'channel', x.channel, 'visits', x.n) order by x.n desc)
         from (select referrer, channel, count(*) as n from v
                where referrer is not null group by referrer, channel order by n desc limit 15) x),
      '[]'::jsonb
    ),
    'countries', coalesce(
      (select jsonb_agg(jsonb_build_object('country', x.country, 'visitors', x.n) order by x.n desc)
         from (select country, count(distinct visitor) as n from v
                where country is not null group by country order by n desc limit 12) x),
      '[]'::jsonb
    ),
    'devices', coalesce(
      (select jsonb_agg(jsonb_build_object('device', x.device, 'visitors', x.n) order by x.n desc)
         from (select coalesce(device, 'desktop') as device, count(distinct visitor) as n from v group by 1) x),
      '[]'::jsonb
    ),
    'filtered', (
      select coalesce(sum(hits), 0)
        from analytics_filtered
       where day >= (p_from at time zone 'utc')::date
         and day <  (p_to at time zone 'utc')::date
    )
  );
$$;

-- Only the server may call these.
revoke all on function public.analytics_record_view(text, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.analytics_record_engagement(bigint, text, integer, integer)     from public, anon, authenticated;
revoke all on function public.analytics_record_cards(jsonb, text)                              from public, anon, authenticated;
revoke all on function public.analytics_record_filtered(text)                                  from public, anon, authenticated;
revoke all on function public.analytics_report(timestamptz, timestamptz, text, text)           from public, anon, authenticated;
grant execute on function public.analytics_record_view(text, text, text, text, text, text, text) to service_role;
grant execute on function public.analytics_record_engagement(bigint, text, integer, integer)     to service_role;
grant execute on function public.analytics_record_cards(jsonb, text)                              to service_role;
grant execute on function public.analytics_record_filtered(text)                                  to service_role;
grant execute on function public.analytics_report(timestamptz, timestamptz, text, text)           to service_role;
