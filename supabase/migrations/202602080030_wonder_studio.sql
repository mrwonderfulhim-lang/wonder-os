-- Wonder Studio (owner approved the full plan + "Go", Jan 1, 2027;
-- pricing locked the same day: "Pay per" — Option A pay-per-piece).
--
-- A member-facing AI video studio inside Wonder OS (/portal/studio):
-- a Retention Tier member turns a premise or a pasted script into a
-- finished vertical micro-drama episode — the same pipeline that
-- produced EMZ Domain and The Seer by hand (script in blocks, locked
-- casting, locked voices, scene stills with slow push-ins, automatic
-- QC, ffmpeg assembly, original Wonder(TM) logo end card), with the
-- member driving it and Avatar Credits paying for generation:
--
--   scene image generation   1 credit (spent only on success)
--   voice line generation    1 credit (spent only on success)
--   final assembly           2 credits (spent only when QC passes)
--   script drafting, casting portraits, per-scene redos of
--   QC-failed scenes         free
--
-- Access is the Drama Room's gate: product_key 'retention-49' (or
-- role 'admin'), enforced server-side in /api/studio/*. Member
-- videos are PRIVATE to the maker — there is no public shelf in
-- Phase 1.
--
-- This migration adds:
--   studio_projects   — one row per member project/episode.
--   studio_characters — the project's locked cast (preset or custom;
--                       a locked reference portrait + a locked voice).
--   studio_scenes     — the episode's blocks, in order, each with
--                       its generated still, segment and QC state.
--   studio_lines      — the spoken lines per scene, each with its
--                       generated voice audio and timing.
--
-- Balances do NOT live here: Studio spends ride the existing Avatar
-- Credits rails (migration 202602080025, apply_avatar_credit()),
-- with ledger refs 'studio:scene:<id>', 'studio:line:<id>' and
-- 'studio:assembly:<project-id>'.
--
-- NOTE: the Studio behaves honestly WITHOUT this migration — the
-- API reads its tables defensively and reports { available: false },
-- the pages show a plain "still being set up" notice, and nothing
-- is charged or invented. The owner applies this in the Supabase
-- SQL Editor when he chooses, same as 025/028/029.

create extension if not exists pgcrypto;

-- ------------------------------------------------------- studio_projects
create table if not exists public.studio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled episode',
  premise text,
  source_script text,
  written_by text,
  status text not null default 'draft'
    check (status in (
      'draft', 'casting', 'generating', 'assembling',
      'qc_failed', 'done', 'failed'
    )),
  final_video_url text,
  final_poster_url text,
  runtime_sec numeric,
  qc_report jsonb,
  assembly_error text,
  credits_spent integer not null default 0,
  provider_cost_usd numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_studio_projects_user_created
  on public.studio_projects (user_id, created_at desc);

-- ----------------------------------------------------- studio_characters
create table if not exists public.studio_characters (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null
    references public.studio_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  kind text not null default 'custom' check (kind in ('preset', 'custom')),
  preset_key text,
  description text,
  voice_id text,
  voice_name text,
  reference_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_studio_characters_project
  on public.studio_characters (project_id, sort_order);

-- --------------------------------------------------------- studio_scenes
create table if not exists public.studio_scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null
    references public.studio_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  idx integer not null,
  title text,
  description text,
  setting text,
  image_prompt text,
  image_url text,
  image_cost_usd numeric,
  segment_url text,
  duration_sec numeric,
  qc_failed boolean not null default false,
  qc_detail jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, idx)
);

create index if not exists idx_studio_scenes_project
  on public.studio_scenes (project_id, idx);

-- ---------------------------------------------------------- studio_lines
create table if not exists public.studio_lines (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null
    references public.studio_scenes (id) on delete cascade,
  project_id uuid not null
    references public.studio_projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  character_id uuid
    references public.studio_characters (id) on delete set null,
  speaker text,
  text text not null,
  voice_id text,
  audio_url text,
  duration_sec numeric,
  alignment jsonb,
  cost_usd numeric,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_studio_lines_scene
  on public.studio_lines (scene_id, sort_order);

-- ------------------------------------------------------------ row security
-- Members may READ their own Studio rows; every write runs through
-- the /api/studio routes as the service role (there are no client
-- insert/update/delete policies, so project state can never be
-- edited from the browser directly).
alter table public.studio_projects enable row level security;
alter table public.studio_characters enable row level security;
alter table public.studio_scenes enable row level security;
alter table public.studio_lines enable row level security;

drop policy if exists studio_projects_select_own on public.studio_projects;
create policy studio_projects_select_own
  on public.studio_projects
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists studio_characters_select_own on public.studio_characters;
create policy studio_characters_select_own
  on public.studio_characters
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists studio_scenes_select_own on public.studio_scenes;
create policy studio_scenes_select_own
  on public.studio_scenes
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists studio_lines_select_own on public.studio_lines;
create policy studio_lines_select_own
  on public.studio_lines
  for select to authenticated
  using (auth.uid() = user_id);

revoke all on public.studio_projects, public.studio_characters,
  public.studio_scenes, public.studio_lines from anon;
grant select on public.studio_projects, public.studio_characters,
  public.studio_scenes, public.studio_lines to authenticated;
grant all on public.studio_projects, public.studio_characters,
  public.studio_scenes, public.studio_lines to service_role;
