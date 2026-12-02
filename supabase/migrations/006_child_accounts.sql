-- Independent child Auth identities. Apply after 001..005; no remote execution by the app.
begin;
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check(role in ('parent','teacher','child'));
create or replace function public.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,name,role) values(new.id,coalesce(new.raw_user_meta_data->>'name',''),
    case when new.raw_app_meta_data->>'powerkids_child'='true' then 'child' else 'parent' end);
  return new;
end; $$;

create table public.child_accounts(
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null unique references public.children on delete cascade,
  guardian_id uuid not null references public.profiles,
  username text not null unique check(username ~ '^[a-z0-9][a-z0-9._]{2,23}$'),
  auth_email text not null unique,
  auth_user_id uuid unique references auth.users on delete cascade,
  state text not null default 'pending' check(state in ('pending','active','blocked','resetting')),
  version integer not null default 1,
  created_at timestamptz not null default now()
);
create table public.child_login_sessions(
  session_id uuid primary key,
  account_id uuid not null references public.child_accounts on delete cascade,
  version integer not null,
  expires_at timestamptz not null default now()+interval '30 days'
);
create index child_login_sessions_account on public.child_login_sessions(account_id);
create table public.child_login_usage(scope text primary key, window_start timestamptz not null, requests integer not null default 0, usage_day date not null, daily_requests integer not null default 0);
alter table public.child_accounts enable row level security;
alter table public.child_login_sessions enable row level security;
alter table public.child_login_usage enable row level security;
revoke all on public.child_accounts,public.child_login_sessions,public.child_login_usage from public,anon,authenticated;
grant select,insert,update,delete on public.child_accounts,public.child_login_sessions,public.child_login_usage to service_role;

create function public.current_child_id() returns uuid language sql stable security definer set search_path='' as $$
 select a.child_id from public.child_accounts a
 join public.child_login_sessions s on s.account_id=a.id and s.version=a.version
 join public.profiles p on p.id=a.auth_user_id and p.role='child'
 join public.children c on c.id=a.child_id and c.guardian_id=a.guardian_id
 where a.auth_user_id=auth.uid() and a.state='active' and s.session_id::text=auth.jwt()->>'session_id' and s.expires_at>now()
 limit 1;
$$;
revoke all on function public.current_child_id() from public,anon;
grant execute on function public.current_child_id() to authenticated,service_role;
create or replace function public.owns_child(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.children c join public.profiles p on p.id=c.guardian_id where c.id=cid and c.guardian_id=auth.uid() and p.role='parent');
$$;
drop policy own_profile on public.profiles;
create policy own_profile on public.profiles for select to authenticated using(id=auth.uid() and (role<>'child' or public.current_child_id() is not null));
create policy child_self_read on public.children for select to authenticated using(id=public.current_child_id());
create policy child_enrollment_read on public.enrollments for select to authenticated using(child_id=public.current_child_id());
create policy child_class_read on public.classes for select to authenticated using(exists(select 1 from public.enrollments e where e.class_id=classes.id and e.child_id=public.current_child_id()));
create policy child_published_lessons on public.lesson_plans for select to authenticated using(published_at is not null and exists(select 1 from public.enrollments e where e.class_id=lesson_plans.class_id and e.child_id=public.current_child_id()));
create policy child_progress_read on public.progress for select to authenticated using(child_id=public.current_child_id());
create policy child_progress_create on public.progress for insert to authenticated with check(child_id=public.current_child_id() and exists(select 1 from public.lesson_plans l join public.enrollments e on e.class_id=l.class_id where l.id::text=progress.lesson_id and l.published_at is not null and e.child_id=public.current_child_id()));
create policy child_preferences_self_read on public.child_preferences for select to authenticated using(child_id=public.current_child_id());
-- Preferences are read-only for independent child sessions: cloud voice consent stays with the guardian.
create function public.bind_child_day_guardian() returns trigger language plpgsql security definer set search_path='' as $$
declare cid uuid := public.current_child_id();
begin
 if cid is not null then
   if new.child_id<>cid then raise exception 'Criança não autorizada'; end if;
   select guardian_id into new.guardian_id from public.children where id=cid;
 end if;
 return new;
end; $$;
create trigger bind_child_day_guardian before insert on public.child_day_reports for each row execute function public.bind_child_day_guardian();
create policy child_own_day_submit on public.child_day_reports for insert to authenticated with check(child_id=public.current_child_id() and exists(select 1 from public.enrollments e where e.child_id=child_day_reports.child_id));
-- Still no child/parent SELECT policy for child_day_reports; only authorized teachers read them.

