-- Musée de la Dernière Minute: shared memory. Anonymous only.
-- No table here holds an account, an email, an IP address or any per-visitor identifier.

create table public.exhibit_stats (
  exhibit_id text primary key
    check (exhibit_id in ('crispr','philae','paris','ligo','mrna','dart','boulangeries','parapluie','lavoirs','fil','gestes','musee')),
  kept_count bigint not null default 0 check (kept_count >= 0),
  updated_at timestamptz not null default now()
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- 'infinity' is used by seed rows, which never expire.
  expires_at timestamptz not null default (now() + interval '30 days'),
  lang text not null check (lang in ('fr','en')),
  name text not null check (char_length(name) between 1 and 60),
  plaque text not null check (char_length(plaque) between 1 and 280),
  limit_text text not null check (char_length(limit_text) between 1 and 160),
  -- Indexes of material, gesture and need in the Atelier word lists.
  parts smallint[] not null check (array_length(parts, 1) = 3 and parts <@ array[0,1,2]::smallint[]),
  inspiration_id text not null
    check (inspiration_id in ('crispr','philae','paris','ligo','mrna','dart','boulangeries','parapluie','lavoirs','fil','gestes','musee')),
  origin text not null check (origin in ('seed','assembly','agents')),
  status text not null default 'visible' check (status in ('visible','hidden')),
  report_count integer not null default 0 check (report_count >= 0),
  check (expires_at > created_at)
);
create index gallery_items_visible_idx on public.gallery_items (created_at desc) where status = 'visible';

create table public.ai_usage (
  day date primary key,
  calls integer not null default 0 check (calls >= 0),
  tokens bigint not null default 0 check (tokens >= 0)
);

-- One row per route and time window. The window length is chosen by the caller.
create table public.burst_counters (
  window_start timestamptz not null,
  route text not null check (char_length(route) between 1 and 40),
  count integer not null default 0 check (count >= 0),
  primary key (window_start, route)
);

create table public.feature_flags (
  key text primary key check (key in ('ai_enabled','gallery_write_enabled','stats_write_enabled')),
  enabled boolean not null,
  updated_at timestamptz not null default now()
);
