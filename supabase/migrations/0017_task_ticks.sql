-- 0017: the onboarding checklist is saved per student (28 Dec 2026). Until now a student's ticks stayed on their
-- device and everyone saw the same sample ticks. One row = one tick. `office` says whose tick it is: a student adds
-- and removes only their own (office = false); the programme office ticks its tasks for a student (office = true).
-- The app counts an office task as done only from an office tick, so a student can never tick one themselves.
create table if not exists public.task_ticks (
  student_id uuid not null references auth.users(id) on delete cascade,
  task_id    text not null check (task_id ~ '^[a-z0-9-]{1,40}$'),
  office     boolean not null default false,
  ticked_at  timestamptz not null default now(),
  ticked_by  uuid default auth.uid() references auth.users(id) on delete set null,
  primary key (student_id, task_id, office)
);
alter table public.task_ticks enable row level security;

create or replace function public.is_batch_student(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (p = auth.uid() or public.is_admin()) and exists (select 1 from public.batch_students where user_id = p)
$$;

drop policy if exists "task_ticks: read" on public.task_ticks;
create policy "task_ticks: read" on public.task_ticks for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists "task_ticks: tick" on public.task_ticks;
create policy "task_ticks: tick" on public.task_ticks for insert to authenticated
  with check (ticked_by = auth.uid() and public.is_batch_student(student_id)
              and ((office and public.is_admin()) or (not office and student_id = auth.uid())));
drop policy if exists "task_ticks: untick" on public.task_ticks;
create policy "task_ticks: untick" on public.task_ticks for delete to authenticated
  using ((office and public.is_admin()) or (not office and student_id = auth.uid()));
revoke all on public.task_ticks from anon, authenticated;
grant select, delete on public.task_ticks to authenticated;
grant insert (student_id, task_id, office) on public.task_ticks to authenticated;

-- The office's page: every student of a batch who has signed in, with their own ticks and the office's.
create or replace function public.office_checklist(p_batch text)
returns table (user_id uuid, full_name text, email text, mine text[], office text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the Admin can see everyone''s checklist.'; end if;
  return query
    select b.user_id, p.full_name, p.email,
      coalesce((select array_agg(t.task_id) from public.task_ticks t where t.student_id = b.user_id and not t.office), '{}'),
      coalesce((select array_agg(t.task_id) from public.task_ticks t where t.student_id = b.user_id and t.office), '{}')
    from public.batch_students b join public.profiles p on p.id = b.user_id
    where b.batch_id = p_batch
    order by lower(p.full_name), p.email;
end $$;
revoke execute on function public.is_batch_student(uuid), public.office_checklist(text) from public, anon;
grant execute on function public.is_batch_student(uuid), public.office_checklist(text) to authenticated;
