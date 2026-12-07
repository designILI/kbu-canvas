# Switching on logins and the database

Until these steps are done, https://kbu-canvas.vercel.app runs as the **prototype**: anyone can open it,
and changes are kept only on the computer where they are made. After them, everyone signs in, students see
only their own work and grades, and the teaching team's changes reach every student.

The database is a free **Supabase** project of its own: **kbu-canvas**, address
`https://xcpvyfpcnjrpfunnnmpa.supabase.co`. It is not the tournament app's project. Before every step, check that
the name at the top of Supabase says **kbu-canvas**. `setup.sql` refuses to run in a database that has the
tournament app's tables. See `docs/PROJECTS.md`.
About 20 minutes for Parts 1–5. Copy-paste only, no code. Parts 6 and 7 (email, reminders) can wait.

## Part 1: Create the Supabase project
1. Go to https://supabase.com and sign in (or **Start your project** → sign up with Google).
2. **New project**.
   - Organization: your own.
   - Name: `kbu-canvas`.
   - Database password: click **Generate a password**, then save it somewhere safe (you will rarely need it).
   - Region: **South Asia (Mumbai)**.
   - Plan: Free.
3. Click **Create new project** and wait about 2 minutes until it says the project is ready.

## Part 2: Build the database
0. Only for the existing kbu-canvas project (7 Dec 2026): it holds an empty leftover copy of the tournament
   app's tables. Clear them once first: paste `supabase/clear-leftover-tables.sql` into a new query and Run. It
   ends with "Cleared. Now run supabase/setup.sql." and refuses (STOP) if it finds any tournament data or KBU tables.
1. In the project, open **SQL Editor** (left menu) → **New query**.
2. Open https://github.com/designILI/kbu-canvas/blob/main/supabase/setup.sql , click the **Copy raw file** button
   (two overlapping squares, top right of the file), and paste everything into the SQL Editor.
3. Click **Run**. It should end with "Success. No rows returned".
4. Make yourself the Admin. New query, paste this with **your** email, Run:
   ```sql
   insert into public.app_admins values (lower('your.email@example.com'));
   ```
   The Admin manages the whole space: every course, and adds everyone on the **People** page.

Running `setup.sql` again later (after an update) is safe: it keeps everything already saved.

## Part 3: Sign-in settings
1. **Authentication → URL Configuration**:
   - Site URL: `https://kbu-canvas.vercel.app`
   - Redirect URLs → **Add URL**: `https://kbu-canvas.vercel.app/**` → Save.
2. **Authentication → Sign In / Providers → Email**: leave it on (this sends the sign-in links).
3. Google sign-in is optional and can come later (it needs a Google Cloud setup). Until then, the
   **Continue with Google** button says it isn't switched on, and people use the email link.

> Supabase's free email sending allows only a few sign-in emails per hour. That's fine for a small test.
> Before all students join, connect KBU's own email sender (Authentication → Emails → SMTP Settings): ask Claude to walk you through it.

## Part 4: Connect the website to the database
1. In Supabase: **Project Settings → API Keys** (or the **Connect** button at the top).
   Copy two things:
   - **Project URL** (looks like `https://abcd1234.supabase.co`, under Project Settings → Data API)
   - **Publishable key** (starts `sb_publishable_…`; on older screens: the `anon` `public` key)
   Both are safe to share: the access rules in the database decide what each person sees.
   **Never** copy the `secret` / `service_role` key anywhere, except into Vercel in Part 7 (marked Sensitive).
2. In Vercel: https://vercel.com → the **kbu-canvas** project → **Settings → Environment Variables**. Add two:

   | Key (type exactly)               | Value                 |
   |----------------------------------|-----------------------|
   | `NEXT_PUBLIC_SUPABASE_URL`       | the Project URL       |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | the Publishable key   |

   Type the name in the **Key** box and the value in the **Value** box (not "Name"/"Value" as the key).
   Type: **Config** (not Secret; Vercel warns about the `NEXT_PUBLIC_` prefix, keep it: these two are public by
   design). Paste the **whole** key (about 46 characters, no "…"). Environments: Production and Preview. Save.
3. **Deployments** → the newest one → **⋯ → Redeploy**, untick "Use existing Build Cache". When it says Ready,
   opening the site shows **Sign in**. After changing a variable, always redeploy: the values are built into the site.

