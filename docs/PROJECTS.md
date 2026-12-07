# KBU Canvas is separate from every other project

KBU Canvas and the Khelum Go tournament app share nothing. Work on one never changes the other.

| | **KBU Canvas** | **Khelum Go tournament app** |
|---|---|---|
| Code (GitHub) | `designILI/kbu-canvas` | `designILI/sikkimgrassrootstournament` |
| Live site (Vercel) | kbu-canvas.vercel.app (its own Vercel project) | its own Vercel project and address |
| Database (Supabase) | project **kbu-canvas**, `xcpvyfpcnjrpfunnnmpa.supabase.co` | project **sikkim grassroots tournament** (a different address) |
| Settings in Vercel | the kbu-canvas URL + publishable key only | its own keys, never KBU's |
| Claude's cloud environment | "KBU Canvas" | "sikkimgrassrootstournament" |

## Rules
- Each database script is pasted only into its own Supabase project. Check the project name at the top of Supabase first.
- `supabase/setup.sql` stops with "STOP: this database belongs to another app" if run where tournament tables exist.
- `supabase/clear-leftover-tables.sql` (one-time) stops if it finds any tournament, team or match, or KBU's own tables.
- Keys are copied only within the same project: KBU's URL and key go only into KBU's Vercel project.
- Claude works on KBU only in the `kbu-canvas` repository and checks after each commit that the tournament repository has no changes.

## What happened (7 Dec 2026)
The kbu-canvas Supabase project was found to contain the tournament app's tables, all empty (no tournaments, teams
or matches). They were never connected to the live tournament app, which uses its own project. They are cleared once
with `clear-leftover-tables.sql` before KBU's tables are built.

Confirmed by the owner on 7 Dec 2026: the **sikkim grassroots tournament** project holds the real tournaments
(e.g. "Grassroots Inter School Tournament 2026"); the kbu-canvas project's tournament tables are empty. The live
tournament site reads from its own project, so clearing kbu-canvas cannot affect it.
