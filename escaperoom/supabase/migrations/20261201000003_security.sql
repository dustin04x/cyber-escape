-- Row Level Security on every table, default grants revoked, only what is needed granted back.
-- The browser (anon) can only read. Every write goes through a server route with the secret key
-- (service_role), which only executes the functions above.

alter table public.exhibit_stats enable row level security;
alter table public.gallery_items enable row level security;
alter table public.ai_usage enable row level security;
alter table public.burst_counters enable row level security;
alter table public.feature_flags enable row level security;

-- New objects created later by this role start with nothing for the API roles.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

revoke all on table public.exhibit_stats, public.gallery_items, public.ai_usage,
  public.burst_counters, public.feature_flags from public, anon, authenticated, service_role;

grant select on public.exhibit_stats, public.gallery_items, public.feature_flags to anon, authenticated;
-- The secret key reads for the status endpoint. It writes only through the functions.
grant select on public.exhibit_stats, public.gallery_items, public.feature_flags,
  public.ai_usage, public.burst_counters to service_role;

create policy exhibit_stats_read on public.exhibit_stats
  for select to anon, authenticated using (true);
create policy gallery_items_read_visible on public.gallery_items
  for select to anon, authenticated using (status = 'visible' and expires_at > now());
create policy feature_flags_read on public.feature_flags
  for select to anon, authenticated using (true);
-- ai_usage and burst_counters have no policy: no API role can read or write them.

revoke execute on function public.bump_exhibit_stat(text) from public, anon, authenticated;
revoke execute on function public.ai_budget_reserve(integer, bigint) from public, anon, authenticated;
revoke execute on function public.ai_budget_add_tokens(bigint) from public, anon, authenticated;
revoke execute on function public.burst_reserve(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.report_gallery_item(uuid) from public, anon, authenticated;
revoke execute on function public.publish_gallery_item(text, text, text, text, smallint[], text, text, integer) from public, anon, authenticated;

grant execute on function public.bump_exhibit_stat(text) to service_role;
grant execute on function public.ai_budget_reserve(integer, bigint) to service_role;
grant execute on function public.ai_budget_add_tokens(bigint) to service_role;
grant execute on function public.burst_reserve(text, integer, integer) to service_role;
grant execute on function public.report_gallery_item(uuid) to service_role;
grant execute on function public.publish_gallery_item(text, text, text, text, smallint[], text, text, integer) to service_role;

-- Live updates for the two public tables (stretch feature). Realtime applies the policies above.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.exhibit_stats, public.gallery_items;
  end if;
end
$$;
