-- Power Kids app schema, additive deployment for the existing Kids project.
-- Preserves all legacy public tables, policies, functions and auth triggers.
-- Generated from 001..006; do not also execute the public-schema originals here.
create schema power_kids;
revoke all on schema power_kids from public;
grant usage on schema power_kids to anon, authenticated, service_role;


-- Source: 001_initial.sql
-- Esquema inicial para projeto Supabase novo. Não reaplicar em banco existente.
create table power_kids.institutions(id uuid primary key default gen_random_uuid(),name text not null);
create table power_kids.profiles(id uuid primary key references auth.users on delete cascade,name text not null default '',role text not null default 'parent' check(role in ('parent','teacher')),institution_id uuid references power_kids.institutions);
create table power_kids.classes(id uuid primary key default gen_random_uuid(),institution_id uuid not null references power_kids.institutions,teacher_id uuid not null references power_kids.profiles,name text not null);
create table power_kids.children(id uuid primary key default gen_random_uuid(),guardian_id uuid not null references power_kids.profiles,name text not null,age integer not null check(age between 2 and 12),avatar text not null default '🌻',consent_at timestamptz not null,created_at timestamptz not null default now());
create table power_kids.enrollments(child_id uuid references power_kids.children on delete cascade,class_id uuid references power_kids.classes on delete cascade,primary key(child_id,class_id));
create table power_kids.progress(child_id uuid references power_kids.children on delete cascade,lesson_id text not null,completed_at timestamptz not null default now(),primary key(child_id,lesson_id));
create table power_kids.lesson_plans(id uuid primary key default gen_random_uuid(),class_id uuid not null references power_kids.classes,title text not null,body text not null,meeting_date date);
create table power_kids.observations(id uuid primary key default gen_random_uuid(),child_id uuid not null references power_kids.children on delete cascade,teacher_id uuid not null references power_kids.profiles,body text not null,created_at timestamptz not null default now());
create table power_kids.child_preferences(child_id uuid primary key references power_kids.children on delete cascade,settings jsonb not null default '{}' check(jsonb_typeof(settings)='object'));
create table power_kids.attendance(id uuid primary key default gen_random_uuid(),child_id uuid not null,class_id uuid not null,meeting_date date not null check(meeting_date<=current_date),status text not null check(status in ('present','absent')),unique(child_id,class_id,meeting_date),foreign key(child_id,class_id) references power_kids.enrollments(child_id,class_id) on delete cascade);
create function power_kids.create_profile() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into power_kids.profiles(id,name) values(new.id,coalesce(new.raw_user_meta_data->>'name',''));return new;end; $$;
create trigger on_power_kids_app_auth_user_created after insert on auth.users for each row execute function power_kids.create_profile();
create function power_kids.owns_child(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from power_kids.children where id=cid and guardian_id=auth.uid()); $$;
create function power_kids.teaches_class(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from power_kids.classes c join power_kids.profiles p on p.id=c.teacher_id where c.id=cid and c.teacher_id=auth.uid() and p.role='teacher' and p.institution_id=c.institution_id); $$;
create function power_kids.teaches_child(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from power_kids.enrollments e where e.child_id=cid and power_kids.teaches_class(e.class_id)); $$;
alter table power_kids.institutions enable row level security;
alter table power_kids.profiles enable row level security;
alter table power_kids.classes enable row level security;
alter table power_kids.children enable row level security;
alter table power_kids.enrollments enable row level security;
alter table power_kids.progress enable row level security;
alter table power_kids.lesson_plans enable row level security;
alter table power_kids.observations enable row level security;
alter table power_kids.child_preferences enable row level security;
alter table power_kids.attendance enable row level security;
create policy own_profile on power_kids.profiles for select to authenticated using(id=auth.uid());
create policy institution_read on power_kids.institutions for select to authenticated using(id=(select institution_id from power_kids.profiles where id=auth.uid()));
create policy class_read on power_kids.classes for select to authenticated using(power_kids.teaches_class(id));
create policy child_read on power_kids.children for select to authenticated using(power_kids.owns_child(id) or power_kids.teaches_child(id));
create policy child_create on power_kids.children for insert to authenticated with check(guardian_id=auth.uid() and exists(select 1 from power_kids.profiles where id=auth.uid() and role='parent'));
create policy child_update on power_kids.children for update to authenticated using(power_kids.owns_child(id)) with check(guardian_id=auth.uid());
create policy child_delete on power_kids.children for delete to authenticated using(power_kids.owns_child(id));
create policy enrollment_read on power_kids.enrollments for select to authenticated using(power_kids.owns_child(child_id) or power_kids.teaches_class(class_id));
create policy progress_read on power_kids.progress for select to authenticated using(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id));
create policy progress_create on power_kids.progress for insert to authenticated with check(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id));
create policy plan_access on power_kids.lesson_plans for all to authenticated using(power_kids.teaches_class(class_id)) with check(power_kids.teaches_class(class_id));
create policy observation_read on power_kids.observations for select to authenticated using(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id));
create policy observation_create on power_kids.observations for insert to authenticated with check(teacher_id=auth.uid() and power_kids.teaches_child(child_id));
create policy preferences_read on power_kids.child_preferences for select to authenticated using(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id));
create policy preferences_create on power_kids.child_preferences for insert to authenticated with check(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id));
create policy preferences_update on power_kids.child_preferences for update to authenticated using(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id)) with check(power_kids.owns_child(child_id) or power_kids.teaches_child(child_id));
create policy attendance_read on power_kids.attendance for select to authenticated using(power_kids.owns_child(child_id) or power_kids.teaches_class(class_id));
create policy attendance_create on power_kids.attendance for insert to authenticated with check(power_kids.teaches_class(class_id));
create policy attendance_update on power_kids.attendance for update to authenticated using(power_kids.teaches_class(class_id)) with check(power_kids.teaches_class(class_id));

