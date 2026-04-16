# Test Plan: Task 4 Blocks Tab, Block Editor, and Notification Scheduling

**Spec:** `thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md`
**Plan:** `thoughts/shared/plans/2026-04-05-runway-expo-notifications-plan.md` (Task 4 only)
**Date:** 2026-04-13

---

## Surface under test

- `src/hooks/useBlocks.ts`
  - `useBlocks(): { blocks: Block[]; loading: boolean; error: Error | null; saveBlock(block: Block): Promise<{ schedulingError: boolean }>; deleteBlock(id: string): Promise<void>; reload(): void }`
- `app/(tabs)/blocks.tsx`
  - `BlocksScreen(): React.JSX.Element`
- `app/block/[id].tsx`
  - `BlockEditorScreen(): React.JSX.Element`
- `src/components/BlockCard.tsx`
  - `BlockCard({ block, onPress }: { block: Block; onPress: () => void }): React.JSX.Element`
- `src/components/CategoryPill.tsx`
  - `CategoryPill({ category, selected, onPress }: { category: BlockCategory; selected: boolean; onPress: () => void }): React.JSX.Element`
- `src/components/RunwayStepRow.tsx`
  - `RunwayStepRow({ step, config, sounds, onToggle, onSoundChange }: { step: RunwayStep; config: RunwayStepConfig; sounds: Sound[]; onToggle(enabled: boolean): void; onSoundChange(soundId: string): void }): React.JSX.Element`
- `src/components/DataLoadError.tsx`
  - `DataLoadError({ onRetry }: { onRetry(): void }): React.JSX.Element`
- `src/components/SchedulingErrorBanner.tsx`
  - `SchedulingErrorBanner({ visible, onDismiss }: { visible: boolean; onDismiss(): void }): React.JSX.Element | null`
- `src/domain/sounds.ts`
  - `SOUNDS: Sound[]`
  - `getSoundById(id: string): Sound | undefined`

---

## Test cases

### Happy path

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Blocks tab renders authored empty state | Mock `useBlocks()` with `blocks: []`, `loading: false`, `error: null` | Blocks header, body copy, and empty-state copy render; FAB is present | Blocks screen groups blocks editorially and uses the floating add action |
| 2 | Blocks tab groups blocks in editorial order | Mock `useBlocks()` with blocks across `FOCUS`, `RECOVERY`, `SOCIAL`, `ANCHOR` | Sections render only for populated categories and appear in the required display order | Blocks reflect the editorial category model |
| 3 | Pressing a block routes into the editor | Render Blocks tab with one block and trigger that card press | Router is asked to open `/block/{id}` | Blocks routes into the block editor |
| 4 | Pressing the FAB routes to the new-block editor | Render Blocks tab and press the add action | Router is asked to open `/block/new` | Blocks uses the floating add action shown in the design |
| 5 | New-block editor renders all required controls | Render `app/block/[id].tsx` with `id="new"` and `useBlocks()` loaded | Title field, four category pills including `Anchor`, start/end time controls, recurrence controls, and three runway-step rows render | Block editor must include title, category, times, recurrence, per-step sound assignment, per-step toggles, and explicit Anchor option |
| 6 | Existing block loads into edit mode | Render editor with `id` for an existing block from `useBlocks()` | Screen shows edit copy, prefilled title/category/times/recurrence/runway config, and delete action | User can tap to edit an existing block |
| 7 | Saving a new block persists and schedules future notifications | Mock storage + notification layer; save a new block with enabled steps and upcoming recurrence days | `saveBlock` upserts the block, schedules enabled step notifications for the next 7 days, writes returned notification IDs, and resolves `{ schedulingError: false }` | Create block schedules local notifications at T-15, T-5, and T-0 for enabled steps |
| 8 | Editing a block replaces prior notifications cleanly | Existing block has stored `notificationIds`; save edited block | Existing notification IDs are canceled before replacement notifications are scheduled; saved block contains only new successful IDs | Editing a block replaces its previously scheduled notifications cleanly |
| 9 | Deleting a block removes it and cancels stored notifications | Existing block has stored `notificationIds`; call `deleteBlock` | Stored IDs are canceled, block is removed from storage, and local state updates | Deleting a block cancels its scheduled notifications |
| 10 | Blocks tab refreshes after returning from the editor | Render Blocks screen, simulate focus return after saved data changed in storage | `reload` path runs and the new/edited blocks are reflected on the list surface | User can create/edit blocks and then see the updated list |