create function public.child_access_info(p_child uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.owns_child(p_child) then raise exception 'Acesso não autorizado'; end if;
 select jsonb_build_object('username',username,'state',state,'created_at',created_at) into result from public.child_accounts where child_id=p_child;
 return result;
end; $$;
revoke all on function public.child_access_info(uuid) from public,anon;
grant execute on function public.child_access_info(uuid) to authenticated;

create function public.activate_child_account(p_account uuid,p_auth_user uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where u.id=p_auth_user and p.role='child' and u.raw_app_meta_data->>'powerkids_child'='true') then return false; end if;
 update public.child_accounts a set auth_user_id=p_auth_user,state='active'
 where a.id=p_account and a.state='pending' and exists(select 1 from public.children c join public.profiles p on p.id=c.guardian_id where c.id=a.child_id and c.guardian_id=a.guardian_id and p.role='parent');
 return found;
end; $$;
create function public.register_child_session(p_account uuid,p_session uuid,p_version integer) returns boolean language plpgsql security definer set search_path='' as $$
declare item public.child_accounts%rowtype;
begin
 select * into item from public.child_accounts where id=p_account for update;
 if not found or item.state<>'active' or item.version<>p_version then return false; end if;
 insert into public.child_login_sessions(session_id,account_id,version) values(p_session,p_account,p_version) on conflict(session_id) do nothing;
 delete from public.child_login_sessions where account_id=p_account and expires_at<=now();
 return exists(select 1 from public.child_login_sessions where session_id=p_session and account_id=p_account and version=p_version);
end; $$;
create function public.logout_child_session() returns void language sql security definer set search_path='' as $$
 delete from public.child_login_sessions s using public.child_accounts a where s.account_id=a.id and a.auth_user_id=auth.uid() and s.session_id::text=auth.jwt()->>'session_id';
$$;
revoke all on function public.logout_child_session() from public,anon;
grant execute on function public.logout_child_session() to authenticated;
-- Invalidate sessions before password changes. Concurrent resets/blocks cannot re-enable stale credentials.
create function public.change_child_access(p_guardian uuid,p_child uuid,p_action text,p_version integer default null,p_target text default null,p_auth_user uuid default null,p_email text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare item public.child_accounts%rowtype; previous text;
begin
 if not exists(select 1 from public.children c join public.profiles p on p.id=c.guardian_id where c.id=p_child and c.guardian_id=p_guardian and p.role='parent') then raise exception 'Acesso não autorizado'; end if;
 select * into item from public.child_accounts where child_id=p_child and guardian_id=p_guardian for update;
 if not found or item.state='pending' then raise exception 'Acesso não disponível'; end if;
 previous := item.state;
 if p_action='finish_reset' then
   if item.version<>p_version or item.state<>'resetting' or p_target not in ('active','blocked') then raise exception 'Acesso alterado durante a operação'; end if;
   if not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where u.id=p_auth_user and p.role='child' and u.email=p_email and u.raw_app_meta_data->>'powerkids_child'='true') then raise exception 'Identidade infantil inválida'; end if;
   update public.child_accounts set state=p_target,auth_user_id=p_auth_user,auth_email=p_email where id=item.id returning * into item;
 else
   if p_action not in ('block','enable','disconnect','reset') then raise exception 'Operação inválida'; end if;
   if p_action='enable' and item.state='resetting' then raise exception 'Conclua a redefinição primeiro'; end if;
   update public.child_accounts set version=version+1,state=case p_action when 'block' then 'blocked' when 'enable' then 'active' when 'reset' then 'resetting' else state end where id=item.id returning * into item;
   delete from public.child_login_sessions where account_id=item.id;
 end if;
 return jsonb_build_object('auth_user_id',item.auth_user_id,'version',item.version,'previous',previous,'state',item.state);
end; $$;

create function public.consume_child_login_quota(p_name_hash text,p_ip_hash text) returns boolean language plpgsql security definer set search_path='' as $$
declare t timestamptz:=clock_timestamp(); today date:=(t at time zone 'UTC')::date; item public.child_login_usage%rowtype; name_scope text:='name:'||p_name_hash; ip_scope text:='ip:'||p_ip_hash;
begin
 if p_name_hash is null or p_ip_hash is null or p_name_hash !~ '^[a-f0-9]{64}$' or p_ip_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 insert into public.child_login_usage(scope,window_start,usage_day) values('global',t,today) on conflict do nothing;
 perform 1 from public.child_login_usage where scope='global' for update;
 update public.child_login_usage set requests=0,window_start=t where scope='global' and window_start<=t-interval '1 minute';
 update public.child_login_usage set daily_requests=0,usage_day=today where scope='global' and usage_day<>today;
 if exists(select 1 from public.child_login_usage where scope='global' and (requests>=120 or daily_requests>=5000)) then return false; end if;
 insert into public.child_login_usage(scope,window_start,usage_day) values(name_scope,t,today),(ip_scope,t,today) on conflict do nothing;
 update public.child_login_usage set requests=0,window_start=t where scope in(name_scope,ip_scope) and window_start<=t-interval '1 minute';
 update public.child_login_usage set daily_requests=0,usage_day=today where scope in(name_scope,ip_scope) and usage_day<>today;
 for item in select * from public.child_login_usage where scope in(name_scope,ip_scope) loop
   if item.scope=name_scope and (item.requests>=5 or item.daily_requests>=100) then return false; end if;
   if item.scope=ip_scope and (item.requests>=20 or item.daily_requests>=500) then return false; end if;
 end loop;
 update public.child_login_usage set requests=requests+1,daily_requests=daily_requests+1 where scope in('global',name_scope,ip_scope);
 -- Keep hashed login-attempt metadata bounded in time.
 delete from public.child_login_usage where usage_day<today-2 and scope<>'global';
 return true;
end; $$;
revoke all on function public.activate_child_account(uuid,uuid),public.register_child_session(uuid,uuid,integer),public.change_child_access(uuid,uuid,text,integer,text,uuid,text),public.consume_child_login_quota(text,text) from public,anon,authenticated;
grant execute on function public.activate_child_account(uuid,uuid),public.register_child_session(uuid,uuid,integer),public.change_child_access(uuid,uuid,text,integer,text,uuid,text),public.consume_child_login_quota(text,text) to service_role;
commit;
