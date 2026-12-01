-- Boletins escolares enviados pelos responsáveis. Execute após 001 e 002.
-- O bucket é exclusivo desta funcionalidade e permanece privado.
create table public.school_reports (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  guardian_id uuid not null references public.profiles,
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
create index school_reports_child_date on public.school_reports(child_id,created_at desc);
alter table public.school_reports enable row level security;
revoke all on public.school_reports from anon;
grant select,insert,delete on public.school_reports to authenticated;
revoke update on public.school_reports from authenticated;
grant update(status) on public.school_reports to authenticated;
create policy school_report_read on public.school_reports for select to authenticated using (
  (guardian_id=auth.uid() and public.owns_child(child_id)) or (status='ready' and public.teaches_child(child_id))
);
create policy school_report_create on public.school_reports for insert to authenticated with check (
  guardian_id=auth.uid() and public.owns_child(child_id) and status='pending'
);
create policy school_report_finish on public.school_reports for update to authenticated
using (guardian_id=auth.uid() and public.owns_child(child_id) and status='pending')
with check (guardian_id=auth.uid() and public.owns_child(child_id) and status='ready' and
  exists(select 1 from storage.objects o where o.bucket_id='school-reports' and o.name=object_path)
);
-- Exclua primeiro o objeto para não abandonar arquivos sem metadados.
create policy school_report_delete on public.school_reports for delete to authenticated using (
  guardian_id=auth.uid() and public.owns_child(child_id) and not exists(
    select 1 from storage.objects o where o.bucket_id='school-reports' and o.name=object_path
  )
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('school-reports','school-reports',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
create policy school_file_read on storage.objects for select to authenticated using (
  bucket_id='school-reports' and exists(
    select 1 from public.school_reports r where r.object_path=name and (
      (r.guardian_id=auth.uid() and public.owns_child(r.child_id)) or (r.status='ready' and public.teaches_child(r.child_id))
    )
  )
);
create policy school_file_create on storage.objects for insert to authenticated with check (
  bucket_id='school-reports' and exists(
    select 1 from public.school_reports r where r.object_path=name and r.status='pending'
      and r.guardian_id=auth.uid() and public.owns_child(r.child_id)
  )
);
create policy school_file_delete on storage.objects for delete to authenticated using (
  bucket_id='school-reports' and exists(
    select 1 from public.school_reports r where r.object_path=name and r.guardian_id=auth.uid() and public.owns_child(r.child_id)
  )
);
-- Não há UPDATE de objetos: substituições são novos envios.
-- Exclusão de conta/criança também deve remover seus arquivos privados antes dos dados.
