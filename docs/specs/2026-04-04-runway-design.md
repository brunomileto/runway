# Runway — App Design Spec

**Date:** 2026-04-04
**Status:** Approved

---

## What Is Being Built and Why

Runway is a mobile-only iOS app that helps users transition between scheduled time blocks using a structured 3-step runway. The core problem it solves is not planning — it is the moment of switching: starting something necessary but unpleasant, and stopping something enjoyable that tends to trap attention.

A standard calendar alarm is too weak here. It fires once, can be silenced by Focus or mute, and gives no lead-up signal. Runway replaces this by scheduling three alarms per block — at T-15, T-5, and T-0 minutes before the block ends — through Apple's EventKit alarm system. Because these are native iOS alarms, they pierce silent mode and Focus. Each alarm plays a distinct sound chosen from a hand-built library grouped by intensity (Gentle, Clear, Firm).

**V1 scope:** weekly time blocks with per-block runway configuration, a built-in sound library, a Now screen showing the active block and next transition, a Weekly Setup screen for block management, and a Sounds screen for previewing and assigning sounds. All data is stored on device. No backend, no web, no sync, no AI.

**V1 is not:** a calendar replacement, a reporting tool, or a customization platform.

---

## Design Files

**Location:** `designs/html/`

The following files are the authoritative visual reference for all screens. They are 100% pixel-perfect and complete. The spec does not re-describe visual layout, colors, or typography — the design files are the single source of truth for those concerns. Implementers must match them exactly.

| File | Covers |
|---|---|
| `DESIGN.md` | Design system: color tokens, typography scale, spacing scale, elevation, and border-radius values |
| `Now View.html` | Now tab screen: active block card, time remaining, next block preview, next runway step badge |
| `Blocks Editor.html` | Block editor screen (create and edit): all fields, runway config per-step toggles, sound assignment |
| `Sounds Picker.html` | Sounds tab screen: grouped sound list, inline preview player, sound assignment |
| `Weekly Setup 1.html` | Header reference for the Weekly screen: week number display, 7-day strip with weekends dimmed, no capacity bar |
| `Weekly Setup 2.html` | Block list reference for the Weekly screen: spacious rows, large serif block titles, colored category pips |

**Weekly screen is a specified hybrid:**

The Weekly tab screen combines elements from both Weekly Setup files. Implementers must use:

- Header: from `Weekly Setup 1.html` — week number + 7-day day strip with weekends dimmed. The capacity bar visible in Setup 1 is omitted entirely.
- Block list: from `Weekly Setup 2.html` — spacious rows, large serif titles, colored category pips.
- Block metadata on each row: from `Weekly Setup 1.html` — timer icon + duration + category badge.
- FAB: color matches the active tab accent color (as established in `DESIGN.md`).
- Tab bar: Now / Blocks / Weekly / Sounds (four tabs in this order).

All other screens (Now, Blocks Editor, Sounds Picker) follow their single reference file without hybrid rules.

---

## Architecture

The app is divided into four layers. Each layer communicates strictly downward — no layer imports from a layer above it.

```
┌─────────────────────────────────────────────────────┐
│  React Native UI  (screens, hooks, components)      │
│  NativeWind for styling                             │
├──────────────────────┬──────────────────────────────┤
│  Storage             │  Native Alarm Bridge         │
│  AsyncStorage        │  Expo Modules API + Swift    │
├──────────────────────┴──────────────────────────────┤
│  Domain                                             │
│  Pure TypeScript — no React, no device APIs        │
└─────────────────────────────────────────────────────┘
```

**Domain layer** (`src/domain/`) — pure TypeScript. Types, pure functions (block lookups, overlap detection, runway step calculation, alarm request construction), and the static sound catalog. This layer has zero imports from React, AsyncStorage, or native modules. It can be imported by any future product (web, backend) without modification.

**Storage layer** (`src/storage/`) — wraps `@react-native-async-storage/async-storage`. Contains store modules for blocks, settings, and sound profile assignments. Imports from domain (types only). Never imported by domain.