-- Source: 002_publish_lessons.sql
-- Aplicar após o esquema inicial. Planejamentos anteriores permanecem como rascunhos.
alter table power_kids.lesson_plans add column if not exists activity text not null default '';
alter table power_kids.lesson_plans add column if not exists scripture jsonb;
alter table power_kids.lesson_plans add column if not exists published_at timestamptz;
alter table power_kids.lesson_plans add constraint lesson_scripture_object check(scripture is null or jsonb_typeof(scripture)='object');
-- O professor continua sujeito à política plan_access, limitada à sua turma/instituição.
-- Responsáveis só podem ler publicações de turmas onde seus filhos estão matriculados.
create policy published_lessons_for_guardians on power_kids.lesson_plans for select to authenticated
using(published_at is not null and exists(
 select 1 from power_kids.enrollments e where e.class_id=lesson_plans.class_id and power_kids.owns_child(e.child_id)
));
create index if not exists lesson_plans_publications on power_kids.lesson_plans(class_id,published_at desc) where published_at is not null;

-- Source: 003_school_reports.sql
-- Boletins escolares enviados pelos responsáveis. Execute após 001 e 002.
-- O bucket é exclusivo desta funcionalidade e permanece privado.
create table power_kids.school_reports (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references power_kids.children on delete cascade,
  guardian_id uuid not null references power_kids.profiles,
  school_name text not null default '' check (length(school_name) <= 120),
  period_label text not null check (length(btrim(period_label)) between 1 and 80),
  file_name text not null check (length(file_name) between 1 and 200),
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  status text not null default 'pending' check (status in ('pending','ready')),
  object_path text generated always as (
    guardian_id::text || '/' || child_id::text || '/' || id::text ||
    case mime_type when 'application/pdf' then '.pdf' when 'image/jpeg' then '.jpg' else '.png' end
  ) stored unique,
  created_at timestamptz not null default now()
);
create index school_reports_child_date on power_kids.school_reports(child_id,created_at desc);
alter table power_kids.school_reports enable row level security;
revoke all on power_kids.school_reports from anon;
grant select,insert,delete on power_kids.school_reports to authenticated;
revoke update on power_kids.school_reports from authenticated;
grant update(status) on power_kids.school_reports to authenticated;
create policy school_report_read on power_kids.school_reports for select to authenticated using (
  (guardian_id=auth.uid() and power_kids.owns_child(child_id)) or (status='ready' and power_kids.teaches_child(child_id))
);
create policy school_report_create on power_kids.school_reports for insert to authenticated with check (
  guardian_id=auth.uid() and power_kids.owns_child(child_id) and status='pending'
);
create policy school_report_finish on power_kids.school_reports for update to authenticated
using (guardian_id=auth.uid() and power_kids.owns_child(child_id) and status='pending')
with check (guardian_id=auth.uid() and power_kids.owns_child(child_id) and status='ready' and
  exists(select 1 from storage.objects o where o.bucket_id='school-reports' and o.name=object_path)
);
-- Exclua primeiro o objeto para não abandonar arquivos sem metadados.
create policy school_report_delete on power_kids.school_reports for delete to authenticated using (
  guardian_id=auth.uid() and power_kids.owns_child(child_id) and not exists(
    select 1 from storage.objects o where o.bucket_id='school-reports' and o.name=object_path
  )
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('school-reports','school-reports',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
create policy school_file_read on storage.objects for select to authenticated using (
  bucket_id='school-reports' and exists(
    select 1 from power_kids.school_reports r where r.object_path=name and (
      (r.guardian_id=auth.uid() and power_kids.owns_child(r.child_id)) or (r.status='ready' and power_kids.teaches_child(r.child_id))
    )
  )
);
create policy school_file_create on storage.objects for insert to authenticated with check (
  bucket_id='school-reports' and exists(
    select 1 from power_kids.school_reports r where r.object_path=name and r.status='pending'
      and r.guardian_id=auth.uid() and power_kids.owns_child(r.child_id)
  )
);
create policy school_file_delete on storage.objects for delete to authenticated using (
  bucket_id='school-reports' and exists(
    select 1 from power_kids.school_reports r where r.object_path=name and r.guardian_id=auth.uid() and power_kids.owns_child(r.child_id)
  )
);
-- Não há UPDATE de objetos: substituições são novos envios.
-- Exclusão de conta/criança também deve remover seus arquivos privados antes dos dados.

-- Source: 004_daily_family_updates.sql
-- Execute após as migrações existentes. O modo Kids utiliza a sessão do responsável.
-- Não use RETURNING/SELECT após inserir em child_day_reports como responsável.
create table power_kids.child_day_reports (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references power_kids.children on delete cascade,
  guardian_id uuid not null references power_kids.profiles,
  mood text check(mood in ('happy','sad','tired','worried')),
  body text not null default '' check(length(body)<=1000),
  created_at timestamptz not null default now(),
  check(mood is not null or length(btrim(body,E' \t\n\r'))>0)
);
create index child_day_reports_history on power_kids.child_day_reports(child_id,created_at desc,id);
alter table power_kids.child_day_reports enable row level security;
revoke all on power_kids.child_day_reports from anon,authenticated;
grant insert,select on power_kids.child_day_reports to authenticated;
create policy child_day_submit on power_kids.child_day_reports for insert to authenticated with check(
  guardian_id=auth.uid() and power_kids.owns_child(child_id)
  and exists(select 1 from power_kids.profiles where id=auth.uid() and role='parent')
  and exists(select 1 from power_kids.enrollments e where e.child_id=child_day_reports.child_id)
);
create policy child_day_teacher_read on power_kids.child_day_reports for select to authenticated using(power_kids.teaches_child(child_id));
-- Não existe política de leitura de relatos infantis para responsáveis.
-- Não existe UPDATE/DELETE de relatos infantis para os perfis do aplicativo.

create table power_kids.family_updates (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references power_kids.children on delete cascade,
  guardian_id uuid not null references power_kids.profiles,
  school_body text not null default '' check(length(school_body)<=2000),
  home_body text not null default '' check(length(home_body)<=2000),
  created_at timestamptz not null default now(),
  check(length(btrim(school_body,E' \t\n\r'))>0 or length(btrim(home_body,E' \t\n\r'))>0)
);
create index family_updates_history on power_kids.family_updates(child_id,created_at desc,id);
alter table power_kids.family_updates enable row level security;
revoke all on power_kids.family_updates from anon,authenticated;
grant insert,select,delete on power_kids.family_updates to authenticated;
create policy family_updates_submit on power_kids.family_updates for insert to authenticated with check(
  guardian_id=auth.uid() and power_kids.owns_child(child_id)
  and exists(select 1 from power_kids.profiles where id=auth.uid() and role='parent')
);
create policy family_updates_read on power_kids.family_updates for select to authenticated using(
  (guardian_id=auth.uid() and power_kids.owns_child(child_id)) or power_kids.teaches_child(child_id)
);
create policy family_updates_remove on power_kids.family_updates for delete to authenticated using(guardian_id=auth.uid() and power_kids.owns_child(child_id));

-- Source: 005_voice_quota.sql
-- No text/audio stored. Only service_role can reserve quota; callers cannot reset it.
create table power_kids.voice_usage (
  scope text primary key,
  window_start timestamptz not null,
  requests integer not null default 0 check(requests >= 0),
  usage_day date not null,
  characters integer not null default 0 check(characters >= 0)
);
alter table power_kids.voice_usage enable row level security;
revoke all on power_kids.voice_usage from public, anon, authenticated;

create function power_kids.consume_voice_quota(p_user uuid, p_characters integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  now_time timestamptz := clock_timestamp();
  today date := (now_time at time zone 'UTC')::date;
  user_scope text := 'user:' || p_user::text;
  item power_kids.voice_usage%rowtype;
begin
  if p_user is null or p_characters is null or p_characters < 1 or p_characters > 1800 then return false; end if;
  -- Consistent lock order: shared counter first, then account counter.
  insert into power_kids.voice_usage(scope,window_start,usage_day)
    values('global',now_time,today) on conflict do nothing;
  perform 1 from power_kids.voice_usage where scope='global' for update;
  insert into power_kids.voice_usage(scope,window_start,usage_day)
    values(user_scope,now_time,today) on conflict do nothing;
  perform 1 from power_kids.voice_usage where scope=user_scope for update;
  update power_kids.voice_usage set characters=0,usage_day=today where scope in ('global',user_scope) and usage_day<>today;
  update power_kids.voice_usage set requests=0,window_start=now_time where scope in ('global',user_scope) and window_start<=now_time-interval '1 minute';
  for item in select * from power_kids.voice_usage where scope in ('global',user_scope) loop
    if item.scope='global' and (item.characters+p_characters>500000 or item.requests>=120) then return false; end if;
    if item.scope=user_scope and (item.characters+p_characters>50000 or item.requests>=30) then return false; end if;
  end loop;
  update power_kids.voice_usage set characters=characters+p_characters,requests=requests+1 where scope in ('global',user_scope);
  return true;
end;
$$;
revoke all on function power_kids.consume_voice_quota(uuid,integer) from public,anon,authenticated;
grant execute on function power_kids.consume_voice_quota(uuid,integer) to service_role;

-- Source: 006_child_accounts.sql
-- Independent child Auth identities. Apply after 001..005; no remote execution by the app.
alter table power_kids.profiles drop constraint profiles_role_check;
alter table power_kids.profiles add constraint profiles_role_check check(role in ('parent','teacher','child'));
create or replace function power_kids.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into power_kids.profiles(id,name,role) values(new.id,coalesce(new.raw_user_meta_data->>'name',''),
    case when new.raw_app_meta_data->>'powerkids_child'='true' then 'child' else 'parent' end);
  return new;
end; $$;

create table power_kids.child_accounts(
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null unique references power_kids.children on delete cascade,
  guardian_id uuid not null references power_kids.profiles,
  username text not null unique check(username ~ '^[a-z0-9][a-z0-9._]{2,23}$'),
  auth_email text not null unique,
  auth_user_id uuid unique references auth.users on delete cascade,
  state text not null default 'pending' check(state in ('pending','active','blocked','resetting')),
  version integer not null default 1,
  created_at timestamptz not null default now()
);
create table power_kids.child_login_sessions(
  session_id uuid primary key,
  account_id uuid not null references power_kids.child_accounts on delete cascade,
  version integer not null,
  expires_at timestamptz not null default now()+interval '30 days'
);
create index child_login_sessions_account on power_kids.child_login_sessions(account_id);
create table power_kids.child_login_usage(scope text primary key, window_start timestamptz not null, requests integer not null default 0, usage_day date not null, daily_requests integer not null default 0);
alter table power_kids.child_accounts enable row level security;
alter table power_kids.child_login_sessions enable row level security;
alter table power_kids.child_login_usage enable row level security;
revoke all on power_kids.child_accounts,power_kids.child_login_sessions,power_kids.child_login_usage from public,anon,authenticated;
grant select,insert,update,delete on power_kids.child_accounts,power_kids.child_login_sessions,power_kids.child_login_usage to service_role;

create function power_kids.current_child_id() returns uuid language sql stable security definer set search_path='' as $$
 select a.child_id from power_kids.child_accounts a
 join power_kids.child_login_sessions s on s.account_id=a.id and s.version=a.version
 join power_kids.profiles p on p.id=a.auth_user_id and p.role='child'
 join power_kids.children c on c.id=a.child_id and c.guardian_id=a.guardian_id
 where a.auth_user_id=auth.uid() and a.state='active' and s.session_id::text=auth.jwt()->>'session_id' and s.expires_at>now()
 limit 1;
$$;
revoke all on function power_kids.current_child_id() from public,anon;
grant execute on function power_kids.current_child_id() to authenticated,service_role;
create or replace function power_kids.owns_child(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from power_kids.children c join power_kids.profiles p on p.id=c.guardian_id where c.id=cid and c.guardian_id=auth.uid() and p.role='parent');
$$;
drop policy own_profile on power_kids.profiles;
create policy own_profile on power_kids.profiles for select to authenticated using(id=auth.uid() and (role<>'child' or power_kids.current_child_id() is not null));
create policy child_self_read on power_kids.children for select to authenticated using(id=power_kids.current_child_id());
create policy child_enrollment_read on power_kids.enrollments for select to authenticated using(child_id=power_kids.current_child_id());
create policy child_class_read on power_kids.classes for select to authenticated using(exists(select 1 from power_kids.enrollments e where e.class_id=classes.id and e.child_id=power_kids.current_child_id()));
create policy child_published_lessons on power_kids.lesson_plans for select to authenticated using(published_at is not null and exists(select 1 from power_kids.enrollments e where e.class_id=lesson_plans.class_id and e.child_id=power_kids.current_child_id()));
create policy child_progress_read on power_kids.progress for select to authenticated using(child_id=power_kids.current_child_id());
create policy child_progress_create on power_kids.progress for insert to authenticated with check(child_id=power_kids.current_child_id() and exists(select 1 from power_kids.lesson_plans l join power_kids.enrollments e on e.class_id=l.class_id where l.id::text=progress.lesson_id and l.published_at is not null and e.child_id=power_kids.current_child_id()));
create policy child_preferences_self_read on power_kids.child_preferences for select to authenticated using(child_id=power_kids.current_child_id());
-- Preferences are read-only for independent child sessions: cloud voice consent stays with the guardian.
create function power_kids.bind_child_day_guardian() returns trigger language plpgsql security definer set search_path='' as $$
declare cid uuid := power_kids.current_child_id();
begin
 if cid is not null then
   if new.child_id<>cid then raise exception 'Criança não autorizada'; end if;
   select guardian_id into new.guardian_id from power_kids.children where id=cid;
 end if;
 return new;
end; $$;
create trigger bind_child_day_guardian before insert on power_kids.child_day_reports for each row execute function power_kids.bind_child_day_guardian();
create policy child_own_day_submit on power_kids.child_day_reports for insert to authenticated with check(child_id=power_kids.current_child_id() and exists(select 1 from power_kids.enrollments e where e.child_id=child_day_reports.child_id));
-- Still no child/parent SELECT policy for child_day_reports; only authorized teachers read them.

create function power_kids.child_access_info(p_child uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not power_kids.owns_child(p_child) then raise exception 'Acesso não autorizado'; end if;
 select jsonb_build_object('username',username,'state',state,'created_at',created_at) into result from power_kids.child_accounts where child_id=p_child;
 return result;
end; $$;
revoke all on function power_kids.child_access_info(uuid) from public,anon;
grant execute on function power_kids.child_access_info(uuid) to authenticated;

create function power_kids.activate_child_account(p_account uuid,p_auth_user uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from auth.users u join power_kids.profiles p on p.id=u.id where u.id=p_auth_user and p.role='child' and u.raw_app_meta_data->>'powerkids_child'='true') then return false; end if;
 update power_kids.child_accounts a set auth_user_id=p_auth_user,state='active'
 where a.id=p_account and a.state='pending' and exists(select 1 from power_kids.children c join power_kids.profiles p on p.id=c.guardian_id where c.id=a.child_id and c.guardian_id=a.guardian_id and p.role='parent');
 return found;
end; $$;
create function power_kids.register_child_session(p_account uuid,p_session uuid,p_version integer) returns boolean language plpgsql security definer set search_path='' as $$
declare item power_kids.child_accounts%rowtype;
begin
 select * into item from power_kids.child_accounts where id=p_account for update;
 if not found or item.state<>'active' or item.version<>p_version then return false; end if;
 insert into power_kids.child_login_sessions(session_id,account_id,version) values(p_session,p_account,p_version) on conflict(session_id) do nothing;
 delete from power_kids.child_login_sessions where account_id=p_account and expires_at<=now();
 return exists(select 1 from power_kids.child_login_sessions where session_id=p_session and account_id=p_account and version=p_version);
end; $$;
create function power_kids.logout_child_session() returns void language sql security definer set search_path='' as $$
 delete from power_kids.child_login_sessions s using power_kids.child_accounts a where s.account_id=a.id and a.auth_user_id=auth.uid() and s.session_id::text=auth.jwt()->>'session_id';
$$;
revoke all on function power_kids.logout_child_session() from public,anon;
grant execute on function power_kids.logout_child_session() to authenticated;
-- Invalidate sessions before password changes. Concurrent resets/blocks cannot re-enable stale credentials.
create function power_kids.change_child_access(p_guardian uuid,p_child uuid,p_action text,p_version integer default null,p_target text default null,p_auth_user uuid default null,p_email text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare item power_kids.child_accounts%rowtype; previous text;
begin
 if not exists(select 1 from power_kids.children c join power_kids.profiles p on p.id=c.guardian_id where c.id=p_child and c.guardian_id=p_guardian and p.role='parent') then raise exception 'Acesso não autorizado'; end if;
 select * into item from power_kids.child_accounts where child_id=p_child and guardian_id=p_guardian for update;
 if not found or item.state='pending' then raise exception 'Acesso não disponível'; end if;
 previous := item.state;
 if p_action='finish_reset' then
   if item.version<>p_version or item.state<>'resetting' or p_target not in ('active','blocked') then raise exception 'Acesso alterado durante a operação'; end if;
   if not exists(select 1 from auth.users u join power_kids.profiles p on p.id=u.id where u.id=p_auth_user and p.role='child' and u.email=p_email and u.raw_app_meta_data->>'powerkids_child'='true') then raise exception 'Identidade infantil inválida'; end if;
   update power_kids.child_accounts set state=p_target,auth_user_id=p_auth_user,auth_email=p_email where id=item.id returning * into item;
 else
   if p_action not in ('block','enable','disconnect','reset') then raise exception 'Operação inválida'; end if;
   if p_action='enable' and item.state='resetting' then raise exception 'Conclua a redefinição primeiro'; end if;
   update power_kids.child_accounts set version=version+1,state=case p_action when 'block' then 'blocked' when 'enable' then 'active' when 'reset' then 'resetting' else state end where id=item.id returning * into item;
   delete from power_kids.child_login_sessions where account_id=item.id;
 end if;
 return jsonb_build_object('auth_user_id',item.auth_user_id,'version',item.version,'previous',previous,'state',item.state);
end; $$;

create function power_kids.consume_child_login_quota(p_name_hash text,p_ip_hash text) returns boolean language plpgsql security definer set search_path='' as $$
declare t timestamptz:=clock_timestamp(); today date:=(t at time zone 'UTC')::date; item power_kids.child_login_usage%rowtype; name_scope text:='name:'||p_name_hash; ip_scope text:='ip:'||p_ip_hash;
begin
 if p_name_hash is null or p_ip_hash is null or p_name_hash !~ '^[a-f0-9]{64}$' or p_ip_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 insert into power_kids.child_login_usage(scope,window_start,usage_day) values('global',t,today) on conflict do nothing;
 perform 1 from power_kids.child_login_usage where scope='global' for update;
 update power_kids.child_login_usage set requests=0,window_start=t where scope='global' and window_start<=t-interval '1 minute';
 update power_kids.child_login_usage set daily_requests=0,usage_day=today where scope='global' and usage_day<>today;
 if exists(select 1 from power_kids.child_login_usage where scope='global' and (requests>=120 or daily_requests>=5000)) then return false; end if;
 insert into power_kids.child_login_usage(scope,window_start,usage_day) values(name_scope,t,today),(ip_scope,t,today) on conflict do nothing;
 update power_kids.child_login_usage set requests=0,window_start=t where scope in(name_scope,ip_scope) and window_start<=t-interval '1 minute';
 update power_kids.child_login_usage set daily_requests=0,usage_day=today where scope in(name_scope,ip_scope) and usage_day<>today;
 for item in select * from power_kids.child_login_usage where scope in(name_scope,ip_scope) loop
   if item.scope=name_scope and (item.requests>=5 or item.daily_requests>=100) then return false; end if;
   if item.scope=ip_scope and (item.requests>=20 or item.daily_requests>=500) then return false; end if;
 end loop;
 update power_kids.child_login_usage set requests=requests+1,daily_requests=daily_requests+1 where scope in('global',name_scope,ip_scope);
 -- Keep hashed login-attempt metadata bounded in time.
 delete from power_kids.child_login_usage where usage_day<today-2 and scope<>'global';
 return true;
end; $$;
revoke all on function power_kids.activate_child_account(uuid,uuid),power_kids.register_child_session(uuid,uuid,integer),power_kids.change_child_access(uuid,uuid,text,integer,text,uuid,text),power_kids.consume_child_login_quota(text,text) from public,anon,authenticated;
grant execute on function power_kids.activate_child_account(uuid,uuid),power_kids.register_child_session(uuid,uuid,integer),power_kids.change_child_access(uuid,uuid,text,integer,text,uuid,text),power_kids.consume_child_login_quota(text,text) to service_role;


-- Explicit least-privilege API grants for the dedicated schema.
revoke all on all tables in schema power_kids from anon, authenticated;
grant select on power_kids.profiles, power_kids.institutions, power_kids.classes, power_kids.enrollments to authenticated;
grant select,insert,update,delete on power_kids.children,power_kids.lesson_plans to authenticated;
grant select,insert on power_kids.progress,power_kids.observations,power_kids.child_day_reports to authenticated;
grant select,insert,update on power_kids.child_preferences,power_kids.attendance to authenticated;
grant select,insert,delete on power_kids.school_reports,power_kids.family_updates to authenticated;
grant update(status) on power_kids.school_reports to authenticated;
grant all on all tables in schema power_kids to service_role;
revoke all on all functions in schema power_kids from public,anon,authenticated;
grant execute on function power_kids.owns_child(uuid),power_kids.teaches_child(uuid),power_kids.teaches_class(uuid),power_kids.current_child_id(),power_kids.child_access_info(uuid),power_kids.logout_child_session() to authenticated;
grant execute on all functions in schema power_kids to service_role;
-- Anonymous REST readers have no table privileges; RLS restricts authenticated access.
