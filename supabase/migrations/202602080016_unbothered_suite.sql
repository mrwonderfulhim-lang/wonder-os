-- The Unbothered Suite + the Intensive Guide (created Dec 19, 2026)
--
-- The book UNBOTHERED closes with "Your Next Level — The Unbothered
-- Suite", three companion products at the prices the author's own
-- manuscript carries. This migration:
--
--   1. Seeds the three store_products rows:
--        workbook-unbothered   The Unbothered Workbook          $27
--        audio-unbothered      The Unbothered Audio Experience  $47
--        intensive-unbothered  The Unbothered Intensive         $197
--      (The store_products catalog carries no prices by design — see
--      202602080004 — so the prices live in the store listings and in
--      the code-side catalog entries in src/lib/products.ts.)
--      All three are PAID and entitlement-gated like the books; no
--      entitlement rows are created here. square_item_id is NULL for
--      now: the Square listings are created separately and their item
--      IDs are filled in here before this migration is applied, so
--      the webhook can grant automatically on purchase. The app also
--      ships these rows as built-in catalog entries, so members see
--      the products (locked) even before this migration is applied.
--
--   2. Adds the persistence tables behind the Intensive Guide at
--      /portal/intensive (POST /api/intensive/chat):
--        intensive_progress — one row per member: current week (1–4),
--                             current step (teaching | assignments |
--                             checkin), the completed MOVE assignment
--                             ids, start and completion timestamps.
--        intensive_messages — one row per message in a member's
--                             conversation with the guide.
--      The guide's route writes with the service role (server-side
--      only, after verifying the member's own access token and the
--      `intensive-unbothered` entitlement) and reads the same way.
--      Until this migration is applied the guide still works: the
--      persistence calls fail soft and the client carries progress
--      and history for the session — the same pattern the coach used
--      before 202602080009 landed.
--
-- SECURITY: RLS is on for both new tables. Signed-in users can read
-- and write ONLY their own rows (auth.uid() checks), exactly like
-- coach_messages. The service role keeps full access.

create extension if not exists pgcrypto;

-- ------------------------------------------------------- catalog seeds
insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'workbook-unbothered',
    'The Unbothered Workbook',
    'The working companion to UNBOTHERED: the audits, the logs, and the written practices behind all ten principles — the state log, the expectation audit, the results log, the truth document, and The Unbothered Protocol on paper.',
    '/portal/library/unbothered-workbook',
    null, -- TODO: Square item ID once the $27 listing exists
    40
  ),
  (
    'audio-unbothered',
    'The Unbothered Audio Experience',
    'UNBOTHERED, spoken: the ten principles and The Unbothered Protocol as a guided listening experience — the morning and evening practice, carried in the ear.',
    '/portal/library/unbothered-audio',
    null, -- TODO: Square item ID once the $47 listing exists
    45
  ),
  (
    'intensive-unbothered',
    'The Unbothered Intensive',
    'Four weeks inside UNBOTHERED, guided to the end: the ten principles in order, every MOVE assigned and checked in, closing with The Unbothered Protocol installed as a daily practice. Guided in the app by the Intensive Guide.',
    '/portal/intensive',
    null, -- TODO: Square item ID once the $197 listing exists
    50
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;

-- --------------------------------------------------- intensive_progress
create table if not exists public.intensive_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  current_week integer not null default 1
    check (current_week between 1 and 4),
  current_step text not null default 'teaching'
    check (current_step in ('teaching', 'assignments', 'checkin')),
  completed_assignments jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- --------------------------------------------------- intensive_messages
create table if not exists public.intensive_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_intensive_messages_user_created
  on public.intensive_messages (user_id, created_at);

-- ------------------------------------------------------------ row security
alter table public.intensive_progress enable row level security;
alter table public.intensive_messages enable row level security;

drop policy if exists intensive_progress_select_own on public.intensive_progress;
create policy intensive_progress_select_own on public.intensive_progress
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists intensive_progress_insert_own on public.intensive_progress;
create policy intensive_progress_insert_own on public.intensive_progress
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists intensive_progress_update_own on public.intensive_progress;
create policy intensive_progress_update_own on public.intensive_progress
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists intensive_messages_select_own on public.intensive_messages;
create policy intensive_messages_select_own on public.intensive_messages
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists intensive_messages_insert_own on public.intensive_messages;
create policy intensive_messages_insert_own on public.intensive_messages
  for insert to authenticated
  with check (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.intensive_progress from anon;
revoke all on public.intensive_messages from anon;
grant select, insert, update on public.intensive_progress to authenticated;
grant select, insert on public.intensive_messages to authenticated;
grant all on public.intensive_progress to service_role;
grant all on public.intensive_messages to service_role;