**React Native UI layer** (`src/hooks/`, `src/components/`, `app/`) — screens (Expo Router file-based), hooks, and shared components. Uses NativeWind for styling. Hooks read from storage and expose state + actions to screens. Screens are thin: they render, call hooks, and handle navigation.

**Native Alarm Bridge** (`modules/runway-alarm/`, `src/alarm/`) — an Expo Module written in Swift that wraps EventKit. The TypeScript wrapper (`AlarmBridge.ts`) is the only file in the codebase that imports the native module. The orchestrator (`alarmManager.ts`) coordinates between domain logic and the bridge without exposing native details to the UI layer.

**Key structural rule:** the domain layer never imports from storage, hooks, native modules, or React. Any file that violates this rule must be refactored before the change is accepted.

---

## Tech Stack

| Concern | Choice |
|---|---|
| Framework | React Native 0.79 |
| SDK | Expo SDK 53 |
| Navigation | Expo Router v4 (file-based) |
| Language | TypeScript 5.8 |
| Styling | NativeWind v4 |
| Local persistence | `@react-native-async-storage/async-storage` |
| Audio preview | `expo-av` |
| Native alarm bridge | Expo Modules API — Swift + EventKit |
| Linting / formatting | Biome (replaces ESLint and Prettier entirely — no `.eslintrc` or `.prettierrc` must be created) |
| Testing | Jest + React Native Testing Library |
| Dead code detection | knip (all files must be reachable from `App.tsx` import graph at all times) |

**Setup notes:**

- NativeWind v4 requires a Babel config (`babel.config.js`) — this must be set up in Task 1 before any styled components are written.
- Expo Router requires the `expo` entry in the `main` field of `package.json` (i.e., `"main": "expo-router/entry"`).
- Biome is the sole linter and formatter. No ESLint config file should exist at any point in the project.
- knip enforces that every file is reachable. This means stubs must be created for all files before they are filled in.

---

## Data Model

All types live in `src/domain/types.ts`. This file is the canonical contract for every layer.

```ts
// Block categories — drives color coding and pip colors in Weekly view
export type BlockCategory = 'DEEP_WORK' | 'RECOVERY' | 'COLLABORATION' | 'GROUNDED';

// The three runway steps
export type RunwayStep = 'T15' | 'T5' | 'T0';

// Per-step configuration attached to a block
export interface RunwayStepConfig {
  soundId: string;   // references Sound.id in the sound catalog
  enabled: boolean;  // user can disable individual steps
}

// Full runway configuration for one block
export interface RunwayConfig {
  t15: RunwayStepConfig;
  t5: RunwayStepConfig;
  t0: RunwayStepConfig;
}

// A single time block
export interface Block {
  id: string;                   // UUID, assigned at creation
  title: string;                // display name
  category: BlockCategory;
  startTime: string;            // "HH:MM" in 24-hour local time
  endTime: string;              // "HH:MM" in 24-hour local time
  recurrence: number[];         // ISO weekday numbers (1 = Monday … 7 = Sunday); empty = one-time
  runwayConfig: RunwayConfig;
  alarmIds: string[];           // EventKit alarm identifiers; updated after scheduling
}

// A sound in the built-in library
export type SoundGroup = 'GENTLE' | 'CLEAR' | 'FIRM';

export interface Sound {
  id: string;
  name: string;
  group: SoundGroup;
  assetPath: string;  // relative path to the bundled audio asset
}

// App-level settings
export interface AppSettings {
  defaultSoundProfileId: string | null;  // Sound.id used as default for new blocks
  onboardingComplete: boolean;
  volume: number;           // 0.0 – 1.0, applies to preview playback
  hapticsEnabled: boolean;
  fadeInEnabled: boolean;   // whether alarm sounds fade in over ~3 seconds
}

// Alarm request sent from runwayScheduler to the native bridge
export interface AlarmRequest {
  blockId: string;         // the Block this alarm belongs to
  step: RunwayStep;        // which runway step this alarm fires for
  scheduledAt: string;     // ISO 8601 datetime string for when the alarm fires
  soundId: string;         // which sound to play (passed to native layer for reference)
}

// Result returned by the native bridge after scheduling
export interface AlarmResult {
  step: RunwayStep;        // which step this result is for
  alarmId: string;         // EventKit alarm identifier; stored on the Block
  success: boolean;
  errorCode: string | null; // null on success; a string error code on failure
}
```

