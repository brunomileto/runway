# Spec: Telegram Runway Scheduler

## What & Why

A Telegram-based personal time management system for someone with ADHD/ASD traits who needs flexible but enforced time structure. The system uses three concepts — **Anchors** (fixed daily events), **Containers** (protected time blocks), and **Flow** (unscheduled space) — combined with a **Runway alarm pattern** (T-15 / T-5 / T-0) that uses escalating notification sounds to trigger transitions out of hyperfocus.

Google Calendar + native alarms failed because: single alarm = easy to dismiss, updating the calendar felt like admin work, and there was no conversational interface for mid-day changes.

## Stack

- **Runtime**: Python service on Koyeb free tier (always-on, no sleep, no credit card required beyond $1 verification)
- **Storage**: Supabase Postgres free tier (500MB, persistent across restarts)
- **Scheduler**: APScheduler (in-process, timezone-aware)
- **Interface**: 4 Telegram bots — 1 command bot + 3 notification bots (T-15, T-5, T-0)
- **Timezone**: Configured via `TIMEZONE` env var (e.g. `America/Sao_Paulo`) set once in Koyeb

## Why 3 Notification Bots

Each bot lives in its own Telegram chat. On iOS, Telegram lets you set a different notification sound per chat. This is the only free, reliable way to get 3 distinct escalating sounds on iPhone without paid apps or native alarm complexity.

- T-15 bot → user sets soft/gentle sound
- T-5 bot → user sets medium sound
- T-0 bot → user sets assertive/loud sound

## Architecture

```
User
 │
 ▼
Command Bot (Telegram)
 │
 ▼
Python Service (Koyeb)
 ├── Command Handler      → parses commands, routes to Block Service
 ├── Time Parser          → normalises all time formats to (start, end) datetime
 ├── Block Service        → CRUD for blocks, orchestrates Scheduler
 ├── Scheduler            → APScheduler, registers/cancels T-15/T-5/T-0 jobs
 ├── Notifier             → sends messages via the 3 notification bots
 ├── View Renderer        → formats /today and /week output strings
 └── Storage              → asyncpg/psycopg2 talking to Supabase Postgres
```

## Commands

| Command | Description |
|---|---|
| `/block [name] [start-end]` | Add a block. Start and end are always required. |
| `/move [name] [new-start-end]` | Reschedule a block. Cancels old alarms, registers new ones. |
| `/cancel [name]` | Remove a block and clear all pending alarms. |
| `/done [name]` | Mark a block done early and clear pending alarms. |
| `/today` | Show today's visual timeline. |
| `/week` | Show compact weekly overview. |

## Time Input Formats (all equivalent)

```
/block gym 9-13
/block gym 9:30-13:00
/block gym 9am-1pm
/block gym 09:00-13:00
```

If only one time is provided (no start), bot replies with a format hint. All blocks require explicit start and end.

## Data Model (Supabase)

```sql
blocks
  id          uuid primary key
  name        text
  date        date
  start_time  timetz
  end_time    timetz
  created_at  timestamptz

notification_log
  id          uuid primary key
  block_id    uuid references blocks(id) on delete cascade
  level       text  -- 't15' | 't5' | 't0'
  sent_at     timestamptz
```

## Data Flow

**Adding a block:**
```
/block gym 17-19
→ Time Parser: (17:00, 19:00)
→ Block Service: save to Supabase
→ Scheduler: register jobs at 18:45 / 18:55 / 19:00
→ Reply: "Gym added. Runway: 18:45 / 18:55 / 19:00"
```

**Alarm fires:**
```
APScheduler triggers 18:45
→ Scheduler → Notifier: send via T-15 bot
→ Notifier: write to notification_log
```

**Moving a block:**
```
/move gym 18-20
→ Scheduler: cancel jobs 18:45 / 18:55 / 19:00
→ Block Service: update Supabase
→ Scheduler: register jobs 19:45 / 19:55 / 20:00
→ Reply: "Gym moved. New runway: 19:45 / 19:55 / 20:00"
```

**Service restart recovery:**
```
Service starts
→ Read all blocks for today from Supabase
→ Check notification_log for already-sent alarms
→ Re-register only future, unsent jobs
→ Resume — no duplicate alarms, no missed ones
```

**Mid-day past-alarm edge case:**
Block added at 12:50 for 9:00-13:00 → T-15 (12:45) and T-5 (12:55) are in the past → only T-0 (13:00) is scheduled. Block Service silently skips past alarm times.

## Views

**`/today` — vertical timeline:**
```
📅 Thursday, 16 Apr

09:00 ────────────────────
      💼 Work           ⏱ ends in 2h 15m
13:00 ────────────────────
      🍽 Lunch
14:00 ────────────────────
      [free]
17:00 ────────────────────
      🏋️ Gym
19:00 ────────────────────
      📚 Pós
21:00 ────────────────────
```

Active block shows live countdown. Free gaps show explicitly.

**`/week` — compact overview:**
```
📅 Week 15 — Apr 14–20

Mon 14  💼 9–13  🍽 13–14  🏋️ 17–19
Tue 15  💼 9–13  🍽 13–14  📚 19–21
Wed 16  💼 9–13  🍽 13–14  🏋️ 17–19  ← today
Thu 17  💼 9–13  🍽 13–14
Fri 18  💼 9–13  🍽 13–14  📚 19–21
Sat 19  —
Sun 20  —
```

## Error Handling

| Scenario | Response |
|---|---|
| Unparseable time input | "Couldn't parse 'X' — try /block gym 17-19" |
| Missing start or end time | "Need start and end time — e.g. /block gym 17-19" |
| Duplicate block name (same day) | "You already have a gym block today (17–19). Use /move to reschedule." |
| Block not found for /move or /cancel | "No block named 'gym' today." |
| Alarm fires, block already cancelled | Job checks existence first, silently no-ops |
| Supabase unreachable on command | "Couldn't save — try again in a moment." |
| Supabase unreachable on alarm | Retry once after 30s, then drop silently |
| Unknown command | "Unknown command. Try /block, /move, /cancel, /done, /today, or /week" |

## Testing Strategy

**Time Parser** — unit test all valid formats, invalid inputs, edge cases (end before start, out-of-range hours)

**Block Service** — verify correct jobs are registered on create, old jobs cancelled on move, all jobs cancelled on cancel/done

**Scheduler restart recovery** — only future unsent alarms re-registered; past/logged alarms skipped; yesterday's blocks ignored

**Notifier** — correct bot token used per level; notification_log written after send

**View Renderer** — /today with no blocks, with active block, with gap; /week with empty days; active block countdown accuracy

No automated end-to-end tests against live Telegram or Supabase. Manual smoke test after deploy.

## Setup Steps (one-time)

1. Create 4 bots via BotFather — get 4 tokens
2. Create Supabase project — get DB connection string
3. Deploy Python service to Koyeb — set env vars: `BOT_TOKEN`, `T15_TOKEN`, `T5_TOKEN`, `T0_TOKEN`, `SUPABASE_URL`, `TIMEZONE`
4. On iPhone: open each notification bot chat, set a distinct notification sound
5. Run DB migrations (2 tables)
