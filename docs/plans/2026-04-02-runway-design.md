# Runway Design Implementation Plan

**Goal:** Build a mobile-only iOS app that helps users transition between time blocks using a structured 3-step runway (T-15, T-5, T-0) with intentional sounds that break through silent mode and Focus via Apple's alarm system.

**Architecture:** The app is split into four clear layers: a domain model layer (pure TypeScript, screen-free), a local persistence layer (AsyncStorage), a React Native UI layer (screens and hooks), and a native iOS alarm bridge (Expo Module / Swift). The domain layer is kept free of React and device APIs so a future web or backend product can import the same types and logic. Navigation uses Expo Router (file-based), and the native alarm bridge is an Expo Module written in Swift that wraps `EventKit` (iOS 26+).

**Tech Stack:** React Native 0.79, Expo SDK 53, Expo Router v4, TypeScript 5.8, AsyncStorage (`@react-native-async-storage/async-storage`), Expo Modules API (Swift bridge), `expo-av` for sound preview, Biome for lint/format, Jest + React Native Testing Library for tests.

**Files:**

- Create: `src/domain/types.ts` — canonical TypeScript types for Block, RunwayConfig, SoundProfile, and RunwayStep; shared contract for all layers
- Create: `src/domain/blockUtils.ts` — pure functions: active block lookup, next block lookup, runway step time calculation, overlap detection
- Create: `src/domain/soundLibrary.ts` — static sound catalog with group metadata (Gentle / Clear / Firm); no device APIs
- Create: `src/domain/runwayScheduler.ts` — pure function that maps a Block into the three RunwayAlarmRequest objects that must be sent to the alarm bridge
- Create: `src/storage/storageKeys.ts` — string constants for all AsyncStorage keys
- Create: `src/storage/blockStore.ts` — read/write/delete for weekly blocks and per-day exceptions; wraps AsyncStorage
- Create: `src/storage/settingsStore.ts` — read/write for app settings (defaultSoundProfileId, onboardingComplete)
- Create: `src/storage/soundProfileStore.ts` — read/write for per-block sound profile assignments
- Create: `src/alarm/AlarmBridge.ts` — TypeScript interface and NativeModule wrapper; the only file that imports the native module
- Create: `src/alarm/alarmManager.ts` — orchestrates scheduling: reads blocks, calls runwayScheduler, calls AlarmBridge; handles bridge failure
- Create: `modules/runway-alarm/ios/RunwayAlarmModule.swift` — Expo Module in Swift; wraps EventKit to create/update/delete alarms; declares permission request
- Create: `modules/runway-alarm/ios/RunwayAlarmModule.podspec` — CocoaPods spec for the native module
- Create: `modules/runway-alarm/index.ts` — JS entry point for the Expo module; re-exports the typed native module
- Create: `src/hooks/useBlocks.ts` — React hook; reads all blocks from blockStore and provides create/update/delete actions
- Create: `src/hooks/useTodaySchedule.ts` — React hook; derives activeBlock, nextBlock, nextRunwayStep from current time + blocks
- Create: `src/hooks/useSoundPreview.ts` — React hook; plays and stops a sound file via expo-av
- Create: `src/hooks/useAlarmPermission.ts` — React hook; calls AlarmBridge.requestPermission and tracks granted/denied/unknown status
- Create: `app/_layout.tsx` — Expo Router root layout; wraps the app in a permission gate and navigation container; replaces placeholder App.tsx entry point
- Create: `app/index.tsx` — redirect to `/(tabs)/today` on mount
- Create: `app/(tabs)/_layout.tsx` — tab navigator with three tabs: Today, Week, Sounds
- Create: `app/(tabs)/today.tsx` — Today view screen: active block card, time remaining, next block preview, next runway step badge
- Create: `app/(tabs)/week.tsx` — Weekly setup screen: scrollable list of days, block chips per day, add/edit/delete blocks
- Create: `app/(tabs)/sounds.tsx` — Sound profile picker screen: grouped sound list with inline preview player
- Create: `app/block/[id].tsx` — Block editor screen (create or edit); fields: name, type, start time, end time, runway config, sound profile
- Create: `app/onboarding.tsx` — First-launch screen: explains alarm permission requirement, requests permission, gates entry to main app
- Create: `src/components/BlockCard.tsx` — reusable card showing block name, type badge, time range, and remaining time
- Create: `src/components/RunwayStepBadge.tsx` — small badge that labels the next runway step (T-15 / T-5 / T-0) and its scheduled time
- Create: `src/components/SoundRow.tsx` — single row in the sound picker: sound name, group label, preview play button
- Create: `src/components/ConflictBanner.tsx` — banner rendered when two blocks overlap; names both conflicting blocks
- Create: `src/components/PermissionGate.tsx` — renders either children or the alarm-required error screen based on permission state
- Modify: `App.tsx` — remove boilerplate body; delegate to Expo Router entry (keep file as the Expo `main` entry shim only)
- Modify: `app.json` — add `ios.bundleIdentifier`, set `plugins` to include the runway-alarm Expo module, add `platforms: ["ios"]`
- Modify: `package.json` — add `@react-native-async-storage/async-storage`, `expo-router`, `expo-av`; add path alias `~` → `src/`