**Design decisions:**

- `startTime` / `endTime` are plain `"HH:MM"` strings. Date resolution (which actual calendar day a block applies to) is handled by domain functions at runtime, not stored.
- `recurrence` uses ISO weekday numbers so Monday = 1 is unambiguous. An empty array means the block has no recurring days; one-time blocks are handled separately.
- `alarmIds` are written back to the block after the alarm bridge confirms scheduling. They are the source of truth for which EventKit events to delete or update.
- `RunwayConfig` uses lowercase keys (`t15`, `t5`, `t0`) to match idiomatic TypeScript object key casing. The `RunwayStep` union type uses uppercase strings (`'T15'` etc.) for use as discriminants and display labels.
- `AlarmRequest` and `AlarmResult` are bridge protocol types; they live in `types.ts` so both domain and alarm layers can import them without circular dependencies.

---

## Components

### Screens (Expo Router)

| File | Purpose |
|---|---|
| `app/_layout.tsx` | Root layout. Wraps the app in `PermissionGate`. Runs platform version check on mount and redirects to an unsupported-device screen if the check fails. |
| `app/index.tsx` | Redirect to `/(tabs)/now` on mount. No UI. |
| `app/(tabs)/_layout.tsx` | Tab navigator with four tabs: Now, Blocks, Weekly, Sounds. Tab accent colors follow `DESIGN.md`. |
| `app/(tabs)/now.tsx` | Now screen. Renders active block card, time remaining, next block preview, and next runway step badge. Calls `useBlocks` to get blocks, passes them to `useTodaySchedule`. |
| `app/(tabs)/blocks.tsx` | Blocks tab. Lists all blocks. Tapping a block navigates to the block editor. FAB navigates to the editor in create mode. |
| `app/(tabs)/weekly.tsx` | Weekly screen (hybrid layout per Design Files section). Displays the 7-day strip and block list for the selected day. |
| `app/(tabs)/sounds.tsx` | Sounds screen. Grouped list of all sounds with inline preview. Tapping a sound assigns it as the default. |
| `app/block/[id].tsx` | Block editor. Handles both create (`id = "new"`) and edit. Fields: title, category, start time, end time, recurrence days, per-step runway toggles with sound picker, save/delete. |
| `app/onboarding.tsx` | First-launch screen. Explains what alarm permission is used for. Requests permission via `useAlarmPermission`. Gates entry to the main app. |

### Shared UI Components (`src/components/`)

| File | Purpose |
|---|---|
| `BlockCard.tsx` | Card showing block title, category badge, time range, and time remaining. Used on the Now screen and block list. |
| `RunwayStepBadge.tsx` | Small badge labelling the next runway step (T-15 / T-5 / T-0) and its scheduled time. |
| `SoundRow.tsx` | Single row in the Sounds screen: sound name, group label, and a preview play/stop button. |
| `ConflictBanner.tsx` | Banner rendered when two blocks overlap. Names both conflicting blocks and links to the editor for the newer one. |
| `PermissionGate.tsx` | Renders either its `children` or an alarm-required error view, depending on the permission state passed via props. Has no internal data fetching — accepts permission state as a prop. |
| `CategoryPip.tsx` | Small colored dot used in the Weekly block list to indicate block category. Color values come from `DESIGN.md` tokens. |

### Hooks (`src/hooks/`)

| File | Purpose |
|---|---|
| `useBlocks.ts` | Reads all blocks from `blockStore`. Exposes `blocks`, `createBlock`, `updateBlock`, `deleteBlock`. Each mutating action calls `alarmManager` to re-schedule or cancel alarms after storage is updated. |
| `useTodaySchedule.ts` | Accepts `blocks: Block[]` as a parameter. Derives `activeBlock`, `nextBlock`, `timeUntilEnd`, and `nextRunwayStep` from current time + today's blocks. Sets up a 1-second interval internally and clears it on unmount. Does not read from storage — the caller passes in the blocks already in memory from `useBlocks`. |
| `useSoundPreview.ts` | Manages playback state for a single sound via `expo-av`. Exposes `play(sound: Sound)`, `stop()`, and `isPlaying: boolean`. Only one sound plays at a time — calling `play` while another sound is playing stops the previous one first. |
| `useAlarmPermission.ts` | Calls `AlarmBridge.requestPermission()` once and tracks the result as `'granted' | 'denied' | 'unknown'`. Returns the status and a `requestPermission` function for retry. |

