-- 0014: the Feedback button (9 Dec 2026). Anyone signed in can send a Problem, an Idea or a Question: a short message,
-- the page and device (added by the site), and an optional screenshot. People see only their own; the programme
-- office (Admin) reads everything on one page (/admin/feedback) and marks each one Seen or Done.

create table if not exists public.feedback (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind            text not null check (kind in ('problem', 'idea', 'question')),
  message         text not null check (length(btrim(message)) between 1 and 2000),
  page            text not null default '' check (length(page) <= 300),
  device          text not null default '' check (length(device) <= 300),
  screenshot_path text check (screenshot_path is null or (length(screenshot_path) <= 300 and screenshot_path like (user_id::text || '/%'))),
  status          text not null default 'new' check (status in ('new', 'seen', 'done')),
  created_at      timestamptz not null default now()
);
create index if not exists feedback_created_idx on public.feedback (created_at desc);
alter table public.feedback enable row level security;

drop policy if exists "feedback: send own" on public.feedback;
create policy "feedback: send own" on public.feedback for insert to authenticated
  with check (user_id = auth.uid() and status = 'new');
drop policy if exists "feedback: read own or office" on public.feedback;
create policy "feedback: read own or office" on public.feedback for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "feedback: office marks" on public.feedback;
create policy "feedback: office marks" on public.feedback for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "feedback: office removes" on public.feedback;
create policy "feedback: office removes" on public.feedback for delete to authenticated using (public.is_admin());

revoke all on public.feedback from anon, authenticated;
grant select, insert, delete on public.feedback to authenticated;
grant update (status) on public.feedback to authenticated;

-- For the programme office: every message with the sender's name and email, newest first.
create or replace function public.feedback_list()
returns table (id uuid, kind text, message text, page text, device text, screenshot_path text, status text,
               created_at timestamptz, full_name text, email text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the programme office can read all feedback.'; end if;
  return query
    select f.id, f.kind, f.message, f.page, f.device, f.screenshot_path, f.status, f.created_at,
           coalesce(nullif(p.full_name, ''), split_part(coalesce(p.email, ''), '@', 1)), coalesce(p.email, '')
    from public.feedback f left join public.profiles p on p.id = f.user_id
    order by f.created_at desc;
end $$;
revoke all on function public.feedback_list() from public, anon;
grant execute on function public.feedback_list() to authenticated;

-- Screenshots: a private folder, <user id>/<file>. The sender uploads their own; only they and the office can open them.
do $$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('feedback', 'feedback', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  drop policy if exists "feedback files: upload own" on storage.objects;
  create policy "feedback files: upload own" on storage.objects for insert to authenticated with check (
    bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);
  drop policy if exists "feedback files: read" on storage.objects;
  create policy "feedback files: read" on storage.objects for select to authenticated using (
    bucket_id = 'feedback' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
  drop policy if exists "feedback files: office removes" on storage.objects;
  create policy "feedback files: office removes" on storage.objects for delete to authenticated using (
    bucket_id = 'feedback' and public.is_admin());
end $$;
