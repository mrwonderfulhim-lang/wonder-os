# Wonder OS — Mission Control

Real-time dashboard for the Wonder OS agents (22 named of the 35-agent Wonder Agent Vault): status cards, live activity
feed, task board, metrics, leads, action log, build queue, and revenue.

Built from the Mission Control template (Next.js 16 + React 19 + Tailwind 4),
rewired from Convex to **Supabase** — one backend, per the Wonder OS clean
plan. Supabase is the source of truth; Obsidian stays the offline backup.

## How it works

- **Reads:** the browser uses the Supabase anon key. Row Level Security
  allows `SELECT` only on dashboard tables. Updates arrive via Supabase
  Realtime, with a 15-second poll and an after-mutation refetch as fallbacks.
- **Writes:** the browser never writes to Supabase directly. UI mutations go
  through Next.js API routes (`/api/ui/*`) that use the service-role key
  server-side.
- **Agent API:** agents POST to `/api/heartbeat`, `/api/activity`, etc. with
  an `x-api-key` header. If `MISSION_CONTROL_API_KEY` is unset, those routes
  return 503 instead of running open.
- **Ops kernel:** `/ops` plus `/api/ops/*` (briefing, standup, health,
  heartbeat) run on the template's Supabase ops tables. Optional; needs the
  two ops migrations below.

> ⚠️ **Auth TODO:** UI mutation routes are not yet gated. Before any public
> deploy, put the dashboard behind Supabase Auth with an admin role (clean
> plan step 5). Until then, run it local/trusted only. Agent and ops routes
> already require a secret.

## Setup

### 1. Create / restore the Supabase project

Use the existing Wonder OS Supabase project (restore it first if it is still
inactive) or create a new one at supabase.com.

### 2. Run the migration

In the Supabase SQL editor, run:

```
supabase/migrations/0001_mission_control.sql
```

That creates the 8 dashboard tables (`agents`, `tasks`, `activities`,
`metrics`, `revenue`, `build_queue_items`, `leads`, `action_logs`), indexes,
RLS policies, Realtime publication, and seeds the 22 named Wonder OS agents.

Optional, for the `/ops` kernel and agent memory, also run:

```
supabase/migrations/202602080001_ops_kernel_v2.sql
supabase/migrations/202602080002_agent_memories.sql
```

### 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API | Public; RLS-limited to SELECT |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API | **Server-only. Never expose.** |
| `MISSION_CONTROL_API_KEY` | You generate it | Long random secret for agent routes |
| `CRON_SECRET` | You generate it | Optional; lets Vercel Cron call `/api/ops/heartbeat` |
| `OPENROUTER_API_KEY` | OpenRouter | Optional for now; server-only when chat lands |
| `STRIPE_SECRET_KEY` | Stripe | Optional revenue sync (Square is live commerce for V1) |
| `OPENAI_API_KEY` | OpenAI | Optional; only for template agent-memory embeddings |

### 4. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. If the agents table is empty, the onboarding
screen deploys the agents from `config/agents.json`.

### 5. Deploy (when ready)

One Vercel project for the one `wonder-os` repo. Set the same env vars in
Vercel (service-role key and API key as server-only secrets), then deploy.
`vercel.json` already schedules `/api/ops/heartbeat` every 5 minutes; set
`CRON_SECRET` so cron can authenticate. Gate the UI behind Supabase Auth
first (see the auth TODO above).

## Agent API

All agent routes require the header `x-api-key: <MISSION_CONTROL_API_KEY>`.

| Endpoint | Method | Body | Description |
|---|---|---|---|
| `/api/heartbeat` | POST | `{name, status, currentTask?}` | Update agent status (`active`/`idle`/`sleeping`/`error`) |
| `/api/activity` | POST | `{agent, action, detail?}` | Log an activity |
| `/api/task-create` | POST | `{title, description, status, assignee, priority}` | Create a task |
| `/api/task-update` | POST | `{title, status, assignee?}` | Update the newest task with that title |
| `/api/metric` | POST | `{name, value, agent?}` | Set a metric (also accepts `{key, increment}`) |
| `/api/leads` | POST | `{name, source, ...}` | Create a lead |
| `/api/leads/update` | POST | `{id, ...fields}` | Update a lead |
| `/api/actions` | POST | `{agent, action, category, ...}` | Log an action |
| `/api/actions/update` | POST | `{id, status, outcome?}` | Verify an action outcome |
| `/api/build-queue` | GET | — | Read the build queue |
| `/api/build-queue` | POST | `{items: [...]}` | Sync queue from an external source (preserves manual overrides) |
| `/api/ops/health` | GET | — | Env + ops-table health (no secrets returned) |
| `/api/ops/briefing` | GET | — | Health/status rollup + ops briefing; x-api-key or cron secret |
| `/api/ops/standup` | GET | — | End-of-Day Run summary (today's activities/tasks/metrics/health) + ops standup; x-api-key or cron secret |
| `/api/ops/heartbeat` | GET/POST | — | Run one ops-kernel heartbeat; x-api-key or cron secret |

Task status options: `inbox`, `in_progress`, `review`, `done`, `blocked`
(use `in_progress` with an underscore). Priority: `P0`, `P1`, `P2`.

Example:

```bash
curl -X POST "https://your-wonder-os.vercel.app/api/heartbeat" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"name": "Wondrissa", "status": "active", "currentTask": "Setting priorities"}'
```

## The agents

Defined in `config/agents.json` and seeded by the migration — the union of
the clean plan's 13 core agents and the Wonder Agent Vault's named agents,
22 named of the 35-agent / 7-layer vault (the unnamed remainder is not
invented). Each agent carries a `tier`: `wild5`, `core`, or `specialist`.

- **Face/Motherboard:** Wondrissa (primary avatar)
- **Wild 5 backbone:** LeadSlayer/WonderSlayer (lead conversion),
  OmniKraken/WonderKraken (multi-channel traffic), Call
  Guardian/WonderGuardian (AI receptionist), Commitment
  Commander/WonderCommander (accountability), Cybertron/WonderTron (client
  command center)
- **Core:** SoulLedger, GroundedGuide, GrowthPilot, HeartScribe,
  HabitForge, QuestMaster, MirrorMind, PromptSmith, DataSage,
  BrandGuardian
- **Specialists:** Shadow Work, Minister Luthor Wondrous, Lemme Wonder,
  Wondrisimo, Wonder Architect, Wonderful Kami

Edit them live in `/settings`. Brand rules: `docs/BRAND_DNA.md`.
Frameworks reference: `docs/FRAMEWORKS.md`. End-of-day protocol:
`docs/END_OF_DAY_RUN.md`.

## Project structure

```
wonder-os/
├── config/agents.json        # Agent roster (seed source)
├── supabase/migrations/      # 0001 dashboard schema + optional ops kernel
├── src/app/                  # Dashboard, /settings, /ops, API routes
├── src/components/           # AgentCards, TaskBoard, LeadTracker, ...
└── src/lib/
    ├── supabaseClient.ts     # Browser client (anon key, SELECT-only)
    ├── supabaseServer.ts     # Service-role client (server-only)
    ├── dashboardData.ts      # Realtime + polling live-data hooks
    └── apiAuth.ts            # x-api-key / cron-secret guards (fail closed)
```

## License

MIT. Based on the Mission Control template
(https://github.com/ShoafSystems/mission-control-template); original MIT
license and copyright notice retained in `LICENSE`.