---

### Task 1: Domain types

**Files:**
- `src/domain/types.ts` — create

**What to build:**

`src/domain/types.ts`:
- `BlockType` — `'Anchor' | 'Container' | 'Flow'`
- `RunwayStepKey` — `'T15' | 'T5' | 'T0'`
- `SoundGroup` — `'Gentle' | 'Clear' | 'Firm'`
- `Sound` — `{ id: string; name: string; group: SoundGroup; assetPath: string }`
- `RunwayStepConfig` — `{ soundId: string; message: string }`
- `RunwayConfig` — `{ T15: RunwayStepConfig; T5: RunwayStepConfig; T0: RunwayStepConfig }`
- `Block` — `{ id: string; name: string; type: BlockType; startTime: string; endTime: string; recurringDays: number[]; runwayConfig: RunwayConfig; soundProfileId: string | null }`
  - `startTime` and `endTime` are ISO 8601 time-of-day strings in `HH:mm` format (24-hour), no date component
  - `recurringDays` is an array of ISO weekday numbers: 1 = Monday … 7 = Sunday (ISO 8601)
- `BlockException` — `{ blockId: string; date: string; override: Partial<Block> | null }` — `null` override means the block is cancelled on that date; `date` is `YYYY-MM-DD`
- `DaySchedule` — `{ date: string; blocks: Block[] }` — resolved blocks for a single day after applying exceptions
- `AlarmRequest` — `{ alarmId: string; blockId: string; stepKey: RunwayStepKey; scheduledAt: string }` — `scheduledAt` is a full ISO 8601 datetime string
- `AlarmResult` — `{ alarmId: string; success: boolean; errorCode: string | null }`
- `SoundProfileAssignment` — `{ blockId: string; T15: string; T5: string; T0: string }` — values are `Sound.id`
- `AppSettings` — `{ defaultSoundProfileId: string | null; onboardingComplete: boolean }`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 2: Sound library catalog

**Files:**
- `src/domain/soundLibrary.ts` — create

**What to build:**

`src/domain/soundLibrary.ts`:
- `SOUNDS: Sound[]` — exported constant array; exactly 9 entries (3 per group): 3 Gentle, 3 Clear, 3 Firm. Each entry has a stable `id` string (e.g. `'gentle-chime-1'`), a human readable `name`, its `SoundGroup`, and an `assetPath` pointing to a bundled asset under `assets/sounds/`. (The actual audio files are placed alongside this task; only the catalog is defined here.)
- `getSoundById(id: string): Sound | undefined` — looks up a sound from `SOUNDS` by id
- `getSoundsByGroup(group: SoundGroup): Sound[]` — returns all sounds for a given group, in the order they appear in `SOUNDS`
- `DEFAULT_SOUND_PROFILE: Pick<SoundProfileAssignment, 'T15' | 'T5' | 'T0'>` — exported constant: `{ T15: 'gentle-chime-1', T5: 'clear-bell-1', T0: 'firm-tone-1' }`. These ids must match entries in `SOUNDS`.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 3: Block domain utilities

**Files:**
- `src/domain/blockUtils.ts` — create

**What to build:**

`src/domain/blockUtils.ts`:

All functions are pure; they receive data, return data, and never touch storage or device APIs.

- `parseTimeOfDay(hhmm: string): { hours: number; minutes: number }` — splits an `HH:mm` string into numeric parts; throws `Error('Invalid time format')` if the string does not match `HH:mm` with valid 0-23 / 0-59 values
- `toMinutes(hhmm: string): number` — converts `HH:mm` to total minutes since midnight using `parseTimeOfDay`
- `minutesToHHMM(minutes: number): string` — converts total minutes since midnight back to `HH:mm`, zero-padded; throws `Error('minutes out of range')` if value is negative or >= 1440
- `resolveBlocksForDate(date: string, recurringBlocks: Block[], exceptions: BlockException[]): Block[]` — applies exceptions to recurring blocks for a given `YYYY-MM-DD` date:
  > 1. Filter `recurringBlocks` whose `recurringDays` includes the ISO weekday of `date`.
  > 2. For each block, check if an exception exists with matching `blockId` and `date`.
  > 3. If exception.override is `null`, exclude the block entirely.
  > 4. If exception.override is a `Partial<Block>`, merge it over the recurring block (spread: `{ ...block, ...override }`).
  > 5. Return the resulting array sorted ascending by `startTime` (by `toMinutes`).
