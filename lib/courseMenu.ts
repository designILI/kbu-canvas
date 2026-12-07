import type { CourseKind } from "./types";

export type MenuItem = { slug: string; label: string };

// Course menus by kind of course (from the HGSE walkthrough, in KBU's words).
// "" = the course home page.
const ONBOARDING: MenuItem[] = [
  { slug: "", label: "Home" },
  { slug: "checklist", label: "Your Checklist" },
  { slug: "onboarding", label: "Onboarding" },
  { slug: "get-to-know-kbu", label: "Get to Know KBU" },
  { slug: "support", label: "Support & Contacts" },
  { slug: "access-barrier", label: "Report an Access Barrier" },
];

const COURSE: MenuItem[] = [
  { slug: "", label: "Home" },
  { slug: "sessions", label: "Sessions" },
  { slug: "syllabus", label: "Syllabus" },
  { slug: "readings", label: "Readings" },
  { slug: "materials", label: "Materials" },
  { slug: "assignments", label: "Assignments" },
  { slug: "grades", label: "Grades" },
  { slug: "teaching-team", label: "Teaching Team" },
  { slug: "people", label: "People" },
];

export function courseMenu(kind: CourseKind): MenuItem[] {
  return kind === "onboarding" ? ONBOARDING : COURSE;
}