## Part 5: Add people
1. Open the site, sign in with your email (you get a link by email; open it in the same browser).
2. In the peach bar at the top click **People**.
3. Add each person with their KBU email (for example `name@mel.kbu.edu`):
   - **Student** → Batch 1 or Batch 2 (all of that batch's courses).
   - **Audit student** → one course (reads it; no hand-ins, no grades). Add again for each course they audit.
   - **Instructor** or **Teaching Assistant** → one course. A TA on several courses is added once per course.
   Someone who hasn't signed in yet shows "Waiting"; they get access the first time they sign in.

## Part 6 (later): Email copies of messages
Messages from Instructors and TAs always reach students' **Inbox** in KBU Canvas. To also send them by email:
1. Sign up at https://resend.com (free for up to 3,000 emails a month).
2. **Domains → Add domain**: KBU's email domain (for example `mel.kbu.edu`). Resend shows a few DNS records;
   whoever manages KBU's domain adds them. Wait until the domain says **Verified**.
3. **API Keys → Create API key** (Sending access). Copy it.
4. Vercel → Settings → Environment Variables, add two (tick all environments, mark the key **Sensitive**):

   | Key | Value |
   |---|---|
   | `RESEND_API_KEY` | the key from step 3 |
   | `EMAIL_FROM` | `KBU Canvas <canvas@mel.kbu.edu>` (an address on the verified domain) |
5. Redeploy. After sending, the Email students tab then says "Sent and emailed to N people".

## Part 7 (later): Deadline reminders by email and phone, even when KBU Canvas is closed
Students choose the courses (switches on Assignments and the Calendar) and how: **email** and/or **notifications on
their phone**. A timer in Supabase calls the website every 5 minutes; the website sends a reminder about 30 minutes
before each deadline to students who turned that course on and haven't handed in. Each deadline is sent once.
Email also needs Part 6 (Resend). About 15 minutes.

1. **Supabase secret key.** Supabase (check it says **kbu-canvas**) → **Project Settings → API Keys** → **Secret keys**
   → copy the key that starts `sb_secret_…` (older screens: `service_role`). It goes only into Vercel, below.
2. **Vercel → kbu-canvas → Settings → Environment Variables**, add four (tick all environments; mark the ones that
   say Sensitive as **Sensitive**). The values for 2–4 are made for you once and sent privately (never in GitHub):

   | Key (type exactly)               | Value                                   |
   |----------------------------------|-----------------------------------------|
   | `SUPABASE_SERVICE_ROLE_KEY`      | the `sb_secret_…` key from step 1 (Sensitive) |
   | `CRON_SECRET`                    | a long random password (Sensitive)      |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`   | the phone-notifications public key      |
   | `VAPID_PRIVATE_KEY`              | the phone-notifications private key (Sensitive) |

   Type the **name** in the Key box and the **value** in the Value box (not the words "Name" and "Value").
3. **Deployments → ⋯ → Redeploy.** The Calendar's Deadline reminders card now shows **Email** (if Part 6 is done)
   and **Notifications on this device**.
4. **The timer.** Supabase → **SQL Editor → New query**, paste this with your `CRON_SECRET` in place of
   `PASTE_CRON_SECRET_HERE`, and **Run**:

   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;
   select cron.schedule('kbu-deadline-reminders', '*/5 * * * *', $$
     select net.http_get(
       url := 'https://kbu-canvas.vercel.app/api/cron/reminders',
       headers := jsonb_build_object('Authorization', 'Bearer PASTE_CRON_SECRET_HERE'),
       timeout_milliseconds := 20000)
   $$);
   ```
   Don't save this query in Supabase (it contains the secret). Running it again with the same name replaces the timer.
5. **Check after 5 minutes:** SQL Editor → `select status_code, content from net._http_response order by created desc limit 3;`
   should show `200` and something like `{"deadlines":0,"sent":0}`. `401` = the secret in the timer differs from
   Vercel's `CRON_SECRET`; `500` with "SUPABASE_SERVICE_ROLE_KEY is missing" = step 2 or 3.

**Phones:** Android (Chrome): Calendar → Notifications on this device → **Turn on** → Allow. iPhone: Safari → Share →
**Add to Home Screen**, open KBU Canvas from the home screen, then Turn on. Each phone or computer is turned on separately.
**Turning the timer off:** SQL Editor → `select cron.unschedule('kbu-deadline-reminders');`

## Turning it off again
Delete the two variables in Vercel and Redeploy: the site goes back to the prototype. Nothing in Supabase is lost.

## For testing with a password (optional)
Supabase → **Authentication → Users → Add user → Create new user**: email + password, tick **Auto Confirm User**.
On the sign-in page, open **Testing with a password?**. Then add that email on the People page like anyone else.
