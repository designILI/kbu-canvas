-- 0006: hand-in times from the database's clock, and course materials the teaching team can keep hidden (7 Dec 2026).

-- 1. The time a piece of work was handed in is always the database's own clock, never the student's device:
--    a wrong or changed phone clock can't make late work look on time.
create or replace function public.handins_stamp_time() returns trigger
language plpgsql set search_path = public as $$
begin
  new.handed_in_at := now();
  return new;
end $$;
drop trigger if exists handins_stamp_time on public.handins;
create trigger handins_stamp_time before insert or update of file_path, file_name, size, handed_in_at on public.handins
  for each row execute function public.handins_stamp_time();

-- 2. Course materials: slides, handouts, links. The teaching team adds them and chooses who sees them:
--      hidden   (shown = false, show_from = null)   only the teaching team sees it
--      shown    (shown = true)                      students see it now
--      from     (shown = false, show_from = time)   students see it from that date and time
create table if not exists public.course_materials (
  id          uuid primary key default gen_random_uuid(),
  course_id   text not null references public.courses(id) on delete cascade,
  title       text not null check (char_length(trim(title)) between 1 and 200),
  note        text not null default '' check (char_length(note) <= 1000),
  file_path   text check (file_path is null or char_length(file_path) <= 300),  -- private bucket 'course-files': <course>/materials/<file>
  file_name   text check (file_name is null or char_length(file_name) <= 200),
  size        bigint,
  link        text check (link is null or (char_length(link) <= 500 and link ~* '^https?://')),
  shown       boolean not null default false,
  show_from   timestamptz,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (file_path is not null or link is not null)
);
create index if not exists course_materials_course on public.course_materials (course_id);
alter table public.course_materials enable row level security;

-- Can students see this material now?
create or replace function public.material_open(shown boolean, show_from timestamptz) returns boolean
language sql stable set search_path = public as $$
  select shown or (show_from is not null and show_from <= now())
$$;

drop policy if exists "materials: read" on public.course_materials;
create policy "materials: read" on public.course_materials for select to authenticated using (
  public.is_course_staff(course_id) or (public.can_see_course(course_id) and public.material_open(shown, show_from)));
drop policy if exists "materials: add" on public.course_materials;
create policy "materials: add" on public.course_materials for insert to authenticated with check (public.is_course_staff(course_id));
drop policy if exists "materials: change" on public.course_materials;
create policy "materials: change" on public.course_materials for update to authenticated
  using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id));
drop policy if exists "materials: remove" on public.course_materials;
create policy "materials: remove" on public.course_materials for delete to authenticated using (public.is_course_staff(course_id));
grant select, insert, update, delete on public.course_materials to authenticated;
revoke all on function public.material_open(boolean, timestamptz) from public;
grant execute on function public.material_open(boolean, timestamptz) to authenticated;

create or replace function public.materials_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists materials_touch on public.course_materials;
create trigger materials_touch before update on public.course_materials for each row execute function public.materials_touch();

-- 3. Files of hidden materials stay locked: in course-files, anything under <course>/materials/ opens for a student
--    only while its material is shown. (Readings, at <course>/<file>, work as before.)
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  drop policy if exists "course files: read" on storage.objects;
  create policy "course files: read" on storage.objects for select to authenticated using (
    bucket_id = 'course-files' and public.can_see_course((storage.foldername(name))[1]) and (
      (storage.foldername(name))[2] is distinct from 'materials'
      or public.is_course_staff((storage.foldername(name))[1])
      or exists (select 1 from public.course_materials m
                 where m.file_path = name and public.material_open(m.shown, m.show_from))));
end $$;