- `getActiveBlock(blocks: Block[], nowHHMM: string): Block | undefined` — returns the first block whose `startTime <= nowHHMM < endTime`; if multiple match (should not happen in valid data), returns the first one in the sorted array
- `getNextBlock(blocks: Block[], nowHHMM: string): Block | undefined` — returns the first block whose `startTime > nowHHMM`; operates on the sorted array
- `detectOverlaps(blocks: Block[]): Array<[Block, Block]>` — returns every pair of blocks where one block's time range overlaps another's:
  > Two blocks overlap when `toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime)`.
  > Each overlapping pair is returned once (not both orderings).
- `getRunwayStepTime(block: Block, stepKey: RunwayStepKey): string` — returns the `HH:mm` at which the step alarm fires:
  > - `T15`: `block.endTime` minus 15 minutes
  > - `T5`: `block.endTime` minus 5 minutes
  > - `T0`: `block.endTime`
  > Uses `toMinutes` and `minutesToHHMM`. If the computed time would be before `block.startTime` (e.g. a very short block), clamp it to `block.startTime` and do not throw.
- `getNextRunwayStep(block: Block, nowHHMM: string): { stepKey: RunwayStepKey; scheduledHHMM: string } | undefined` — returns the earliest runway step for `block` whose scheduled time is still in the future relative to `nowHHMM`; returns `undefined` if all steps have already passed

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 4: Runway scheduler

**Files:**
- `src/domain/runwayScheduler.ts` — create

**What to build:**

`src/domain/runwayScheduler.ts`:
- `buildAlarmRequests(block: Block, date: string): AlarmRequest[]` — returns exactly three `AlarmRequest` objects (T15, T5, T0) for a given block on a given calendar date:
  > For each `RunwayStepKey` in `['T15', 'T5', 'T0']`:
  > 1. Call `getRunwayStepTime(block, stepKey)` to get the `HH:mm` of the step.
  > 2. Combine `date` (`YYYY-MM-DD`) and the step `HH:mm` into a full ISO 8601 datetime string: `${date}T${hhmm}:00`.
  > 3. Build `alarmId` as `${block.id}-${stepKey}-${date}` — this id is stable and idempotent for the same block/step/date triple.
  > 4. Return `{ alarmId, blockId: block.id, stepKey, scheduledAt }`.
  > Returns all three even if a step time has already passed; the caller (alarmManager) decides whether to skip past steps.
- `filterFutureRequests(requests: AlarmRequest[], nowISO: string): AlarmRequest[]` — returns only requests whose `scheduledAt` is strictly after `nowISO` (ISO datetime string comparison using `new Date()`)

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 5: Local storage layer

**Files:**
- `src/storage/storageKeys.ts` — create
- `src/storage/blockStore.ts` — create
- `src/storage/settingsStore.ts` — create
- `src/storage/soundProfileStore.ts` — create
- `package.json` — modify (add `@react-native-async-storage/async-storage`)

**What to build:**

`src/storage/storageKeys.ts`:
- `STORAGE_KEYS` — exported constant object:
  ```
  {
    BLOCKS: '@runway/blocks',
    BLOCK_EXCEPTIONS: '@runway/block_exceptions',
    SETTINGS: '@runway/settings',
    SOUND_PROFILES: '@runway/sound_profiles',
  }
  ```

`src/storage/blockStore.ts`:
- `loadBlocks(): Promise<Block[]>` — reads `STORAGE_KEYS.BLOCKS`; returns `[]` if key is absent; throws `StorageReadError` (defined below) if JSON parsing fails
- `saveBlocks(blocks: Block[]): Promise<void>` — serializes and writes to `STORAGE_KEYS.BLOCKS`
- `loadBlockExceptions(): Promise<BlockException[]>` — reads `STORAGE_KEYS.BLOCK_EXCEPTIONS`; returns `[]` if absent; throws `StorageReadError` on parse failure
- `saveBlockExceptions(exceptions: BlockException[]): Promise<void>` — serializes and writes to `STORAGE_KEYS.BLOCK_EXCEPTIONS`
- `StorageReadError` — exported class extending `Error`; constructor takes `(key: string, cause: unknown)`; sets `message` to `'Failed to read storage key: ${key}'` and attaches `cause` as a property

