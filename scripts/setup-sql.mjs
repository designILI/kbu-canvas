// Joins every migration, in order, into supabase/setup.sql: the one file pasted into Supabase's SQL Editor.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = new URL("../supabase/migrations/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const head = "-- KBU Canvas: the whole database in one file (made by scripts/setup-sql.mjs from supabase/migrations).\n-- Paste all of it into Supabase → SQL Editor → Run. Safe to run again after an update.\n\n" +
  "-- Guard: KBU Canvas has its own Supabase project. Refuse to run in any other app's database\n" +
  "-- (for example the Khelum Go tournament app, which has a 'tournaments' table).\n" +
  "do $guard$ begin\n" +
  "  if to_regclass('public.tournaments') is not null or to_regclass('public.matches') is not null then\n" +
  "    raise exception 'STOP: this database belongs to another app (it has tournament tables). Open the kbu-canvas project in Supabase and run this there.';\n" +
  "  end if;\n" +
  "end $guard$;\n\n";
writeFileSync(new URL("../supabase/setup.sql", import.meta.url), head + files.map((f) => `-- ===== ${f} =====\n` + readFileSync(new URL(f, dir), "utf8")).join("\n"));
console.log("supabase/setup.sql from", files.join(", "));
