-- 0005: course pictures and teaching-team profiles (7 Dec 2026).
-- The teaching team (Instructor, TA) can change a course's card picture and its landing-page banner (kept in
-- course_edits.edits.images), and the photo and short bio of the people who teach the course.
-- A photo and bio belong to the person: a TA on two courses has one profile, shown in both.
-- Who may change someone's profile: that person, anyone on the same course's teaching team, or the Admin.

alter table public.profiles add column if not exists photo_path text;
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles drop constraint if exists profiles_photo_path_check;
alter table public.profiles add constraint profiles_photo_path_check check (photo_path is null or char_length(photo_path) <= 300);
alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add constraint profiles_bio_check check (char_length(bio) <= 700);

-- p is a user id as text (storage paths are text); a wrong value is simply "no".
create or replace function public.can_edit_profile(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    p = auth.uid()::text
    or public.is_admin()
    or exists (select 1 from public.course_staff a join public.course_staff b on b.course_id = a.course_id
               where a.user_id = auth.uid() and b.user_id::text = p))
$$;

-- The people who teach a course, for anyone who can see the course (students, audit students, staff, Admin).
drop function if exists public.course_team(text);
create function public.course_team(c text)
returns table (user_id uuid, full_name text, email text, role text, photo_path text, bio text, can_edit boolean)
language sql stable security definer set search_path = public as $$
  select s.user_id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)),
         case when public.is_course_staff(c) then p.email else '' end,
         s.role, p.photo_path, coalesce(p.bio, ''), public.can_edit_profile(s.user_id::text)
  from public.course_staff s join public.profiles p on p.id = s.user_id
  where s.course_id = c and public.can_see_course(c)
  order by case s.role when 'instructor' then 0 else 1 end, p.full_name
$$;

-- Save a teaching-team member's name, bio and photo. Leave p_name null to keep the name.
create or replace function public.save_profile(p_user uuid, p_name text, p_bio text, p_photo text) returns void
language plpgsql security definer set search_path = public as $$
declare b text := trim(coalesce(p_bio, '')); n text := trim(coalesce(p_name, ''));
begin
  if not public.can_edit_profile(p_user::text) then
    raise exception 'Only this person, someone who teaches with them, or the Admin can change this profile.';
  end if;
  if char_length(b) > 700 then raise exception 'Please keep the bio to about 5 lines (700 characters at most).'; end if;
  if p_photo is not null and p_photo not like 'person/' || p_user::text || '/%' then
    raise exception 'That photo does not belong to this person.';
  end if;
  if p_name is not null and (n = '' or char_length(n) > 120) then raise exception 'Please enter a name (up to 120 characters).'; end if;
  update public.profiles set bio = b, photo_path = p_photo, full_name = case when p_name is null then full_name else n end
  where id = p_user;
end $$;

revoke all on function public.can_edit_profile(text), public.course_team(text), public.save_profile(uuid, text, text, text) from public;
grant execute on function public.can_edit_profile(text), public.course_team(text), public.save_profile(uuid, text, text, text) to authenticated;

-- Pictures: one public bucket, 5 MB per file, images only. Public because the site is sign-in only and these are
-- course pictures and staff photos meant to be seen; file names are random. Paths:
--   course/<course id>/<file>   (card picture, banner)          by the course's teaching team or the Admin
--   person/<user id>/<file>     (teaching-team photos)          by that person, co-teachers or the Admin
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('kbu-media', 'kbu-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  drop policy if exists "kbu-media: add" on storage.objects;
  create policy "kbu-media: add" on storage.objects for insert to authenticated with check (
    bucket_id = 'kbu-media' and (
      ((storage.foldername(name))[1] = 'course' and public.is_course_staff((storage.foldername(name))[2]))
      or ((storage.foldername(name))[1] = 'person' and public.can_edit_profile((storage.foldername(name))[2]))));
  drop policy if exists "kbu-media: remove" on storage.objects;
  create policy "kbu-media: remove" on storage.objects for delete to authenticated using (
    bucket_id = 'kbu-media' and (
      ((storage.foldername(name))[1] = 'course' and public.is_course_staff((storage.foldername(name))[2]))
      or ((storage.foldername(name))[1] = 'person' and public.can_edit_profile((storage.foldername(name))[2]))));
  -- Deleting needs the row to be visible to the person deleting it.
  drop policy if exists "kbu-media: see own uploads" on storage.objects;
  create policy "kbu-media: see own uploads" on storage.objects for select to authenticated using (
    bucket_id = 'kbu-media' and (
      ((storage.foldername(name))[1] = 'course' and public.is_course_staff((storage.foldername(name))[2]))
      or ((storage.foldername(name))[1] = 'person' and public.can_edit_profile((storage.foldername(name))[2]))));
end $$;
