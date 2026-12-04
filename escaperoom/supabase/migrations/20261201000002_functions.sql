-- Server-only functions. Each one checks and changes in a single statement, so it is atomic
-- across serverless instances. All are security definer with an empty search_path.

create function public.bump_exhibit_stat(p_exhibit_id text)
returns bigint
language sql
security definer
set search_path = ''
as $$
  insert into public.exhibit_stats as s (exhibit_id, kept_count)
  values (p_exhibit_id, 1)
  on conflict (exhibit_id) do update
    set kept_count = s.kept_count + 1, updated_at = now()
  returning s.kept_count;
$$;

-- Reserves one call for today (UTC). Returns false at either cap, true otherwise.
create function public.ai_budget_reserve(p_call_cap integer, p_token_cap bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  reserved boolean;
begin
  if p_call_cap is null or p_token_cap is null or p_call_cap < 1 or p_token_cap < 1 then
    return false;
  end if;
  insert into public.ai_usage as u (day, calls, tokens)
  values ((now() at time zone 'utc')::date, 1, 0)
  on conflict (day) do update
    set calls = u.calls + 1
    where u.calls < p_call_cap and u.tokens < p_token_cap
  returning true into reserved;
  return coalesce(reserved, false);
end;
$$;

create function public.ai_budget_add_tokens(p_tokens bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.ai_usage as u (day, calls, tokens)
  values ((now() at time zone 'utc')::date, 0, greatest(p_tokens, 0))
  on conflict (day) do update set tokens = u.tokens + greatest(p_tokens, 0);
$$;

-- Counts one request in the current window of p_window_seconds. False when the limit is reached.
create function public.burst_reserve(p_route text, p_limit integer, p_window_seconds integer default 60)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  reserved boolean;
  w timestamptz;
begin
  if p_limit is null or p_limit < 1 or p_window_seconds is null or p_window_seconds < 1 then
    return false;
  end if;
  w := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  -- Old windows are not needed. Windows never last more than a day.
  delete from public.burst_counters where window_start < now() - interval '2 days';
  insert into public.burst_counters as b (window_start, route, count)
  values (w, p_route, 1)
  on conflict (window_start, route) do update
    set count = b.count + 1
    where b.count < p_limit
  returning true into reserved;
  return coalesce(reserved, false);
end;
$$;

-- Adds one report. Hides the item at three reports. Returns the new status, or null if
-- the item is unknown, expired or already hidden.
create function public.report_gallery_item(p_id uuid)
returns text
language sql
security definer
set search_path = ''
as $$
  update public.gallery_items g
  set report_count = g.report_count + 1,
      status = case when g.report_count + 1 >= 3 then 'hidden' else g.status end
  where g.id = p_id and g.status = 'visible' and g.expires_at > now()
  returning g.status;
$$;

-- Inserts a checked invention. The caller (a server route) has already verified the signature
-- and run the guards. Refuses when the room is full. Deletes expired rows on the way.
create function public.publish_gallery_item(
  p_lang text, p_name text, p_plaque text, p_limit_text text,
  p_parts smallint[], p_inspiration_id text, p_origin text, p_visible_cap integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  visible_now integer;
begin
  if p_origin not in ('assembly','agents') then
    raise exception 'origin_not_allowed' using errcode = 'P0001';
  end if;
  delete from public.gallery_items where expires_at <= now();
  select count(*) into visible_now from public.gallery_items
    where status = 'visible' and expires_at > now();
  if p_visible_cap is null or visible_now >= p_visible_cap then
    raise exception 'gallery_full' using errcode = 'P0001';
  end if;
  insert into public.gallery_items (lang, name, plaque, limit_text, parts, inspiration_id, origin)
  values (p_lang, p_name, p_plaque, p_limit_text, p_parts, p_inspiration_id, p_origin)
  returning id into new_id;
  return new_id;
end;
$$;
