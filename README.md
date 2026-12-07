# KBU Canvas

An online learning platform for graduate students at KBU, in the spirit of the
graduate coursework portals at Harvard, HBS and MIT.

**Live prototype:** https://kbu-canvas.vercel.app (Vercel, updates on every push to `main`).

**Logins and database:** off until the steps in `docs/SETUP.md` are done (then everyone signs in and
work is saved in Supabase). Database: `supabase/migrations/` → `supabase/setup.sql` (`npm run courses-sql`
after adding a course); checks: `PGHOST=/tmp PGUSER=postgres npm run test:db` (needs a local PostgreSQL).

Built step by step. See `docs/BLUEPRINT.md` for the plan and `docs/STEPS.md` for progress.

## Run it on a computer
```bash
npm install
npm run dev
```
Then open http://localhost:3000 . Before saving changes: `npx tsc --noEmit && npx eslint . && npm run build`.
