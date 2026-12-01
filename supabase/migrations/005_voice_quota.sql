-- No text/audio stored. Only service_role can reserve quota; callers cannot reset it.
create table public.voice_usage (
  scope text primary key,
  window_start timestamptz not null,
  requests integer not null default 0 check(requests >= 0),
  usage_day date not null,
  characters integer not null default 0 check(characters >= 0)
);
alter table public.voice_usage enable row level security;
revoke all on public.voice_usage from public, anon, authenticated;

create function public.consume_voice_quota(p_user uuid, p_characters integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  now_time timestamptz := clock_timestamp();
  today date := (now_time at time zone 'UTC')::date;
  user_scope text := 'user:' || p_user::text;
  item public.voice_usage%rowtype;
begin
  if p_user is null or p_characters is null or p_characters < 1 or p_characters > 1800 then return false; end if;
  -- Consistent lock order: shared counter first, then account counter.
  insert into public.voice_usage(scope,window_start,usage_day)
    values('global',now_time,today) on conflict do nothing;
  perform 1 from public.voice_usage where scope='global' for update;
  insert into public.voice_usage(scope,window_start,usage_day)
    values(user_scope,now_time,today) on conflict do nothing;
  perform 1 from public.voice_usage where scope=user_scope for update;
  update public.voice_usage set characters=0,usage_day=today where scope in ('global',user_scope) and usage_day<>today;
  update public.voice_usage set requests=0,window_start=now_time where scope in ('global',user_scope) and window_start<=now_time-interval '1 minute';
  for item in select * from public.voice_usage where scope in ('global',user_scope) loop
    if item.scope='global' and (item.characters+p_characters>500000 or item.requests>=120) then return false; end if;
    if item.scope=user_scope and (item.characters+p_characters>50000 or item.requests>=30) then return false; end if;
  end loop;
  update public.voice_usage set characters=characters+p_characters,requests=requests+1 where scope in ('global',user_scope);
  return true;
end;
$$;
revoke all on function public.consume_voice_quota(uuid,integer) from public,anon,authenticated;
grant execute on function public.consume_voice_quota(uuid,integer) to service_role;
