-- Welcome sequence sends (owner's copy, Dec 31, 2026 — Wonderful
-- YOU goal: files/app-game-welcome-sequence.md): one seven-email
-- sequence for anybody who signs up for the app OR the game (same
-- Supabase auth — a profile is a profile, whichever door they came
-- through). Email 1 fires at signup; the rest land on Day 1, 2, 4,
-- 7, 10, 14. Sends run through Resend (src/lib/email.ts) and stay
-- dormant until the owner's Resend key is set.
--
-- This migration adds:
--   welcome_sequence_sends — one row per (member, step) actually
--                            sent: the sequence's only state. A step
--                            is due when now >= profile created_at +
--                            the step's offset and no row exists;
--                            a row is written ONLY after the send is
--                            confirmed, so nothing is ever marked
--                            sent while email is unconfigured.
--
-- NOTE: the runner behaves honestly WITHOUT this migration — the
-- sends table probe fails, the run reports
-- "welcome_sequence_not_live" and sends nothing (an unrecorded send
-- would duplicate once the table exists). The owner applies this
-- in the Supabase SQL Editor when he chooses, same as 022–025.

-- ------------------------------------------------- welcome_sequence_sends
create table if not exists public.welcome_sequence_sends (
  user_id uuid not null references auth.users (id) on delete cascade,
  step_id text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, step_id)
);

create index if not exists idx_welcome_sequence_sends_user
  on public.welcome_sequence_sends (user_id, sent_at);

-- ------------------------------------------------------------ row security
-- Service role only: the sequence runner reads and writes this
-- table server-side. RLS is enabled with NO policies, and all
-- grants are revoked from anon and authenticated, so the table is
-- unreachable from the browser — a member can never see, fake, or
-- erase a send record.
alter table public.welcome_sequence_sends enable row level security;

revoke all on public.welcome_sequence_sends from anon, authenticated;
grant all on public.welcome_sequence_sends to service_role;
