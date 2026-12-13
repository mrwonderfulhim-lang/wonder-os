# Agent API Testing

All agent routes require `x-api-key: $MISSION_CONTROL_API_KEY`. Without the
env var set on the server they return 503; with a wrong key, 401.

```bash
export MISSION_CONTROL_URL="http://localhost:3000"
export MISSION_CONTROL_API_KEY="<your local secret>"
```

## Heartbeat

```bash
curl -X POST "$MISSION_CONTROL_URL/api/heartbeat" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"name": "Wondrissa", "status": "active", "currentTask": "Testing"}'
```

## Activity

```bash
curl -X POST "$MISSION_CONTROL_URL/api/activity" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"agent": "Wondrissa", "action": "API test", "detail": "hello"}'
```

## Task create / update

```bash
curl -X POST "$MISSION_CONTROL_URL/api/task-create" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"title": "Test task", "description": "from curl", "status": "inbox", "assignee": "QuestMaster", "priority": "P2"}'

curl -X POST "$MISSION_CONTROL_URL/api/task-update" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"title": "Test task", "status": "done"}'
```

## Metric

```bash
curl -X POST "$MISSION_CONTROL_URL/api/metric" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $MISSION_CONTROL_API_KEY" \
  -d '{"name": "emails_sent", "value": 1, "agent": "GrowthPilot"}'
```

## Ops (briefing / standup / health)

```bash
curl "$MISSION_CONTROL_URL/api/ops/health"
curl -H "x-api-key: $MISSION_CONTROL_API_KEY" "$MISSION_CONTROL_URL/api/ops/briefing"
curl -H "x-api-key: $MISSION_CONTROL_API_KEY" "$MISSION_CONTROL_URL/api/ops/standup"
```