`src/storage/settingsStore.ts`:
- `DEFAULT_SETTINGS: AppSettings` — `{ defaultSoundProfileId: null, onboardingComplete: false }`
- `loadSettings(): Promise<AppSettings>` — reads `STORAGE_KEYS.SETTINGS`; returns `DEFAULT_SETTINGS` if absent; throws `StorageReadError` on parse failure
- `saveSettings(settings: AppSettings): Promise<void>` — serializes and writes to `STORAGE_KEYS.SETTINGS`

`src/storage/soundProfileStore.ts`:
- `loadSoundProfiles(): Promise<SoundProfileAssignment[]>` — reads `STORAGE_KEYS.SOUND_PROFILES`; returns `[]` if absent; throws `StorageReadError` on parse failure
- `saveSoundProfiles(profiles: SoundProfileAssignment[]): Promise<void>` — serializes and writes to `STORAGE_KEYS.SOUND_PROFILES`
- `getSoundProfileForBlock(blockId: string, profiles: SoundProfileAssignment[]): SoundProfileAssignment` — finds the assignment for `blockId`; if not found, returns a default assignment using `DEFAULT_SOUND_PROFILE` from `src/domain/soundLibrary.ts`: `{ blockId, ...DEFAULT_SOUND_PROFILE }`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 6: Native iOS alarm bridge

**Files:**
- `modules/runway-alarm/ios/RunwayAlarmModule.swift` — create
- `modules/runway-alarm/ios/RunwayAlarmModule.podspec` — create
- `modules/runway-alarm/index.ts` — create
- `src/alarm/AlarmBridge.ts` — create
- `app.json` — modify

**What to build:**

`modules/runway-alarm/ios/RunwayAlarmModule.swift`:
- Expo Module named `RunwayAlarm`; uses `ExpoModulesCore`
- `requestPermission(promise: Promise)` — calls `EKEventStore().requestFullAccessToReminders` (iOS 17+) or `requestAccess(to: .reminder)` depending on availability; resolves with `{ granted: Bool }`; rejects with `{ code: 'PERMISSION_DENIED' }` if denied
- `scheduleAlarm(alarmId: String, scheduledAt: String, title: String, promise: Promise)` — parses `scheduledAt` (ISO 8601) into a `Date`; creates an `EKReminder` in the default calendar; sets `dueDateComponents` from the parsed `Date`; sets `title`; saves via `EKEventStore`; resolves with `{ alarmId: String }`; rejects with `{ code: 'SCHEDULE_FAILED', message: String }` on any `EKEventStore` error
- `cancelAlarm(alarmId: String, promise: Promise)` — fetches reminders with `calendarItemIdentifier` matching `alarmId`; removes them; resolves with `{ alarmId: String }`; rejects with `{ code: 'CANCEL_FAILED', message: String }` on error
- `checkPermission(promise: Promise)` — synchronously checks `EKEventStore.authorizationStatus(for: .reminder)`; resolves with `{ status: 'granted' | 'denied' | 'notDetermined' | 'restricted' }`
- All four functions are registered as async functions in `func definition(appContext: AppContext) -> ModuleDefinition`
- The module stores one `EKEventStore` instance as a lazy property on the module to avoid creating multiple stores

`modules/runway-alarm/ios/RunwayAlarmModule.podspec`:
- Standard Expo Module podspec; `name = 'RunwayAlarm'`; links `EventKit.framework`; sets `ios.deployment_target = '26.0'`

`modules/runway-alarm/index.ts`:
- `import { requireNativeModule } from 'expo-modules-core'`
- Exports `RunwayAlarmNativeModule` as the result of `requireNativeModule('RunwayAlarm')`
- Re-exports the type `RunwayAlarmInterface` (see `AlarmBridge.ts` below) as the concrete type of that export

`src/alarm/AlarmBridge.ts`:
- `AlarmPermissionStatus` — `'granted' | 'denied' | 'notDetermined' | 'restricted'`
- `AlarmBridgeError` — exported class extending `Error`; has `code: string` property
- `AlarmBridgeInterface` — exported interface:
  ```
  requestPermission(): Promise<{ granted: boolean }>
  checkPermission(): Promise<{ status: AlarmPermissionStatus }>
  scheduleAlarm(alarmId: string, scheduledAt: string, title: string): Promise<{ alarmId: string }>
  cancelAlarm(alarmId: string): Promise<{ alarmId: string }>
  ```
- `AlarmBridge` — exported singleton object implementing `AlarmBridgeInterface`; each method calls the corresponding method on `RunwayAlarmNativeModule` imported from `modules/runway-alarm/index.ts`; wraps any thrown value in `AlarmBridgeError` with the native `code` field preserved; if the native module is unavailable (e.g. running on simulator without native build), throws `AlarmBridgeError` with `code: 'MODULE_UNAVAILABLE'`

