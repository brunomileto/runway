# Test Plan: Task 3 Now Tab and Today Schedule

**Spec:** [thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md](/home/mileto/dev/runway/thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md)
**Plan Task:** [thoughts/shared/plans/2026-04-05-runway-expo-notifications-plan.md](/home/mileto/dev/runway/thoughts/shared/plans/2026-04-05-runway-expo-notifications-plan.md)
**Date:** 2026-04-12

---

## Surface under test

- `src/domain/runway.ts`
  - `expandRecurrence(block: Block, fromDate: Date, days: number): Date[]`
  - `getRunwayStepTimes(block: Block, occurrenceDate: Date): Record<RunwayStep, Date>`
  - `getActiveBlock(blocks: Block[], now: Date): { block: Block; occurrenceDate: Date } | null`
  - `getNextBlock(blocks: Block[], now: Date): { block: Block; occurrenceDate: Date; minutesUntil: number } | null`
  - `buildNotificationRequests(block: Block, occurrenceDate: Date): NotificationRequest[]`
- `src/storage/blocksStorage.ts`
  - `loadBlocks(): Promise<Block[]>`
  - `saveBlocks(blocks: Block[]): Promise<void>`
  - `loadBlockById(id: string): Promise<Block | null>`
- `src/hooks/useTodaySchedule.ts`
  - `useTodaySchedule(): { activeBlock: { block: Block; occurrenceDate: Date } | null; nextBlock: { block: Block; occurrenceDate: Date; minutesUntil: number } | null; loading: boolean; error: Error | null }`
- `src/components/RunwayStepBadge.tsx`
  - `RunwayStepBadge({ step, status }): React.JSX.Element`
- `app/(tabs)/now.tsx`
  - default export `NowScreen(): React.JSX.Element`

---

## Test cases

### Happy path

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Recurrence expansion returns the scheduled weekdays in chronological order | A block recurring on Monday/Wednesday/Friday, with `fromDate` set to a Monday and `days = 7` | Returns local-date occurrences only for the configured ISO weekdays, sorted oldest to newest, each using the block start time | Data Model `recurrence`; Domain Layer recurrence expansion; Task 3 `expandRecurrence` |
| 2 | Runway step times are derived from the block end time | A block with `startTime = "09:00"` and `endTime = "10:30"` plus a matching occurrence date | Returns `T15 = 10:15`, `T5 = 10:25`, and `T0 = 10:30` on the occurrence date | Product Behavior runway steps; Domain Layer runway-step timing; Task 3 `getRunwayStepTimes` |
| 3 | Notification request generation includes only enabled future runway steps | A runway-enabled block whose step config enables T-15 and T-0, disables T-5, and whose occurrence is still in the future | Returns requests only for enabled steps that are still ahead of `now`, with the documented title/body copy and `scheduledAt` values | Product Behavior runway steps; Testing Strategy notification-layer mapping; Task 3 `buildNotificationRequests` |
| 4 | Active block selection finds the block currently in session | A stored block list containing one block whose current occurrence spans `now`, plus overlapping active blocks that start later | Returns the earliest-starting active block and its occurrence date | Screen Contracts: Now; Domain Layer active block derivation; Task 3 `getActiveBlock` |
| 5 | Next block selection returns the soonest upcoming block within the window | A stored block list containing more than one future occurrence inside the next 24 hours | Returns the earliest future block inside the 24-hour lookahead and a correct `minutesUntil` value | Screen Contracts: Now; Domain Layer next block derivation; Task 3 `getNextBlock` |
| 6 | Storage round-trips canonical blocks and supports lookup by id | Save a list of canonical `Block` objects, then reload it and query by id | Saved blocks come back intact, and `loadBlockById()` returns the matching block or `null` when not found | Storage and Orchestration Layer; Data Model `Block`; Task 3 `blocksStorage` |
| 7 | Today-schedule hook loads from storage and exposes derived schedule state | Mock `loadBlocks()` to return a mix of active and upcoming blocks | Hook transitions from `loading: true` to `loading: false`, clears `error`, and exposes the derived `activeBlock` and `nextBlock` values | Hooks and Services; Screen Contracts: Now; Task 3 `useTodaySchedule` |
| 8 | Runway badges render the authored step labels and state variants | Render the badge for each step with `done`, `active`, and `pending` status | The labels read `T-15 Transition Cue`, `T-5 Mindful Shift`, and `T-0 Flow State`, and each status is visually distinct | Screen Contracts: Now; UI and Content Checks; Task 3 `RunwayStepBadge` |
| 9 | Now screen renders the authored layout from real schedule data | Mock the schedule hook or storage so the screen has one active block and one upcoming block | Renders the Now top bar, current-session title, countdown readout, three runway badges, and the coming-up-next section sourced from schedule data | Screen Contracts: Now; Data Flow; Task 3 `NowScreen` |