### Edge cases

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | `useBlocks.saveBlock` skips disabled runway steps | Save a block with one or more `runwayConfig` steps disabled | No notification request is scheduled for disabled steps; other enabled steps still schedule | Notification requests are built for enabled runway steps only |
| 2 | `useBlocks.saveBlock` skips past runway-step times | Save a block whose occurrence yields one or more step times in the past | Only future step requests are scheduled and persisted | Scheduling model skips runway steps already in the past |
| 3 | Saving a block with no future recurrence days still persists | Save a block whose recurrence produces no occurrences within the next 7 days | Block is stored successfully with `notificationIds: []` and no scheduling error | Block remains usable even when no requests are scheduled in the rolling 7-day window |
| 4 | Category pills support all four canonical categories | Render editor and press each pill, including `Anchor` | Draft category updates correctly and exactly one pill is selected at a time | Editorial category model is implemented consistently, including Anchor |
| 5 | Recurrence toggling preserves canonical weekday order | Toggle recurrence days in non-sorted order | Saved draft recurrence stays unique and ordered as ISO weekdays `[1..7]` | Recurrence day selection is part of the block editor model |
| 6 | Sound picker uses the authored catalog | Render runway rows with `SOUNDS` and change each step sound | Selected sound label changes to one of the defined catalog entries; unknown IDs fall back safely | Block editor supports per-step sound assignment using the authored sound archive |

### Error conditions

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Load failure shows retryable Blocks error state | Mock `useBlocks()` with `error` and a retry handler | Blocks tab renders `DataLoadError` instead of the list and retry action calls `reload` | Retryable data-load failure state is required |
| 2 | Scheduling failure does not discard the saved block | Mock one or more `scheduleNotification` calls to fail while storage write succeeds | `saveBlock` still persists the block, returns `{ schedulingError: true }`, and retains only successful notification IDs | Scheduling failure keeps the block save and surfaces a non-blocking failure |
| 3 | Editor shows non-blocking scheduling failure treatment | Render editor, save block, and have `saveBlock` resolve `{ schedulingError: true }` | `SchedulingErrorBanner` becomes visible, is dismissible, and auto-dismisses after the configured timeout | Non-blocking scheduling failure treatment after block save |
| 4 | Notification cancellation failure during save does not block editing | Mock `cancelNotifications` to throw for an existing block during save | Save proceeds, replacement scheduling still runs, and storage still updates | Existing notification IDs are canceled if present; cancellation failure is non-fatal |
| 5 | Notification cancellation failure during delete does not block deletion | Mock `cancelNotifications` to throw during delete | Block is still removed from storage and local state; deletion remains usable | Delete flow continues even if notification cancellation fails |

### Integration points

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | `useBlocks` integrates storage, recurrence expansion, and notification scheduling | Mock `loadBlocks`, `saveBlocks`, `cancelNotifications`, `scheduleNotification`, and use a block with multiple recurrence days | Hook calls the layers in the correct order: load -> cancel -> expand next 7 days -> build requests -> schedule -> persist updated block array | Create/Edit block data flow |
| 2 | Blocks card subtitle reflects recurrence count and duration | Render `BlockCard` with representative start/end times | Subtitle shows `Xd/wk • Ym`; chevron starts hidden and reveals when pressed | Blocks list row design and category-aware block presentation |
| 3 | Runway step row integrates step metadata, toggle, and sound selection | Render `RunwayStepRow` for `T15`, `T5`, `T0` | Correct authored labels render and invoking toggle/sound actions passes the correct values upstream | Per-step enable/disable and sound assignment |
| 4 | Editor save success returns to the previous screen | Mock `saveBlock` success with `{ schedulingError: false }` and press save | Router `back()` is called after the block is saved | User can save changes from the editor |
| 5 | Editor delete returns to the previous screen | Mock `deleteBlock` success and press delete | Router `back()` is called after deletion | User can delete an existing block from the editor |

---

## Gaps flagged

- The spec requires a non-blocking message when notification cancellation fails during delete, but Task 4’s plan only defines a concrete save-time `SchedulingErrorBanner`. The current implementation continues deletion without a user-visible message. Tests should cover the non-blocking continuation behavior now, but the exact delete-failure UI treatment remains underspecified at the Task 4 level.
- The spec says scheduling failure is non-blocking after save, but it does not state explicitly whether the editor should stay open with a banner or navigate back while surfacing the failure elsewhere. The current implementation keeps the editor open and shows the banner there.

---

## Cases requiring domain knowledge

- None beyond the ambiguities above. The required category model, recurrence semantics, and notification-window behavior are sufficiently specified for Task 4.
