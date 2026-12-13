# Quickstart — Wonder OS Mission Control

1. Restore/create the Supabase project.
2. Run `supabase/migrations/0001_mission_control.sql` in the SQL editor
   (creates tables, RLS, Realtime, seeds the 22 named agents).
3. `cp .env.example .env.local` and fill in the Supabase URL, anon key,
   service-role key, and a generated `MISSION_CONTROL_API_KEY`.
4. `npm install && npm run dev` → http://localhost:3000

Optional: run the two ops migrations for `/ops`, briefing/standup kernel,
and agent memory. Full detail in `README.md`; brand rules in
`docs/BRAND_DNA.md`; end-of-day protocol in `docs/END_OF_DAY_RUN.md`.
