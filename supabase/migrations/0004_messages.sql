-- =====================================================================
-- Messages from the teaching team (owner, 7 Dec 2026). Safe to run again.
-- An Instructor or TA writes to the whole class or to chosen people. "Whole class" includes the
-- course's audit students unless the sender leaves them out. Each person sees only messages sent to them.
-- The app also emails them once an email sender is set up (Vercel: RESEND_API_KEY + EMAIL_FROM).
-- =====================================================================

create table if not exists public.course_messages (
  id               uuid primary key default gen_random_uuid(),
  course_id        text not null references public.courses(id) on delete cascade,
  sender_id        uuid references auth.users(id) on delete set null,
  sender_name      text not null default '',
  sender_role      text not null check (sender_role in ('instructor', 'ta')),
  subject          text not null check (char_length(subject) between 1 and 200),
  body             text not null check (char_length(body) between 1 and 10000),
  to_whole_class   boolean not null,
  include_auditors boolean not null default true,
  sent_at          timestamptz not null default now(),
  emailed_at       timestamptz
);

create table if not exists public.message_recipients (
  message_id uuid not null references public.course_messages(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  read_at    timestamptz,
  primary key (message_id, user_id)
);

alter table public.course_messages enable row level security;
alter table public.message_recipients enable row level security;

create or replace function public.is_message_recipient(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.message_recipients where message_id = m and user_id = auth.uid())
$$;

drop policy if exists "course_messages: read" on public.course_messages;
create policy "course_messages: read" on public.course_messages for select to authenticated
  using (public.is_course_staff(course_id) or public.is_message_recipient(id));
drop policy if exists "message_recipients: read" on public.message_recipients;
create policy "message_recipients: read" on public.message_recipients for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.course_messages m where m.id = message_id and public.is_course_staff(m.course_id)));

revoke all on public.course_messages, public.message_recipients from anon, authenticated;
grant select on public.course_messages, public.message_recipients to authenticated;

-- Send a message. p_to = null: the whole class (students of the batch, and audit students unless
-- p_include_auditors is false). Otherwise only those people, who must be in the course.
create or replace function public.send_course_message(c text, p_subject text, p_body text, p_to uuid[], p_include_auditors boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  role text := public.staff_role(c);
  m uuid;
  everyone uuid[];
begin
  if role is null then raise exception 'Only the Instructor or a TA of this course can message its students.'; end if;
  if coalesce(trim(p_subject), '') = '' then raise exception 'Please add a subject.'; end if;
  if coalesce(trim(p_body), '') = '' then raise exception 'Please write a message.'; end if;
  if p_to is not null and cardinality(p_to) = 0 then raise exception 'Choose at least one person.'; end if;

  -- Everyone who can receive it: the batch's students, and audit students unless left out of a whole-class message.
  select array_agg(distinct u) into everyone from (
    select b.user_id as u from public.courses k join public.batch_students b on b.batch_id = k.batch_id where k.id = c
    union
    select a.user_id from public.course_auditors a where a.course_id = c and (p_to is not null or coalesce(p_include_auditors, true))) x;
  everyone := coalesce(everyone, '{}');
  if p_to is not null then
    if exists (select 1 from unnest(p_to) t(u) where not (u = any (everyone))) then
      raise exception 'Some of the people chosen are not in this course.';
    end if;
    everyone := array(select distinct u from unnest(p_to) t(u));
  end if;
  if cardinality(everyone) = 0 then raise exception 'There is no one to send this to yet: nobody in this course has signed in.'; end if;

  insert into public.course_messages (course_id, sender_id, sender_name, sender_role, subject, body, to_whole_class, include_auditors)
    values (c, auth.uid(), coalesce((select full_name from public.profiles where id = auth.uid()), ''), role,
            trim(p_subject), trim(p_body), p_to is null, coalesce(p_include_auditors, true))
    returning id into m;
  insert into public.message_recipients (message_id, user_id) select m, u from unnest(everyone) t(u);
  return m;
end $$;

-- Who a message went to, with emails: for the sender to send the emails, and for the teaching team.
create or replace function public.message_recipient_list(m uuid)
returns table (user_id uuid, full_name text, email text, read_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.course_messages x where x.id = m and public.is_course_staff(x.course_id)) then
    raise exception 'Only the teaching team of this course can see who a message went to.';
  end if;
  return query select r.user_id, p.full_name, p.email, r.read_at
    from public.message_recipients r join public.profiles p on p.id = r.user_id where r.message_id = m order by 2, 3;
end $$;

create or replace function public.mark_message_read(m uuid) returns void
language sql security definer set search_path = public as $$
  update public.message_recipients set read_at = coalesce(read_at, now()) where message_id = m and user_id = auth.uid()
$$;

create or replace function public.mark_message_emailed(m uuid) returns void
language sql security definer set search_path = public as $$
  update public.course_messages set emailed_at = now() where id = m and public.is_course_staff(course_id)
$$;

revoke execute on function public.is_message_recipient(uuid), public.send_course_message(text, text, text, uuid[], boolean),
  public.message_recipient_list(uuid), public.mark_message_read(uuid), public.mark_message_emailed(uuid) from public, anon;
grant execute on function public.is_message_recipient(uuid), public.send_course_message(text, text, text, uuid[], boolean),
  public.message_recipient_list(uuid), public.mark_message_read(uuid), public.mark_message_emailed(uuid) to authenticated;
