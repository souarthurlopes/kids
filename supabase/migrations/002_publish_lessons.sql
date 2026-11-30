-- Aplicar após o esquema inicial. Planejamentos anteriores permanecem como rascunhos.
begin;
alter table public.lesson_plans add column if not exists activity text not null default '';
alter table public.lesson_plans add column if not exists scripture jsonb;
alter table public.lesson_plans add column if not exists published_at timestamptz;
alter table public.lesson_plans add constraint lesson_scripture_object check(scripture is null or jsonb_typeof(scripture)='object');
-- O professor continua sujeito à política plan_access, limitada à sua turma/instituição.
-- Responsáveis só podem ler publicações de turmas onde seus filhos estão matriculados.
create policy published_lessons_for_guardians on public.lesson_plans for select to authenticated
using(published_at is not null and exists(
 select 1 from public.enrollments e where e.class_id=lesson_plans.class_id and public.owns_child(e.child_id)
));
create index if not exists lesson_plans_publications on public.lesson_plans(class_id,published_at desc) where published_at is not null;
commit;