### Edge cases

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Recurrence expansion ignores invalid weekday inputs | A block whose recurrence list contains duplicates, `0`, and `8`, with any positive day count | Invalid day values are ignored, duplicates do not create duplicate occurrences, and only valid ISO weekdays are emitted | Data Model `recurrence`; Domain Layer recurrence expansion; Task 3 `expandRecurrence` |
| 2 | Zero or negative expansion windows return no occurrences | Any block with `days = 0` or a negative `days` value | Returns an empty array instead of inventing dates | Domain Layer recurrence expansion; Task 3 `expandRecurrence` |
| 3 | Active-block boundaries are handled precisely | A block where `now` matches the exact start time and another check where `now` matches the exact end time | Start time counts as active; end time does not | Screen Contracts: Now; Domain Layer active block derivation; Task 3 `getActiveBlock` |
| 4 | Step timing still works around midnight | A block occurrence that ends shortly after midnight | `T15` and `T5` can fall on the previous calendar day while `T0` stays at the occurrence end time | Product Behavior runway steps; Domain Layer runway-step timing; Task 3 `getRunwayStepTimes` |
| 5 | Empty storage does not break the schedule hook or the screen | `loadBlocks()` resolves to an empty array | The hook reports no active or next block, and the Now screen shows `Your next block starts soon.` and `Nothing scheduled today.` instead of crashing | Screen Contracts: Now; Storage and Orchestration Layer; Task 3 `useTodaySchedule` and `NowScreen` |
| 6 | Notification request generation skips step times already in the past | A runway-enabled block whose T-15 time is before `now` but T-5 and T-0 are still ahead | Only the still-future step requests are returned | Testing Strategy notification-layer mapping; Task 3 `buildNotificationRequests` |

### Error conditions

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Missing block ids resolve safely | Call `loadBlockById()` with an id that is not present in storage | Returns `null` rather than a partial block or an exception | Storage and Orchestration Layer; Task 3 `loadBlockById` |
| 2 | Storage read failures surface through the schedule hook | Make `loadBlocks()` throw a storage read error | `useTodaySchedule()` sets `error`, stops loading, and exposes no active or next block state | Error Handling; Task 3 `useTodaySchedule` |

### Integration points

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Replace the stale Task 2 stub-screen expectation for Now | Render `NowScreen` using the same import path that `__tests__/app/stubScreens.test.tsx` used for the old placeholder | The screen asserts authored Now content and schedule sections, not the old placeholder label | Screen Contracts: Now; Task 3 `NowScreen` |
| 2 | Storage, schedule derivation, and the Now screen work together end to end | Seed real block data through `blocksStorage`, let `useTodaySchedule()` load it, then render the Now screen | The screen shows the current block title, time remaining, runway statuses, and the next block using data loaded from storage rather than hardcoded props | Data Flow; Screen Contracts: Now; Task 3 end-to-end path |
| 3 | Countdown and badge state stay aligned as time advances | Render the Now screen with an active block whose T-15, T-5, and T-0 boundaries are near the current time, then advance the clock | The remaining-time display decreases, and the visible badge state changes at the expected runway boundary | Product Behavior runway steps; Screen Contracts: Now; Task 3 `NowScreen` |
| 4 | The Now screen remains readable on a narrow viewport | Render the Now screen in a small mobile viewport with active and next block data present | The authored headings, countdown, runway badges, and next-block section remain visible and usable without layout collapse | UI and Content Checks; Screen Contracts: Now |
| 5 | Badge semantics remain consistent between the shared component and the screen | Render `RunwayStepBadge` separately and as part of the Now screen with the same schedule state | The badge label and status treatment shown in the screen match the shared badge component contract | Shared Components; Screen Contracts: Now; Task 3 `RunwayStepBadge` and `NowScreen` |

---

## Gaps flagged

None. Task 3 explicitly defines the `getNextBlock` lookahead horizon, the `getActiveBlock` overlap tie-break, and the empty-state copy.

## Cases requiring domain knowledge

None.
