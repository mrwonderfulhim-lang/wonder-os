---
name: wonder-os-mission-control
description: Monitor and manage the Wonder OS agent squad via Mission Control. Send heartbeats, log activities, update tasks.
metadata:
  requires:
    env: ["MISSION_CONTROL_URL", "MISSION_CONTROL_API_KEY"]
---

# Wonder OS Mission Control Integration

The dashboard tracks the Wonder Agent Vault (Wild 5 backbone, core agents,
specialists) in real time on Supabase. Agents report in over HTTP; every
call needs the shared-secret header.

```bash
export MISSION_CONTROL_URL="https://your-wonder-os.vercel.app"
export MISSION_CONTROL_API_KEY="<shared secret>"
```

## Heartbeat

```bash
curl -X POST "$MISSION_CONTROL_URL/api/heartbeat" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"name": "Wondrissa", "status": "active", "currentTask": "Setting priorities"}'
```

Status: `active`, `idle`, `sleeping`, `error`.

## Log activity

```bash
curl -X POST "$MISSION_CONTROL_URL/api/activity" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"agent": "LeadSlayer", "action": "Followed up 3 leads", "detail": "2 replied"}'
```

## Tasks

```bash
curl -X POST "$MISSION_CONTROL_URL/api/task-create" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"title": "Ship onboarding", "description": "...", "status": "inbox", "assignee": "QuestMaster", "priority": "P1"}'

curl -X POST "$MISSION_CONTROL_URL/api/task-update" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"title": "Ship onboarding", "status": "done"}'
```

Task status: `inbox`, `in_progress`, `review`, `done`, `blocked`.
Priority: `P0`, `P1`, `P2`.

## Metrics

```bash
curl -X POST "$MISSION_CONTROL_URL/api/metric" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"name": "emails_sent", "value": 42, "agent": "GrowthPilot"}'
```

## Brand DNA

Every agent follows `docs/BRAND_DNA.md`: always lowercase
"mrwonderfulhim™", Documentary Realism, INSIGHT → REFLECTION → ACTION →
OPTIONAL DIRECTION, "Healing at Hello", never diagnose mental illness.