`app.json` — add inside `expo`:
- `"platforms": ["ios"]`
- `"ios": { "bundleIdentifier": "com.runway.app", "deploymentTarget": "26.0" }`
- `"plugins": ["./modules/runway-alarm"]`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 7: Alarm manager

**Files:**
- `src/alarm/alarmManager.ts` — create

**What to build:**

`src/alarm/alarmManager.ts`:
- `AlarmScheduleError` — exported class extending `Error`; has `alarmId: string` and `cause: unknown` properties
- `scheduleBlockAlarms(block: Block, date: string): Promise<AlarmResult[]>` — end-to-end scheduling for one block on one date:
  > 1. Call `buildAlarmRequests(block, date)` to get the three `AlarmRequest` objects.
  > 2. Call `filterFutureRequests(requests, new Date().toISOString())` to drop already-past steps.
  > 3. Load the block's sound profile assignment via `loadSoundProfiles()` + `getSoundProfileForBlock(block.id, profiles)`.
  > 4. For each remaining request, call `AlarmBridge.scheduleAlarm(request.alarmId, request.scheduledAt, title)` where `title` is `${block.name} — ${stepLabel} (${block.runwayConfig[stepKey].message})` and `stepLabel` maps `T15` → `'15 min warning'`, `T5` → `'5 min warning'`, `T0` → `'Time to transition'`.
  > 5. Collect results into `AlarmResult[]`: `{ alarmId, success: true, errorCode: null }` on success; `{ alarmId, success: false, errorCode: e.code }` on `AlarmBridgeError`.
  > 6. Return the results array. Do not throw — all errors are captured in the result objects.
- `cancelBlockAlarms(block: Block, date: string): Promise<AlarmResult[]>` — cancels all three runway alarms for a block on a date:
  > 1. Call `buildAlarmRequests(block, date)` to reconstruct the three `alarmId` strings.
  > 2. For each, call `AlarmBridge.cancelAlarm(alarmId)`.
  > 3. Return `AlarmResult[]` in the same pattern as `scheduleBlockAlarms`.
- `rescheduleAllBlocksForDate(date: string): Promise<void>` — full reschedule for a day:
  > 1. Load blocks with `loadBlocks()` and exceptions with `loadBlockExceptions()`.
  > 2. Resolve blocks for the date with `resolveBlocksForDate(date, blocks, exceptions)`.
  > 3. For each resolved block, call `scheduleBlockAlarms(block, date)`.
  > 4. If any result has `success: false`, throw `AlarmScheduleError` with `alarmId` set to the first failing `alarmId` and `cause` set to the collected error codes array. Partial success is treated as failure.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 8: App navigation shell and Expo Router setup

**Files:**
- `package.json` — modify (add `expo-router`)
- `app.json` — modify (add scheme for deep links)
- `App.tsx` — modify
- `app/_layout.tsx` — create
- `app/index.tsx` — create
- `app/(tabs)/_layout.tsx` — create

**What to build:**

`package.json`:
- Add `expo-router` as a dependency (version compatible with Expo SDK 53)
- Add path alias `~` pointing to `./src` in `tsconfig.json` `paths`

`app.json`:
- Add `"scheme": "runway"` under `expo` (required for Expo Router deep links)
- Add `"web": { "bundler": "metro" }` to satisfy Expo Router's bundler requirement (web is out of scope but the config key is needed)

`App.tsx`:
- Remove all boilerplate JSX. Replace body with a single `export { default } from 'expo-router/entry'` re-export. This is the standard Expo Router entry shim.

`app/_layout.tsx`:
- Default export `RootLayout` component
- Imports `PermissionGate` from `src/components/PermissionGate`
- Imports `useAlarmPermission` from `src/hooks/useAlarmPermission`
- Renders `<Stack>` from `expo-router` with two routes defined:
  - `onboarding` — no header
  - `(tabs)` — no header
- Wraps rendered children in `<PermissionGate>` (see Task 9 for that component)
- On mount, calls `useAlarmPermission` to read current permission status

`app/index.tsx`:
- Default export `IndexRedirect` component
- On mount, uses `useEffect` + `router.replace` from `expo-router` to redirect to `/onboarding` if `onboardingComplete` is `false` (loaded from `settingsStore.loadSettings()`), otherwise to `/(tabs)/today`
- Shows nothing visible while redirecting (returns `null`)

`app/(tabs)/_layout.tsx`:
- Default export `TabsLayout` component
- Renders `<Tabs>` from `expo-router` with three tab entries:
  - `today` — label `"Today"`, icon `calendar-today` (use SF Symbol name as string; icon rendering is deferred to the implementer)
  - `week` — label `"Week"`, icon `calendar`
  - `sounds` — label `"Sounds"`, icon `music.note`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 9: Shared UI components

