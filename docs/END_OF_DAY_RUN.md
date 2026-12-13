# End-of-Day Run — Wonder OS Protocol

mrwonderfulhim™'s end-of-day protocol, embedded in Wonder OS so a new
session remembers yesterday and beyond.

## The walk-through

When he says "Hey, it's end of day," walk through, in order:

1. **Everything done today** — chronological, no fluff.
2. **Every lesson learned today** — mistakes, surprises, patterns,
   regressions — tagged **GREEN / YELLOW / RED** by importance.
3. **Every decision made, and why.**

## Memory-save confirmations — actually confirm, not assume

Confirm each, naming where it landed:

- ✅ Important context saved to long-term memory (which store, what tags)
- ✅ Relevant Supabase memory bank updated (which one)
- ✅ Today's entry written in Obsidian (`Daily/YYYY-MM-DD.md`) and relevant
  People/, Decisions/, or Lessons notes updated — Obsidian is the offline
  backup; Supabase is the source of truth
- ✅ New mistakes logged to `regressions.md`
- ✅ State files updated if anything changed (`state.md`, `MEMORY.md`
  Situation Room)
- ✅ Task queue closed out / re-prioritised (`TASKQUEUE.md`)

## Health check

Report ✅ / ⚠️ / ❌ per system:

- Memory systems (Supabase + Obsidian sync) reachable and writing
- Crons / heartbeats — anything failing or skipped today?
- Stale state files (>24h since update where they should be live)
- Sub-agents still running or zombie

## Report shape

- Today's summary (bullets)
- Lessons learned (bullets, GREEN/YELLOW/RED)
- Health check status (✅/⚠️/❌ per system)
- Anything flagged that couldn't be actioned solo

## SIGN-OFF flow

- If he's happy, he replies **"SIGN-OFF"** → final commit/push of all memory
  writes, so tomorrow starts clean with `/new`.
- If not, he sends corrections → revise → sign off.
- Session continuity: the new session starts remembering yesterday and
  beyond; nothing important lives only in one chat.

## Wiring in this app

- `GET /api/ops/standup` returns today's dashboard summary (activities in
  chronological order, task counts, metrics, agent status) alongside the
  ops-kernel standup, in the structure above.
- `GET /api/ops/briefing` returns the health/status rollup (agent
  heartbeats, pending verifications, ops health) for the morning side.
- Lessons, decisions narrative, and memory-save confirmations are
  agent/human-written; the routes expose the slots and the raw data, they do
  not invent the narrative. See `src/lib/daySummary.ts`.
