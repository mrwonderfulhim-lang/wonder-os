# Contributing — Wonder OS Mission Control

- One backend: Supabase. No second database, no direct anon writes — UI
  mutations go through `/api/ui/*` (service role, server-only), agent calls
  through the `x-api-key` routes.
- Never commit real keys. `.env.example` holds placeholders only;
  service-role/OpenRouter/Stripe/cron secrets stay server-side.
- Schema changes land as new files in `supabase/migrations/`, RLS on every
  table, SELECT-only for anon/authenticated unless a policy says otherwise.
- Agents follow `docs/BRAND_DNA.md`. Roster changes go in
  `config/agents.json` and the seed section together.
- Verify with `npm run build` (dummy env is fine) and `npm run lint`
  before calling anything done. No `any`/`@ts-ignore` to silence errors.
- Based on the Mission Control template (MIT, see `LICENSE`).
