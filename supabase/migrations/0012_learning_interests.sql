-- 0012: "More learning at KBU" (7 Dec 2026). The Courses page lists workshops, professional development, integrated
-- learning programmes and independent courses (the list itself is in the code: lib/learning.ts). A signed-in person
-- can mark "I'm interested" on any of them; only they see their own marks, and the programme office (Admin) sees
-- how many people are interested in each, and who.

create table if not exists public.learning_interests (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  offering_id text not null check (offering_id ~ '^[a-z0-9-]{1,60}$'),
  created_at  timestamptz not null default now(),
  primary key (user_id, offering_id)
);
alter table public.learning_interests enable row level security;
drop policy if exists "learning_interests: own" on public.learning_interests;
create policy "learning_interests: own" on public.learning_interests for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.learning_interests from anon, authenticated;
grant select, insert, delete on public.learning_interests to authenticated;

-- For the programme office: who is interested in what (name and email), newest first.
create or replace function public.learning_interest_list()
returns table (offering_id text, user_id uuid, full_name text, email text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the programme office can see who is interested.'; end if;
  return query
    select i.offering_id, i.user_id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)), p.email, i.created_at
    from public.learning_interests i join public.profiles p on p.id = i.user_id
    order by i.offering_id, i.created_at desc;
end $$;
revoke all on function public.learning_interest_list() from public, anon;
grant execute on function public.learning_interest_list() to authenticated;