### Domain Modules (`src/domain/`)

| File | Purpose |
|---|---|
| `types.ts` | Canonical TypeScript types (see Data Model section). |
| `blockUtils.ts` | Pure functions: `getActiveBlock(blocks, now)`, `getNextBlock(blocks, now)`, `getTimeUntilEnd(block, now)`, `getNextRunwayStep(block, now)`, `detectOverlaps(blocks)`. All functions are deterministic — no side effects. |
| `soundLibrary.ts` | Static catalog of all bundled sounds. Exported as `SOUNDS: Sound[]`. No device APIs. Grouped by `SoundGroup`. |
| `runwayScheduler.ts` | `buildAlarmRequests(block: Block, date: Date): AlarmRequest[]` — pure function that returns the alarm request objects (one per enabled step) that must be sent to the bridge. Returns an empty array for any disabled step, skipping it entirely. |

### Native Bridge (`src/alarm/` and `modules/runway-alarm/`)

| File | Purpose |
|---|---|
| `src/alarm/AlarmBridge.ts` | TypeScript wrapper around the native module. The only file that imports `NativeModules` or the Expo module. Exports: `requestPermission(): Promise<'granted' \| 'denied'>`, `scheduleAlarms(requests: AlarmRequest[]): Promise<AlarmResult[]>`, `cancelAlarms(alarmIds: string[]): Promise<void>`. |
| `src/alarm/alarmManager.ts` | Orchestrator. `scheduleForBlock(block: Block, date: Date): Promise<void>` — calls `runwayScheduler`, calls `AlarmBridge.scheduleAlarms`, writes returned `alarmIds` back to storage on success. `cancelForBlock(block: Block): Promise<void>` — calls `AlarmBridge.cancelAlarms` with the block's stored alarm IDs and clears them from storage. |
| `modules/runway-alarm/ios/RunwayAlarmModule.swift` | Expo Module written in Swift. Wraps EventKit. Implements `requestPermission`, `scheduleAlarms`, and `cancelAlarms`. Minimum deployment target: iOS 26. |
| `modules/runway-alarm/index.ts` | JS entry point. Re-exports the typed native module so TypeScript can resolve it. |

### Platform Guard (`src/platform/`)

| File | Purpose |
|---|---|
| `platformGuard.ts` | `isPlatformSupported(): boolean` — returns `true` only when `Platform.OS === 'ios'` and `parseInt(Platform.Version, 10) >= 26`. `PlatformUnsupportedError` — exported error class with `platform` and `version` properties. |

---

## Data Flow

### 1. App startup

1. `app/_layout.tsx` mounts and calls `isPlatformSupported()`.
2. If unsupported, renders a static error screen. No further initialization.
3. If supported, renders `PermissionGate` with state from `useAlarmPermission`.
4. If permission is `'denied'`, `PermissionGate` shows the alarm-required error view.
5. If permission is `'granted'`, `PermissionGate` renders children (the main tab navigator).
6. If permission is `'unknown'` (first launch), `app/onboarding.tsx` is shown, which calls `requestPermission()`.
7. `useBlocks` loads all blocks from `blockStore` (AsyncStorage) and holds them in state.

### 2. Create or edit a block

1. User opens `app/block/[id].tsx` (via FAB for create, or block tap for edit).
2. On save, the screen calls `useBlocks.createBlock` or `useBlocks.updateBlock` with the new data.
3. The hook calls `blockStore.save(block)` to persist to AsyncStorage.
4. On storage success, the hook calls `alarmManager.scheduleForBlock(block, today)`.
5. `alarmManager` calls `runwayScheduler.buildAlarmRequests(block, today)` for the alarm payloads.
6. `alarmManager` calls `AlarmBridge.scheduleAlarms(requests)`.
7. On bridge success, `alarmManager` writes the returned `alarmIds` back to the block in storage.
8. If the bridge fails, the block is saved without alarm IDs — the error is surfaced to the UI via the hook's error state and the user sees an inline message.
9. On delete, `useBlocks.deleteBlock` calls `alarmManager.cancelForBlock(block)` before removing from storage.