**Files:**
- `src/components/BlockCard.tsx` — create
- `src/components/RunwayStepBadge.tsx` — create
- `src/components/SoundRow.tsx` — create
- `src/components/ConflictBanner.tsx` — create
- `src/components/PermissionGate.tsx` — create

**What to build:**

`src/components/BlockCard.tsx`:
- `BlockCardProps` — `{ block: Block; remainingMinutes: number | null; onPress?: () => void }`
- Default export `BlockCard` — pressable card; renders `block.name`, a `BlockType` badge (text pill colored by type: Anchor = indigo, Container = teal, Flow = amber), the time range `HH:mm – HH:mm`, and remaining time as `"Xm left"` when `remainingMinutes` is not null. When `remainingMinutes` is 0, renders `"Ending now"` instead.

`src/components/RunwayStepBadge.tsx`:
- `RunwayStepBadgeProps` — `{ stepKey: RunwayStepKey; scheduledHHMM: string }`
- Default export `RunwayStepBadge` — small badge; renders the step label (`"T-15"`, `"T-5"`, `"T-0"`) and the clock time. Background color by step: T15 = green-100, T5 = yellow-100, T0 = red-100.

`src/components/SoundRow.tsx`:
- `SoundRowProps` — `{ sound: Sound; isSelected: boolean; isPlaying: boolean; onSelect: () => void; onPreviewPress: () => void }`
- Default export `SoundRow` — one row in the sound list. Renders sound name, group pill, a play/stop icon button that calls `onPreviewPress`, and a selection indicator (checkmark) when `isSelected` is true.

`src/components/ConflictBanner.tsx`:
- `ConflictBannerProps` — `{ conflictingPair: [Block, Block] }`
- Default export `ConflictBanner` — amber warning banner; renders the message `"Schedule conflict: \"${a.name}\" and \"${b.name}\" overlap"` where a and b are the two blocks.

`src/components/PermissionGate.tsx`:
- `PermissionGateProps` — `{ status: AlarmPermissionStatus; children: React.ReactNode }`
- Default export `PermissionGate`
  > - If `status === 'granted'`: renders `children`
  > - If `status === 'notDetermined'`: renders a loading spinner (ActivityIndicator) with label `"Checking alarm permission…"`
  > - If `status === 'denied'` or `status === 'restricted'`: renders a full-screen error view with title `"Alarm access required"` and body `"Runway needs alarm access to work. Please enable it in Settings > Runway."` — no fallback mode; the app does not function without it.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 10: React hooks

**Files:**
- `src/hooks/useAlarmPermission.ts` — create
- `src/hooks/useBlocks.ts` — create
- `src/hooks/useTodaySchedule.ts` — create
- `src/hooks/useSoundPreview.ts` — create
- `package.json` — modify (add `expo-av`)

**What to build:**

`src/hooks/useAlarmPermission.ts`:
- `useAlarmPermission(): { status: AlarmPermissionStatus; requestPermission: () => Promise<void> }` — on mount, calls `AlarmBridge.checkPermission()` and stores the result in state. `requestPermission` calls `AlarmBridge.requestPermission()` then re-calls `checkPermission()` to refresh the stored status. While the initial check is in flight, `status` is `'notDetermined'`. If `AlarmBridgeError` is thrown with `code: 'MODULE_UNAVAILABLE'`, `status` stays `'notDetermined'` and the error is re-thrown from `requestPermission`.

`src/hooks/useBlocks.ts`:
- `useBlocks(): { blocks: Block[]; exceptions: BlockException[]; loading: boolean; error: StorageReadError | null; createBlock: (block: Block) => Promise<void>; updateBlock: (block: Block) => Promise<void>; deleteBlock: (blockId: string) => Promise<void>; addException: (ex: BlockException) => Promise<void>; removeException: (blockId: string, date: string) => Promise<void> }` — loads blocks and exceptions from `blockStore` on mount; exposes CRUD actions that update storage then update local state; `createBlock` throws if `detectOverlaps([...blocks, block]).length > 0` (the caller is expected to catch and show `ConflictBanner`); `deleteBlock` also cancels all alarms for today by calling `cancelBlockAlarms(block, todayISO)` where `todayISO` is `new Date().toISOString().slice(0,10)`

`src/hooks/useTodaySchedule.ts`:
- `useTodaySchedule(): { activeBlock: Block | undefined; nextBlock: Block | undefined; nextRunwayStep: { stepKey: RunwayStepKey; scheduledHHMM: string } | undefined; conflicts: Array<[Block, Block]>; nowHHMM: string }` — resolves today's blocks by calling `resolveBlocksForDate` with today's date, loaded blocks, and exceptions; recalculates every 30 seconds using a `setInterval` to keep `nowHHMM` current; derives `activeBlock` via `getActiveBlock`, `nextBlock` via `getNextBlock`, `nextRunwayStep` via `getNextRunwayStep(activeBlock, nowHHMM)` (only when `activeBlock` is defined), and `conflicts` via `detectOverlaps`

