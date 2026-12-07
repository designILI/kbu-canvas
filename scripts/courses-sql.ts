// Writes supabase/migrations/0002_courses.sql from the course lists in lib/mock/data.ts,
// so the database knows every course and its batch. Run after adding a course: npm run courses-sql
import { writeFileSync } from "node:fs";
import { allCourses } from "../lib/mock/data";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const batches = [...new Set(allCourses().map((r) => r.batch))].sort();
const bid = (b: string) => "b" + b.replace(/\D/g, "");
const lines = [
  "-- Every batch and course the app knows about (made by scripts/courses-sql.ts; don't edit by hand).",
  "-- Safe to run again: it adds new ones and updates names; it never deletes.",
  `insert into public.batches (id, name) values\n  ${batches.map((b) => `(${q(bid(b))}, ${q(b)})`).join(",\n  ")}\non conflict (id) do update set name = excluded.name;`,
  "",
  `insert into public.courses (id, batch_id, code, title) values\n  ${allCourses()
    .map(({ course, batch }) => `(${q(course.id)}, ${q(bid(batch))}, ${q(course.code)}, ${q(course.title)})`)
    .join(",\n  ")}\non conflict (id) do update set batch_id = excluded.batch_id, code = excluded.code, title = excluded.title;`,
  "",
];
writeFileSync(new URL("../supabase/migrations/0002_courses.sql", import.meta.url), lines.join("\n"));
console.log(`supabase/migrations/0002_courses.sql: ${batches.length} batches, ${allCourses().length} courses`);