### 3. Now screen live update

1. `app/(tabs)/now.tsx` calls `useBlocks()` to get the current block list.
2. The screen passes `blocks` to `useTodaySchedule(blocks)`.
3. `useTodaySchedule` sets up a `setInterval` of 1 000 ms on mount and clears it on unmount.
4. On each tick, `getActiveBlock`, `getNextBlock`, `getTimeUntilEnd`, and `getNextRunwayStep` are called with the current time and the blocks parameter.
5. Derived values (`activeBlock`, `nextBlock`, `timeUntilEnd`, `nextRunwayStep`) are set in state and re-render the screen.
6. No storage reads happen during ticks — blocks are already in memory from `useBlocks`.

### 4. Sound preview

1. User taps the play button on a `SoundRow` in the Sounds screen.
2. The screen calls `useSoundPreview.play(sound)`.
3. If another sound is currently playing, `useSoundPreview` calls `stop()` on the existing `expo-av` sound object first.
4. A new `expo-av` `Sound` object is loaded from `sound.assetPath` and played at the volume from `AppSettings`.
5. The hook sets `isPlaying = true` and updates the active sound ID so the correct row shows the stop button.
6. When playback ends naturally, the hook resets `isPlaying = false`.
7. User can tap stop to call `stop()` explicitly.

### 5. Delete a block

1. User taps delete in `app/block/[id].tsx`.
2. The screen calls `useBlocks.deleteBlock(block.id)`.
3. The hook calls `alarmManager.cancelForBlock(block)` — cancels all EventKit alarms listed in `block.alarmIds`.
4. On cancellation success (or if `alarmIds` is empty), the hook calls `blockStore.delete(block.id)`.
5. The block is removed from in-memory state and the screen navigates back.
6. If cancellation fails, the block is still deleted from storage (stale alarms will fire but are harmless), and the error is logged.

---

## Error Handling

| Scenario | Detection | User-visible response | Recovery path |
|---|---|---|---|
| EventKit permission denied | `useAlarmPermission` receives `'denied'` | `PermissionGate` renders a full-screen message explaining that the app cannot function without alarm permission, with a button to open iOS Settings | User opens Settings, grants permission, returns to app; `useAlarmPermission` re-checks on app foreground |
| Alarm scheduling failure | `AlarmBridge.scheduleAlarms` rejects or returns a result with `success: false` | Inline error on the block editor screen: "Alarms could not be scheduled — your block is saved but will not trigger reminders" | User can retry by saving the block again; no automatic retry |
| Overlapping blocks | `detectOverlaps(blocks)` returns a non-empty array (checked on every `useBlocks` state update) | `ConflictBanner` rendered at the top of the Now screen and the Weekly screen, naming both conflicting blocks with a link to the editor for the newer one | User edits one of the conflicting blocks to resolve the overlap |
| AsyncStorage failure | `blockStore` or `settingsStore` read/write throws | If read fails on startup: show a retry screen ("Could not load your data — tap to retry"). If write fails: inline error on the relevant screen, data not confirmed as saved | User retries; no silent data loss |
| Audio playback failure | `expo-av` load or play throws in `useSoundPreview` | The play button returns to its idle state; no sound plays; no crash | User can tap play again; no automatic retry |
| iOS version below 26 | `isPlatformSupported()` returns `false` in `app/_layout.tsx` | Full-screen static message: "Runway requires iOS 26 or later" with the device's current iOS version shown | No in-app recovery; user must update iOS |

---

## Testing Strategy

### What to test

**Domain logic (`src/domain/`)** — this is the most critical test surface because these are pure functions with no mocks needed:

- `blockUtils.ts`: all exported functions against a fixed set of block fixtures. Cover edge cases: no blocks, block spanning midnight, multiple overlapping blocks, all runway steps disabled.
- `runwayScheduler.ts`: given a block and a date, verify that `buildAlarmRequests` returns the correct number of requests, correct scheduled times, and correct `step` values. Verify disabled steps produce no request.
- `soundLibrary.ts`: verify the catalog is non-empty, all entries have required fields, and group values are valid `SoundGroup` members.

**Storage (`src/storage/`)** — mock `@react-native-async-storage/async-storage` with the recommended Jest mock:

- `blockStore`: round-trip save + read, delete removes the entry, read on empty storage returns an empty array.
- `settingsStore`: read on empty storage returns the default `AppSettings` values, write + read round-trip.

**Hooks (`src/hooks/`)** — use React Native Testing Library's `renderHook`:

- `useTodaySchedule`: pass a fixed block list and stub `Date.now`, verify correct `activeBlock` and `nextRunwayStep` are derived. Verify state updates on tick.
- `useAlarmPermission`: mock `AlarmBridge`, verify state transitions from `'unknown'` to `'granted'` and `'unknown'` to `'denied'`.
- `useSoundPreview`: mock `expo-av`, verify that calling `play` while already playing stops the previous sound first.

**Screens (`app/`)** — use React Native Testing Library:

- `now.tsx`: renders active block title and time remaining. Renders `ConflictBanner` when overlapping blocks are present.
- `block/[id].tsx`: save calls `useBlocks.createBlock` with correct data. Delete calls `useBlocks.deleteBlock`.
- `onboarding.tsx`: permission request button calls `requestPermission` once.

**Native bridge** — not tested by Jest. The Swift module is tested by running the app on a real device or simulator.

### What not to test

- Static rendering snapshots — they are brittle and add no coverage of logic.
- `soundLibrary.ts` asset loading — bundled assets are not available in the Jest environment.
- Implementation details of `expo-av` or `@react-native-async-storage/async-storage` — these are third-party libraries.
- The native Swift module — outside the Jest test scope.
- NativeWind styling output — CSS-in-JS output is not testable at the unit level.

---

## Constraints and Known Hurdles

**EventKit requires iOS 26+ — hard minimum.**
The `RunwayAlarmModule.swift` deployment target must be set to `26.0`. `app.json` must include `"deploymentTarget": "26.0"` under `ios`. The platform guard in `app/_layout.tsx` enforces this at runtime for any device that somehow runs the app on an earlier OS.

**NativeWind v4 requires Babel config.**
NativeWind v4 does not work with Metro's default transform. A `babel.config.js` exporting the NativeWind preset must be created in Task 1. If it is missing, styled components will render without any styles and the issue will appear as a silent visual failure, not a build error.

**Biome replaces ESLint and Prettier entirely.**
No `.eslintrc`, `.eslintrc.js`, `.eslintrc.json`, `eslint.config.js`, `.prettierrc`, or `.prettierrc.json` file should exist at any point. `make check` runs Biome. Adding an ESLint config would create a parallel linting system and cause `make check` to give false-positive results.

**knip enforces full import graph coverage.**
Every file created in the project must be reachable from `App.tsx` via the import graph. This means all files — including domain, storage, hooks, and native bridge files — must be stub-created and imported in Task 1, then filled in across subsequent tasks. A file created in a later task that is not imported from anywhere will fail `make check`.

**Expo Router requires the `expo` entry in `package.json`.**
The `main` field in `package.json` must be `"expo-router/entry"`. Using `"index.js"` or `"App.tsx"` directly will cause Expo Router's file-based routing to not initialize, resulting in a blank screen.

**Swift is the only valid language for the alarm bridge.**
The `RunwayAlarmModule` must be written in Swift. Objective-C bridging files must not be introduced. Expo Modules API natively supports Swift and requires no Objective-C bridge header for this use case.

**All data must survive app restarts.**
`Block` and `AppSettings` data is persisted to AsyncStorage. In-memory state is always derived from storage on startup. No in-memory-only state is acceptable for user data.

**The app is fully offline.**
No network calls, no remote APIs, no telemetry, no crash reporting services. If any dependency attempts to make a network request, it must be disabled or replaced.