`src/hooks/useSoundPreview.ts`:
- `useSoundPreview(): { playingId: string | null; previewSound: (sound: Sound) => Promise<void>; stopPreview: () => Promise<void> }` — uses `expo-av` `Audio.Sound`:
  > - `previewSound(sound)`: if `playingId` is not null and matches `sound.id`, calls `stopPreview()` and returns (toggle). Otherwise, calls `stopPreview()` first if anything is playing, then loads the asset at `sound.assetPath`, plays it, sets `playingId = sound.id`, and attaches a `onPlaybackStatusUpdate` callback that clears `playingId` when playback finishes (`didJustFinish === true`).
  > - `stopPreview()`: unloads the current sound object if loaded; sets `playingId = null`.
  > - Cleanup: on unmount, calls `stopPreview()` inside a `useEffect` cleanup function.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 11: Onboarding screen

**Files:**
- `app/onboarding.tsx` — create

**What to build:**

`app/onboarding.tsx`:
- Default export `OnboardingScreen`
- Uses `useAlarmPermission` from `src/hooks/useAlarmPermission`
- Screen content:
  - Title: `"Welcome to Runway"`
  - Body: `"Runway uses iPhone alarms to help you transition between activities. These alarms break through silent mode and Focus. Alarm access is required for the app to work."`
  - Primary button: `"Allow alarm access"` — calls `requestPermission()` from the hook; while in-flight, button is disabled and shows `"Requesting…"`
  - On success (status becomes `'granted'`): saves `{ ...settings, onboardingComplete: true }` via `settingsStore.saveSettings`, then navigates to `/(tabs)/today` via `router.replace`
  - If `requestPermission` throws or status becomes `'denied'` or `'restricted'`: shows an inline error message below the button: `"Permission was denied. Please enable alarm access in Settings > Runway."`
- No back navigation; this is a one-way gate

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 12: Today view screen

**Files:**
- `app/(tabs)/today.tsx` — create

**What to build:**

`app/(tabs)/today.tsx`:
- Default export `TodayScreen`
- Uses `useTodaySchedule` from `src/hooks/useTodaySchedule`
- Layout (top to bottom):
  1. If `conflicts.length > 0`: render a `ConflictBanner` for `conflicts[0]` at the top (only show the first conflict in v1)
  2. Section header: `"Now"`; render `BlockCard` for `activeBlock` with `remainingMinutes` computed as `toMinutes(activeBlock.endTime) - toMinutes(nowHHMM)`; if `activeBlock` is undefined, render placeholder text `"No active block right now."`
  3. If `activeBlock` is defined and `nextRunwayStep` is defined: render `RunwayStepBadge` below the active card showing the next runway step
  4. Section header: `"Up next"`; render `BlockCard` for `nextBlock` with `remainingMinutes={null}` (remaining time not shown for future blocks); if `nextBlock` is undefined, render placeholder text `"Nothing else scheduled today."`
- No pull-to-refresh; the 30-second interval in `useTodaySchedule` is sufficient for v1

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 13: Block editor screen

**Files:**
- `app/block/[id].tsx` — create

**What to build:**

`app/block/[id].tsx`:
- Default export `BlockEditorScreen`
- Route param: `id` — either a `Block.id` string for editing an existing block, or the literal string `"new"` for creation
- Uses `useBlocks` from `src/hooks/useBlocks` and `useLocalSearchParams` from `expo-router`
- Local form state fields (all initialized from the existing block when editing, or to empty defaults for new):
  - `name: string` — text input; required; shows inline error `"Name is required"` if blank on save
  - `type: BlockType` — segmented control with options `Anchor`, `Container`, `Flow`
  - `startTime: string` — time picker (HH:mm); defaults to `"09:00"`
  - `endTime: string` — time picker (HH:mm); defaults to `"10:00"` ; shows inline error `"End time must be after start time"` if `toMinutes(endTime) <= toMinutes(startTime)` on save
  - `recurringDays: number[]` — multi-select weekday toggle (Mon–Sun, ISO numbering); at least one day must be selected; shows inline error `"Select at least one day"` if empty on save
  - `runwayConfig: RunwayConfig` — three sub-sections (T-15, T-5, T-0); each lets the user type a message string (text input) and pick a sound (navigates to the inline sound picker section; see below)
  - `soundProfileId: string | null` — populated automatically when sounds are chosen per step; not shown as a raw field
