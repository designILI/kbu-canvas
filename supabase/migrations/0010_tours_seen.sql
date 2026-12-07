-- 0010: the first-time tour shows once per account, not once per device (7 Dec 2026).
-- profiles.tours_seen lists the tours this person has seen ('student', 'teaching').
alter table public.profiles add column if not exists tours_seen text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_tours_seen_check;
alter table public.profiles add constraint profiles_tours_seen_check check (cardinality(tours_seen) <= 20);

create or replace function public.mark_tour_seen(p_tour text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if p_tour is null or p_tour !~ '^[a-z]{1,20}$' then raise exception 'Unknown tour.'; end if;
  update public.profiles set tours_seen = array_append(tours_seen, p_tour)
  where id = auth.uid() and not (p_tour = any (tours_seen));
end $$;
revoke execute on function public.mark_tour_seen(text) from public, anon;
grant execute on function public.mark_tour_seen(text) to authenticated;
