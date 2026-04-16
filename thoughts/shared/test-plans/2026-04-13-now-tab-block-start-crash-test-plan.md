# Test Plan: Now Tab Block-Start Crash Fix

**Spec:** thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md  
**Date:** 2026-04-13

---

## Surface under test

- `useBlocks()` in `src/hooks/useBlocks.ts`
- `useTodaySchedule()` in `src/hooks/useTodaySchedule.ts`
- `NowScreen` in `app/(tabs)/now.tsx`
- `BlocksScreen` in `app/(tabs)/blocks.tsx` only as a smoke check that the updated hook contract still renders

---

## Test cases

### Happy path

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | A block-change notification causes `useBlocks` to reload the latest block list | Mount `useBlocks`, then emit an external change notification after the initial load | Hook ends with the refreshed block list and clears any previous load error | Storage and orchestration layer reloads blocks after edits/deletes |
| 2 | `useTodaySchedule` recomputes active and next blocks after a block change at the exact start boundary | Mount `useTodaySchedule` with a block that is about to start, advance the clock to the block start, then emit a change notification with edited block data | The hook updates `currentTime`, recomputes the active block, and reflects the edited block state | Foreground refresh and today-schedule derivation stay in sync with block edits |
| 3 | `NowScreen` renders countdown and runway status from the schedule clock instead of raw system time | Mock `useTodaySchedule` to return a boundary `currentTime` that differs from `jest` system time | Countdown text and runway badges reflect the mocked schedule clock state | Now view shows active block, time remaining, and runway progression |
| 4 | `BlocksScreen` still renders the authored blocks surface with the updated hook API | Mock `useBlocks` and render the tab screen | The screen renders the expected authored empty state and does not require focus-driven refresh behavior | Blocks tab stays usable under the current shell |

### Edge cases

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | Stale reloads are ignored when multiple block-change notifications overlap | Trigger two reloads, make the first one resolve last | The later result wins and the stale result does not overwrite it | Storage/orchestration must remain race-safe |
| 2 | Countdown at the start boundary does not drift from the hook-provided clock | Provide `currentTime` exactly at block start while system time is earlier | The displayed countdown is computed from `currentTime`, not the test runner clock | Now view is driven by the schedule clock |
| 3 | A block-change notification at the start boundary produces the edited block, not the stale one | Load original block data, then notify with edited data at `09:00:00` | The derived active block title and occurrence reflect the edited data | Blocks edits must be reflected immediately in Now |

### Error conditions

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | Initial block load fails in `useBlocks` | Make `loadBlocks()` reject | Hook surfaces the error and clears loading without crashing | Retryable load error state |
| 2 | Initial schedule load fails in `useTodaySchedule` | Make `loadBlocks()` reject | Hook surfaces the error, clears loading, and returns no active/next block | Retryable load error state |

### Integration points

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | Saving or editing a block emits a change signal that updates the Today schedule | Use the real `saveBlock` flow or a notification-driven hook mock, then observe `useTodaySchedule` | The Today hook recomputes without manual rerendering | Block edits should propagate through shared storage state |
| 2 | The Now screen updates from the Today hook without keeping its own clock | Render `NowScreen` with a mocked Today hook and change the hook output | The screen follows the hook’s `currentTime` and derived block data only | Single authoritative schedule clock |
| 3 | Subscription cleanup prevents duplicate reload listeners | Mount and unmount `useBlocks` or `useTodaySchedule`, then emit a change notification | No extra reload is triggered after unmount | Shared block-change signal must be lifecycle-safe |

---

## Gaps flagged

- The current tests cover the primary regression path well, but they do not explicitly verify listener cleanup on unmount.
- The current tests do not assert that a hook ignores its own change signal after save/delete; that is a useful guard against reload loops, even if it is not the original crash.
- The `NowScreen` boundary test is good, but it is still a screen-level mock. A full integration-style test would better prove that a real block-change notification updates the rendered countdown without a manual rerender.

## Cases requiring domain knowledge

- None for this bugfix. The behavior is driven by the spec’s local-notification and schedule-clock requirements, and the remaining questions are test-design choices rather than product-rule ambiguities.

