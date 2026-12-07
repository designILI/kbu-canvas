# KBU Canvas: Blueprint (Step 1)

## Programme context (to decide)
| Option | Inspired by | Shape | Words |
|---|---|---|---|
| A. MPP | Harvard Kennedy School | Core + electives, policy memos, client capstone | Core, Elective, Policy Memo, Capstone, Concentration |
| B. MBA | HBS case method | Fixed sections, cases every class, participation-heavy grading | Section, Case, Cold call, Participation |
| C. MS | MIT | Numbered subjects, problem sets, labs, thesis + advisor | Subject, Problem Set, Recitation, Thesis, Advisor |
| D. Mix | All | A setting per programme decides words and grading | Per programme |

## Main navigation
1. **Home**: this week's sessions, deadlines, announcements, onboarding progress.
2. **Onboarding**: checklist, milestones, policies, tech readiness, progress.
3. **Courses**: Current / Upcoming / Past, by term. Inside a course: Overview, Syllabus,
   Sessions (Pre-class / Class / Post-class), Assignments, Grades, Teaching Team, Announcements.
   Past = archived read-only; Upcoming = preview (syllabus only).
4. **Assignments & Grades**: every deliverable with due date, weight, status; standing per course; feedback.
5. **Faculty & Teaching Team**: profiles, research focus, office hours, contact.
6. **Profile**: programme, cohort/term, ID, track/concentration, preferences, onboarding status.

## Data model (first sketch)
Programme -> Term -> CourseOffering (course + term + section) -> Session -> Material (pre / class / post).
Assignment -> Submission -> Grade. Person (faculty / TA / student) -> OfficeHours.
Enrolment. OnboardingItem, Milestone.

## Tech stack
- Next.js (App Router) + TypeScript + Tailwind, hosted on Vercel.
- Supabase (Postgres, Auth with KBU email / SSO later, Storage, row-level security).
- Early steps use sample data only (`lib/mock/`); the database comes later.

## Folder structure (planned)
```
app/(student)/home  onboarding  courses/[courseId]/{syllabus,sessions,assignments,grades,team}
              assignments  people  profile
components/   shared UI (Card, Tabs, SessionTimeline, GradeTable, PersonCard)
lib/types.ts  lib/mock/  lib/terms.ts (programme vocabulary)
docs/         blueprint, decisions, step log
supabase/     later: migrations + access rules
```

## Open questions for Step 2
1. What KBU stands for; brand colours, logo, typeface.
2. Programme: A / B / C / D (and which first).
3. Look: classic Harvard / MIT minimal / HBS editorial / KBU brand.
4. Mainly laptop or phone.
5. First screen: course page with session timeline (recommended) / Home / Onboarding.
6. Grades: letters / percentages / HBS categories.
7. TA, TF or CA. → decided: TA (Teaching Assistant).
