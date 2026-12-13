-- Wonder OS Mission Control — Supabase schema
-- Mirrors the Mission Control template's Convex tables on Postgres.
-- Run this once in the Supabase SQL editor (or `supabase db push`).
-- Safe to re-run: tables/indexes/policies are created if missing and the
-- agent seed upserts by name. Roster: union of the clean plan's 13 core
-- agents and the Wonder Agent Vault's named agents (Wild 5 backbone +
-- extended specialists), 22 named of the 35-agent / 7-layer vault.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  role text not null,
  emoji text not null default '🤖',
  color text not null default '#10b981',
  tier text not null default 'core'
    check (tier in ('wild5', 'core', 'specialist')),
  status text not null default 'idle'
    check (status in ('idle', 'active', 'sleeping', 'error')),
  current_task text not null default '',
  last_seen timestamptz not null default now(),
  last_heartbeat timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  status text not null default 'inbox'
    check (status in ('inbox', 'in_progress', 'review', 'done', 'blocked')),
  assignee text not null default '',
  priority text not null default 'P1' check (priority in ('P0', 'P1', 'P2')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  agent text not null,
  action text not null,
  detail text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.revenue (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  amount bigint not null, -- cents, as in the template
  product text not null,
  source text not null, -- 'stripe' | 'manual' | ...
  stripe_payment_id text,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.build_queue_items (
  id uuid primary key default gen_random_uuid(),
  source_id text not null unique,
  title text not null,
  description text not null default '',
  priority text not null default 'P1' check (priority in ('P0', 'P1', 'P2')),
  status text not null default 'queued'
    check (status in ('queued', 'in_progress', 'shipped')),
  sort_order integer not null default 0,
  source_section text,
  priority_overridden boolean not null default false,
  status_overridden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text,
  phone text,
  source text not null default 'other'
    check (source in ('cold_outreach', 'inbound', 'referral', 'other')),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'replied', 'meeting', 'proposal', 'won', 'lost', 'nurture')),
  last_contact_at timestamptz,
  next_action text,
  next_action_at timestamptz,
  notes text,
  value bigint, -- pipeline value in cents, as in the template
  assignee text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.action_logs (
  id uuid primary key default gen_random_uuid(),
  agent text not null,
  action text not null,
  prediction text,
  category text not null default 'other'
    check (category in ('outreach', 'content', 'code', 'research', 'other')),
  status text not null default 'pending'
    check (status in ('pending', 'success', 'failure', 'partial', 'unknown')),
  outcome text,
  lessons_learned text,
  verified_at timestamptz,
  auto_verify jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes (mirroring the Convex indexes)
-- ---------------------------------------------------------------------------

create index if not exists idx_agents_name on public.agents (name);
create index if not exists idx_tasks_status on public.tasks (status);
create index if not exists idx_tasks_assignee on public.tasks (assignee);
create index if not exists idx_tasks_title on public.tasks (title);
create index if not exists idx_activities_occurred_at on public.activities (occurred_at desc);
create index if not exists idx_activities_agent on public.activities (agent);
create index if not exists idx_metrics_key on public.metrics (key);
create index if not exists idx_revenue_date on public.revenue (date desc);
create index if not exists idx_revenue_source on public.revenue (source);
create unique index if not exists idx_revenue_stripe_payment_id
  on public.revenue (stripe_payment_id)
  where stripe_payment_id is not null;
create index if not exists idx_build_queue_source_id on public.build_queue_items (source_id);
create index if not exists idx_build_queue_status on public.build_queue_items (status);
create index if not exists idx_build_queue_priority on public.build_queue_items (priority);
create index if not exists idx_leads_status on public.leads (status);
create index if not exists idx_leads_assignee on public.leads (assignee);
create index if not exists idx_action_logs_agent on public.action_logs (agent);
create index if not exists idx_action_logs_category on public.action_logs (category);
create index if not exists idx_action_logs_status on public.action_logs (status);
create index if not exists idx_action_logs_created_at on public.action_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'agents', 'tasks', 'activities', 'metrics', 'revenue',
    'build_queue_items', 'leads', 'action_logs'
  ]
  loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I', t, t);
    execute format(
      'create trigger trg_%s_updated_at before update on public.%I '
      'for each row execute function public.set_updated_at()', t, t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Dashboard reads: anon + authenticated may SELECT.
-- Writes: no anon/authenticated policies — only the service role (used by
-- Next.js API routes) can write, since it bypasses RLS.
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'agents', 'tasks', 'activities', 'metrics', 'revenue',
    'build_queue_items', 'leads', 'action_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_select_dashboard', t);
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (true)',
      t || '_select_dashboard', t);
    execute format('revoke insert, update, delete on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Realtime: publish dashboard tables so the UI updates live.
-- (The UI also polls as a fallback if this is skipped.)
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'agents', 'tasks', 'activities', 'metrics', 'revenue',
    'build_queue_items', 'leads', 'action_logs'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Seed: the 22 named Wonder OS agents + starter metrics
-- ---------------------------------------------------------------------------

insert into public.agents (name, role, emoji, color, tier, status, current_task)
values
  ('Wondrissa', 'Face / Motherboard — Primary Avatar', '✨', '#a855f7', 'core', 'idle', 'Waiting for assignment'),
  ('LeadSlayer', 'Wild 5 — Lead Conversion (WonderSlayer)', '🎯', '#ef4444', 'wild5', 'idle', 'Waiting for assignment'),
  ('OmniKraken', 'Wild 5 — Multi-Channel Traffic (WonderKraken)', '🐙', '#06b6d4', 'wild5', 'idle', 'Waiting for assignment'),
  ('Call Guardian', 'Wild 5 — AI Receptionist (WonderGuardian)', '📞', '#0ea5e9', 'wild5', 'idle', 'Waiting for assignment'),
  ('Commitment Commander', 'Wild 5 — Accountability (WonderCommander)', '🫡', '#f97316', 'wild5', 'idle', 'Waiting for assignment'),
  ('Cybertron', 'Wild 5 — Client Command Center (WonderTron)', '🤖', '#6366f1', 'wild5', 'idle', 'Waiting for assignment'),
  ('SoulLedger', 'CFO — Money & Back Office', '📒', '#f59e0b', 'core', 'idle', 'Waiting for assignment'),
  ('GroundedGuide', 'Support — Member Help', '🌿', '#10b981', 'core', 'idle', 'Waiting for assignment'),
  ('GrowthPilot', 'CMO — Marketing & Hooks', '🚀', '#22c55e', 'core', 'idle', 'Waiting for assignment'),
  ('HeartScribe', 'Content — Writing & Scripts', '✍️', '#ec4899', 'core', 'idle', 'Waiting for assignment'),
  ('HabitForge', 'HR — People & Community', '🔨', '#fb923c', 'core', 'idle', 'Waiting for assignment'),
  ('QuestMaster', 'CTO — The Build', '🧭', '#3b82f6', 'core', 'idle', 'Waiting for assignment'),
  ('MirrorMind', 'Research — Perception & Competitors', '🪞', '#8b5cf6', 'core', 'idle', 'Waiting for assignment'),
  ('PromptSmith', 'Creative — Prompts & Visuals', '⚡', '#eab308', 'core', 'idle', 'Waiting for assignment'),
  ('DataSage', 'Data — Metrics & Insight', '📊', '#14b8a6', 'core', 'idle', 'Waiting for assignment'),
  ('BrandGuardian', 'Security — Brand & IP Protection', '🛡️', '#f43f5e', 'core', 'idle', 'Waiting for assignment'),
  ('Shadow Work', 'Specialist — Shadow Work', '🌑', '#475569', 'specialist', 'idle', 'Waiting for assignment'),
  ('Minister Luthor Wondrous', 'Specialist — Ministry', '🕊️', '#d4af37', 'specialist', 'idle', 'Waiting for assignment'),
  ('Lemme Wonder', 'Specialist — Wonder', '💭', '#38bdf8', 'specialist', 'idle', 'Waiting for assignment'),
  ('Wondrisimo', 'Specialist — Wonder', '🎭', '#c084fc', 'specialist', 'idle', 'Waiting for assignment'),
  ('Wonder Architect', 'Specialist — Systems Architecture', '🏛️', '#94a3b8', 'specialist', 'idle', 'Waiting for assignment'),
  ('Wonderful Kami', 'Specialist — Wonder', '🌸', '#f9a8d4', 'specialist', 'idle', 'Waiting for assignment')
on conflict (name) do update set
  role = excluded.role,
  emoji = excluded.emoji,
  color = excluded.color,
  tier = excluded.tier;

insert into public.metrics (key, value)
values
  ('emails_sent', 0),
  ('tweets_posted', 0),
  ('products_shipped', 0),
  ('revenue', 0),
  ('active_tasks', 0)
on conflict (key) do nothing;