- Inline sound selection: each runway step (T15, T5, T0) has a `"Change sound"` button that expands a `FlatList` of `SoundRow` components filtered to the matching group (T15 → Gentle, T5 → Clear, T0 → Firm) using `getSoundsByGroup`; selecting a sound updates the step's `soundId` in local `runwayConfig` state and closes the list
- Save button: validates all fields; if valid, calls `createBlock` or `updateBlock` from `useBlocks`; if `createBlock` throws due to overlap, renders `ConflictBanner` with the overlapping pair; on success, calls `rescheduleAllBlocksForDate(todayISO)` then navigates back via `router.back()`
- Delete button (visible only when editing an existing block): calls `deleteBlock(block.id)` then navigates back

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 14: Weekly setup screen

**Files:**
- `app/(tabs)/week.tsx` — create

**What to build:**

`app/(tabs)/week.tsx`:
- Default export `WeekScreen`
- Uses `useBlocks` from `src/hooks/useBlocks`
- Derives the current ISO week: 7 days starting from the most recent Monday (`getISOWeekStart(new Date())` — implement this as a local helper inside the file; it computes `date - (date.getDay() + 6) % 7 days` to find Monday)
- Layout: a `ScrollView` containing one section per day (Monday through Sunday); each section shows:
  - Day header: full day name + short date (`"Monday, Apr 7"`)
  - A horizontal strip of block chips for blocks scheduled that day (use `resolveBlocksForDate`); each chip shows the block name and is pressable → navigates to `app/block/[id]` with the block's id
  - An `"Add block"` button at the end of each day's chip strip → navigates to `app/block/new`
- If `conflicts.length > 0` (computed via `detectOverlaps` over all loaded blocks): renders a `ConflictBanner` at the top of the screen for `conflicts[0]`
- `getISOWeekStart(date: Date): Date` — local helper; not exported; returns a new `Date` set to midnight of the Monday of the week containing `date`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 15: Sound profile picker screen

**Files:**
- `app/(tabs)/sounds.tsx` — create

**What to build:**

`app/(tabs)/sounds.tsx`:
- Default export `SoundsScreen`
- Uses `useSoundPreview` from `src/hooks/useSoundPreview`
- Uses `loadSoundProfiles` and `saveSoundProfiles` from `src/storage/soundProfileStore`
- On mount: loads sound profile assignments from `soundProfileStore`
- Layout: three sections, one per `SoundGroup` (`Gentle`, `Clear`, `Firm`); each section has a header with the group name and a `FlatList` of `SoundRow` components for all sounds in that group (from `getSoundsByGroup`)
- `isSelected` on each `SoundRow`: a sound is considered selected if it appears as the T15/T5/T0 sound in any of the user's existing sound profile assignments. In v1, the Sounds tab shows the global default profile selection. The sound matching `DEFAULT_SOUND_PROFILE.T15` in the Gentle group is pre-selected, etc.
- `onPreviewPress`: calls `previewSound(sound)` from `useSoundPreview`; the currently playing sound row shows its play button in active/stop state via `isPlaying={playingId === sound.id}`
- `onSelect`: updates the default sound profile (saved via `saveSoundProfiles` with an updated assignment for the entry with `blockId: '__default__'`); the T15 slot accepts only Gentle sounds, T5 only Clear, T0 only Firm — if the user taps a sound in the wrong group section, it does nothing (the group-to-step mapping is implicit from the section layout)
- Shows a `StorageReadError` toast (plain `Alert.alert`) if `loadSoundProfiles` throws

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 16: Platform guard and iOS version check

**Files:**
- `src/platform/platformGuard.ts` — create
- `app/_layout.tsx` — modify

**What to build:**

`src/platform/platformGuard.ts`:
- `isPlatformSupported(): boolean` — returns `true` only when `Platform.OS === 'ios'` and the major iOS version is 26 or higher:
  > - Use `Platform.Version` (a `string` on iOS); parse the major version with `parseInt(Platform.Version, 10)`.
  > - Returns `false` on Android, web, or iOS < 26.
- `PlatformUnsupportedError` — exported class extending `Error`; constructor takes no arguments; sets `message` to `"This app requires iOS 26 or later."` and sets `platform: string` to `Platform.OS` and `version: string` to `String(Platform.Version)`

`app/_layout.tsx` (modify from Task 8):
- On mount, call `isPlatformSupported()`
- If it returns `false`: render a full-screen error view (not the normal `<Stack>`) with title `"Unsupported device"` and body `"Runway requires iPhone with iOS 26 or later. This device or iOS version is not supported."` — no navigation, no way forward; the app is fully blocked

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash
