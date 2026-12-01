-- Execute após as migrações existentes. O modo Kids utiliza a sessão do responsável.
-- Não use RETURNING/SELECT após inserir em child_day_reports como responsável.
create table public.child_day_reports (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  guardian_id uuid not null references public.profiles,
  mood text check(mood in ('happy','sad','tired','worried')),
  body text not null default '' check(length(body)<=1000),
  created_at timestamptz not null default now(),
  check(mood is not null or length(btrim(body,E' \t\n\r'))>0)
);
create index child_day_reports_history on public.child_day_reports(child_id,created_at desc,id);
alter table public.child_day_reports enable row level security;
revoke all on public.child_day_reports from anon,authenticated;
grant insert,select on public.child_day_reports to authenticated;
create policy child_day_submit on public.child_day_reports for insert to authenticated with check(
  guardian_id=auth.uid() and public.owns_child(child_id)
  and exists(select 1 from public.profiles where id=auth.uid() and role='parent')
  and exists(select 1 from public.enrollments e where e.child_id=child_day_reports.child_id)
);
create policy child_day_teacher_read on public.child_day_reports for select to authenticated using(public.teaches_child(child_id));
-- Não existe política de leitura de relatos infantis para responsáveis.
-- Não existe UPDATE/DELETE de relatos infantis para os perfis do aplicativo.

create table public.family_updates (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  guardian_id uuid not null references public.profiles,
  school_body text not null default '' check(length(school_body)<=2000),
  home_body text not null default '' check(length(home_body)<=2000),
  created_at timestamptz not null default now(),
  check(length(btrim(school_body,E' \t\n\r'))>0 or length(btrim(home_body,E' \t\n\r'))>0)
);
create index family_updates_history on public.family_updates(child_id,created_at desc,id);
alter table public.family_updates enable row level security;
revoke all on public.family_updates from anon,authenticated;
grant insert,select,delete on public.family_updates to authenticated;
create policy family_updates_submit on public.family_updates for insert to authenticated with check(
  guardian_id=auth.uid() and public.owns_child(child_id)
  and exists(select 1 from public.profiles where id=auth.uid() and role='parent')
);
create policy family_updates_read on public.family_updates for select to authenticated using(
  (guardian_id=auth.uid() and public.owns_child(child_id)) or public.teaches_child(child_id)
);
create policy family_updates_remove on public.family_updates for delete to authenticated using(guardian_id=auth.uid() and public.owns_child(child_id));
