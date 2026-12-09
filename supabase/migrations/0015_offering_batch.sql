-- 0015: "More learning" offerings only for one batch (9 Dec 2026). The programme office can set an offering to
-- "Only Batch 1" or "Only Batch 2" (only_batch); everyone still sees it, but only that batch can say they're
-- interested. Empty = everyone. The sample "Leadership Project Lab" (for Batch 1, Year 2) is set once, when the
-- column is first added; running setup.sql again never changes what the office chose.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'learning_offerings' and column_name = 'only_batch') then
    alter table public.learning_offerings add column only_batch text references public.batches(id) on delete set null;
    update public.learning_offerings set only_batch = 'b1' where id = 'il-leadership-lab' and exists (select 1 from public.batches where id = 'b1');
  end if;
end $$;

-- Interest only in open offerings, and, for a one-batch offering, only from students of that batch.
drop policy if exists "learning_interests: own" on public.learning_interests;
create policy "learning_interests: own" on public.learning_interests for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (
    select 1 from public.learning_offerings o
    where o.id = offering_id and o.status = 'open'
      and (o.only_batch is null or exists (select 1 from public.batch_students b where b.batch_id = o.only_batch and b.user_id = auth.uid()))));
