// Checks that "today" moves on the live site: course status (Coming up → Now → Finished) and the welcome card's big
// number follow the date. Run: npm run test:dates
import assert from "node:assert/strict";
import { SAMPLE_TODAY, dataFor } from "../lib/mock/data";

const at = (day: string) => `${day}T10:00:00+05:30`;
const status = (who: "b1" | "b2", day: string) => Object.fromEntries(dataFor(who, at(day)).courses.map((c) => [c.id, c.status]));
let n = 0;
const ok = (cond: boolean, what: string) => {
  assert.ok(cond, what);
  n++;
};

// The prototype's own day gives exactly the statuses written in the sample data.
const b1Sample = status("b1", SAMPLE_TODAY.slice(0, 10));
ok(b1Sample["b1-endterm"] === "current" && b1Sample["b1-jterm"] === "upcoming" && b1Sample["b1-course-1"] === "past", "Batch 1 on the sample day");
const b2Sample = status("b2", SAMPLE_TODAY.slice(0, 10));
ok(b2Sample["mel-onboarding"] === "current" && b2Sample["course-1"] === "upcoming" && b2Sample.journal === "upcoming", "Batch 2 on the sample day");
ok(dataFor("b2", SAMPLE_TODAY).highlight.value === "51", "51 days until Orientation on 7 Dec");

// Later days.
ok(status("b1", "2026-12-28")["b1-endterm"] === "past", "End Term is finished after 27 Dec");
ok(status("b1", "2027-01-04")["b1-jterm"] === "current", "J Term opens on 4 Jan");
ok(status("b1", "2027-02-01")["b1-jterm"] === "past", "and is finished in February");
ok(status("b2", "2027-02-08")["course-1"] === "current", "Batch 2's Term 1 course opens on 8 Feb");
ok(status("b2", "2027-03-22")["course-1"] === "past", "and is finished after Term 1");
ok(status("b2", "2027-01-27").journal === "current", "the journal opens at orientation");
ok(dataFor("b2", at("2026-12-08")).highlight.value === "50", "the countdown moves by a day");
ok(dataFor("b2", at("2027-01-29")).highlight.label.startsWith("Orientation"), "during orientation the card says Orientation");
ok(dataFor("b1", at("2027-01-10")).highlight.label.startsWith("J Term"), "Batch 1 in January: J Term");
ok(dataFor("b1", at("2027-02-03")).highlight.label.startsWith("days until Term 1"), "between terms: days until the next one");
console.log(`dates: ${n} checks pass`);
