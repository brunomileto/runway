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
- Create: `src/platform/platformGuard.ts` — checks Platform.OS and iOS version; blocks unsupported devices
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

### Task 1: App shell — Expo Router, navigation skeleton, and platform guard

**Why this goes first:** Every file created in subsequent tasks must be reachable from `App.tsx` via the import graph for `knip` to pass. This task wires `App.tsx` to Expo Router, creates the full navigation skeleton (root layout, tab navigator, all three tab screen stubs, onboarding stub, and index redirect), and installs the platform guard. After this task the app compiles and `make check` passes. All subsequent tasks replace stubs with real implementations — no file is ever unreachable.

**Files:**
- `App.tsx` — modify
- `app/_layout.tsx` — create
- `app/index.tsx` — create
- `app/(tabs)/_layout.tsx` — create
- `app/(tabs)/today.tsx` — create
- `app/(tabs)/week.tsx` — create
- `app/(tabs)/sounds.tsx` — create
- `app/onboarding.tsx` — create
- `src/platform/platformGuard.ts` — create
- `package.json` — modify (add `expo-router`)
- `app.json` — modify (add scheme, ios, platforms, plugins)
- `tsconfig.json` — modify (add `~` path alias)

**What to build:**

`package.json`:
- Add `"expo-router": "~4.0.0"` to `dependencies`
- Add `"@react-native-async-storage/async-storage": "^2.1.2"` to `dependencies`
- Add `"expo-av": "~15.0.2"` to `dependencies`

`tsconfig.json`:
- Under `compilerOptions`, add:
  ```json
  "baseUrl": ".",
  "paths": { "~/*": ["src/*"] }
  ```

`App.tsx`:
- Remove all existing JSX. Replace entire file body with:
  ```ts
  export { default } from 'expo-router/entry';
  ```

`app.json`:
- Add inside the `expo` object:
  - `"scheme": "runway"`
  - `"platforms": ["ios"]`
  - `"ios": { "bundleIdentifier": "com.runway.app", "deploymentTarget": "26.0" }`
  - `"plugins": ["./modules/runway-alarm"]`
  - `"web": { "bundler": "metro" }`

`src/platform/platformGuard.ts`:
- `isPlatformSupported(): boolean` — returns `true` only when `Platform.OS === 'ios'` and `parseInt(Platform.Version as string, 10) >= 26`; returns `false` on Android, web, or iOS < 26
- `PlatformUnsupportedError` — exported class extending `Error`; constructor takes no arguments; sets `message` to `"This app requires iOS 26 or later."`; has properties `platform: string` set to `Platform.OS` and `version: string` set to `String(Platform.Version)`

`app/_layout.tsx`:
- Default export `RootLayout`
- Imports `isPlatformSupported` from `~/platform/platformGuard`
- On mount (via `useState` computed once at module evaluation time, not async), calls `isPlatformSupported()`
- If platform is unsupported: renders a full-screen `<View>` with a `<Text>` title `"Unsupported device"` and a `<Text>` body `"Runway requires iPhone with iOS 26 or later. This device or iOS version is not supported."` — no `<Stack>`, no navigation
- If platform is supported: renders `<Stack>` from `expo-router` with two screens declared:
  - name `"onboarding"` with `headerShown: false`
  - name `"(tabs)"` with `headerShown: false`

`app/index.tsx`:
- Default export `IndexRedirect`
- On mount uses `useEffect` + `router.replace` from `expo-router`
- Loads settings via `loadSettings()` from `~/storage/settingsStore` (async inside `useEffect`); if `onboardingComplete` is `false`, redirects to `/onboarding`; otherwise redirects to `/(tabs)/today`
- Returns `null` (nothing visible while redirecting)
- `loadSettings` is defined in Task 4; for this task, write the import and call — the storage module will exist by Task 4. To keep this task self-contained and `make check`-passing, inline a temporary stub: define `loadSettings` directly in `app/index.tsx` as an async function returning `{ defaultSoundProfileId: null, onboardingComplete: false }` and add a `// TODO: replace with ~/storage/settingsStore import in Task 4` comment. This stub is local to the file and is replaced (file is modified) in Task 4.

`app/(tabs)/_layout.tsx`:
- Default export `TabsLayout`
- Renders `<Tabs>` from `expo-router` with three `<Tabs.Screen>` entries:
  - `name="today"`, `options={{ title: 'Today' }}`
  - `name="week"`, `options={{ title: 'Week' }}`
  - `name="sounds"`, `options={{ title: 'Sounds' }}`

`app/(tabs)/today.tsx`:
- Default export `TodayScreen` — stub only; renders a `<View>` containing a `<Text>` reading `"Today"`. This file is replaced in full in Task 6.

`app/(tabs)/week.tsx`:
- Default export `WeekScreen` — stub only; renders a `<View>` containing a `<Text>` reading `"Week"`. This file is replaced in full in Task 7.

`app/(tabs)/sounds.tsx`:
- Default export `SoundsScreen` — stub only; renders a `<View>` containing a `<Text>` reading `"Sounds"`. This file is replaced in full in Task 8.

`app/onboarding.tsx`:
- Default export `OnboardingScreen` — stub only; renders a `<View>` containing a `<Text>` reading `"Onboarding"`. This file is replaced in full in Task 5.

`modules/runway-alarm/index.ts`:
- Stub only for this task so the `app.json` plugin reference does not cause a missing-module error:
  ```ts
  export {};
  ```
- This file is replaced in full in Task 9.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 2: Domain types and block utilities

**Why this grouping works:** `src/domain/types.ts` and `src/domain/blockUtils.ts` are both imported by `app/(tabs)/today.tsx` in this same task (the stub is replaced with a real implementation that uses `toMinutes` and `getActiveBlock`). Nothing is left unreachable.

**Files:**
- `src/domain/types.ts` — create
- `src/domain/blockUtils.ts` — create
- `app/(tabs)/today.tsx` — modify (replace stub with real Today screen implementation)
- `src/components/BlockCard.tsx` — create
- `src/components/RunwayStepBadge.tsx` — create
- `src/components/ConflictBanner.tsx` — create

**What to build:**

`src/domain/types.ts`:
- `BlockType` — `'Anchor' | 'Container' | 'Flow'`
- `RunwayStepKey` — `'T15' | 'T5' | 'T0'`
- `SoundGroup` — `'Gentle' | 'Clear' | 'Firm'`
- `Sound` — `{ id: string; name: string; group: SoundGroup; assetPath: string }`
- `RunwayStepConfig` — `{ soundId: string; message: string }`
- `RunwayConfig` — `{ T15: RunwayStepConfig; T5: RunwayStepConfig; T0: RunwayStepConfig }`
- `Block` — `{ id: string; name: string; type: BlockType; startTime: string; endTime: string; recurringDays: number[]; runwayConfig: RunwayConfig; soundProfileId: string | null }`
  - `startTime` and `endTime` are `HH:mm` 24-hour strings; no date component
  - `recurringDays` uses ISO weekday numbers: 1 = Monday … 7 = Sunday
- `BlockException` — `{ blockId: string; date: string; override: Partial<Block> | null }` — `null` override means the block is cancelled on that date; `date` is `YYYY-MM-DD`
- `DaySchedule` — `{ date: string; blocks: Block[] }` — resolved blocks for a single day after applying exceptions
- `AlarmRequest` — `{ alarmId: string; blockId: string; stepKey: RunwayStepKey; scheduledAt: string }` — `scheduledAt` is a full ISO 8601 datetime string
- `AlarmResult` — `{ alarmId: string; success: boolean; errorCode: string | null }`
- `SoundProfileAssignment` — `{ blockId: string; T15: string; T5: string; T0: string }` — values are `Sound.id`
- `AppSettings` — `{ defaultSoundProfileId: string | null; onboardingComplete: boolean }`

`src/domain/blockUtils.ts`:

All functions are pure; they receive data, return data, and never touch storage or device APIs.

- `parseTimeOfDay(hhmm: string): { hours: number; minutes: number }` — splits an `HH:mm` string into numeric parts; throws `Error('Invalid time format')` if the string does not match `HH:mm` with valid 0–23 hours and 0–59 minutes
- `toMinutes(hhmm: string): number` — converts `HH:mm` to total minutes since midnight using `parseTimeOfDay`
- `minutesToHHMM(minutes: number): string` — converts total minutes since midnight back to `HH:mm`, zero-padded; throws `Error('minutes out of range')` if value is negative or >= 1440
- `resolveBlocksForDate(date: string, recurringBlocks: Block[], exceptions: BlockException[]): Block[]` — applies exceptions to recurring blocks for a given `YYYY-MM-DD` date:
  > 1. Filter `recurringBlocks` whose `recurringDays` includes the ISO weekday of `date`.
  > 2. For each block, check if an exception exists with matching `blockId` and `date`.
  > 3. If `exception.override` is `null`, exclude the block entirely.
  > 4. If `exception.override` is a `Partial<Block>`, merge it over the recurring block: `{ ...block, ...override }`.
  > 5. Return the resulting array sorted ascending by `startTime` (by `toMinutes`).
  > ISO weekday of a date: `(new Date(date).getDay() + 6) % 7 + 1` gives 1 = Monday … 7 = Sunday.
- `getActiveBlock(blocks: Block[], nowHHMM: string): Block | undefined` — returns the first block where `toMinutes(block.startTime) <= toMinutes(nowHHMM) && toMinutes(nowHHMM) < toMinutes(block.endTime)`; if multiple match, returns the first in the sorted array
- `getNextBlock(blocks: Block[], nowHHMM: string): Block | undefined` — returns the first block where `toMinutes(block.startTime) > toMinutes(nowHHMM)`; operates on the sorted array
- `detectOverlaps(blocks: Block[]): Array<[Block, Block]>` — returns every pair of blocks where one block's time range overlaps another's:
  > Two blocks overlap when `toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime)`.
  > Each overlapping pair is returned once (not both orderings).
- `getRunwayStepTime(block: Block, stepKey: RunwayStepKey): string` — returns the `HH:mm` at which the step alarm fires:
  > - `T15`: `block.endTime` minus 15 minutes
  > - `T5`: `block.endTime` minus 5 minutes
  > - `T0`: `block.endTime`
  > Uses `toMinutes` and `minutesToHHMM`. If the computed time would be before `block.startTime`, clamp it to `block.startTime`.
- `getNextRunwayStep(block: Block, nowHHMM: string): { stepKey: RunwayStepKey; scheduledHHMM: string } | undefined` — returns the earliest runway step for `block` whose scheduled time is strictly after `nowHHMM`; returns `undefined` if all steps have already passed

`src/components/BlockCard.tsx`:
- `BlockCardProps` — `{ block: Block; remainingMinutes: number | null; onPress?: () => void }`
- Default export `BlockCard` — pressable card; renders `block.name`, a `BlockType` badge (text pill colored by type: Anchor = indigo, Container = teal, Flow = amber), the time range `HH:mm – HH:mm`, and remaining time as `"Xm left"` when `remainingMinutes` is not null. When `remainingMinutes` is 0, renders `"Ending now"` instead.

`src/components/RunwayStepBadge.tsx`:
- `RunwayStepBadgeProps` — `{ stepKey: RunwayStepKey; scheduledHHMM: string }`
- Default export `RunwayStepBadge` — small badge; renders the step label (`"T-15"`, `"T-5"`, `"T-0"`) and the clock time. Background color by step: T15 = green-100, T5 = yellow-100, T0 = red-100.

`src/components/ConflictBanner.tsx`:
- `ConflictBannerProps` — `{ conflictingPair: [Block, Block] }`
- Default export `ConflictBanner` — amber warning banner; renders the message `"Schedule conflict: \"${a.name}\" and \"${b.name}\" overlap"` where a and b are the two blocks.

`app/(tabs)/today.tsx` (replace stub):
- Default export `TodayScreen`
- Inline hook `useTodayScheduleStub` defined at the top of the file (not exported):
  > Returns `{ activeBlock: undefined, nextBlock: undefined, nextRunwayStep: undefined, conflicts: [], nowHHMM: '' }`. This placeholder is replaced when `useTodaySchedule` is created in Task 4.
- Layout (top to bottom):
  1. If `conflicts.length > 0`: render `<ConflictBanner conflictingPair={conflicts[0]} />` at the top
  2. Section header `<Text>"Now"</Text>`; if `activeBlock` is defined render `<BlockCard block={activeBlock} remainingMinutes={toMinutes(activeBlock.endTime) - toMinutes(nowHHMM)} onPress={() => {}} />`; otherwise render `<Text>"No active block right now."</Text>`
  3. If `activeBlock` is defined and `nextRunwayStep` is defined: render `<RunwayStepBadge stepKey={nextRunwayStep.stepKey} scheduledHHMM={nextRunwayStep.scheduledHHMM} />`
  4. Section header `<Text>"Up next"</Text>`; if `nextBlock` is defined render `<BlockCard block={nextBlock} remainingMinutes={null} onPress={() => {}} />`; otherwise render `<Text>"Nothing else scheduled today."</Text>`
- `useTodayScheduleStub` is replaced (file modified) in Task 4 to call the real `useTodaySchedule` hook.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 3: Sound library catalog and Sounds screen

**Why this grouping works:** `src/domain/soundLibrary.ts` is imported directly by the real `app/(tabs)/sounds.tsx` replacement and by `src/components/SoundRow.tsx` — both delivered in this task. Nothing is left unreachable.

**Files:**
- `src/domain/soundLibrary.ts` — create
- `src/components/SoundRow.tsx` — create
- `app/(tabs)/sounds.tsx` — modify (replace stub with real Sounds screen)
- `package.json` — already has `expo-av` added in Task 1; no change needed here
- `src/hooks/useSoundPreview.ts` — create

**What to build:**

`src/domain/soundLibrary.ts`:
- `SOUNDS: Sound[]` — exported constant array; exactly 9 entries (3 per group): 3 Gentle, 3 Clear, 3 Firm. Each entry has a stable `id` string, a human-readable `name`, its `SoundGroup`, and an `assetPath` pointing to a bundled asset under `assets/sounds/`. Suggested ids and names:
  - Gentle: `{ id: 'gentle-chime-1', name: 'Soft Chime', group: 'Gentle', assetPath: 'assets/sounds/gentle-chime-1.mp3' }`, `{ id: 'gentle-chime-2', name: 'Wind Bells', group: 'Gentle', assetPath: 'assets/sounds/gentle-chime-2.mp3' }`, `{ id: 'gentle-chime-3', name: 'Muted Tone', group: 'Gentle', assetPath: 'assets/sounds/gentle-chime-3.mp3' }`
  - Clear: `{ id: 'clear-bell-1', name: 'Clear Bell', group: 'Clear', assetPath: 'assets/sounds/clear-bell-1.mp3' }`, `{ id: 'clear-bell-2', name: 'Double Tap', group: 'Clear', assetPath: 'assets/sounds/clear-bell-2.mp3' }`, `{ id: 'clear-bell-3', name: 'Chime Chord', group: 'Clear', assetPath: 'assets/sounds/clear-bell-3.mp3' }`
  - Firm: `{ id: 'firm-tone-1', name: 'Firm Tone', group: 'Firm', assetPath: 'assets/sounds/firm-tone-1.mp3' }`, `{ id: 'firm-tone-2', name: 'Alert Beat', group: 'Firm', assetPath: 'assets/sounds/firm-tone-2.mp3' }`, `{ id: 'firm-tone-3', name: 'Bold Strike', group: 'Firm', assetPath: 'assets/sounds/firm-tone-3.mp3' }`
- `getSoundById(id: string): Sound | undefined` — looks up a sound from `SOUNDS` by id
- `getSoundsByGroup(group: SoundGroup): Sound[]` — returns all sounds for a given group in the order they appear in `SOUNDS`
- `DEFAULT_SOUND_PROFILE: Pick<SoundProfileAssignment, 'T15' | 'T5' | 'T0'>` — exported constant: `{ T15: 'gentle-chime-1', T5: 'clear-bell-1', T0: 'firm-tone-1' }`; these ids must match entries in `SOUNDS`

`src/hooks/useSoundPreview.ts`:
- `useSoundPreview(): { playingId: string | null; previewSound: (sound: Sound) => Promise<void>; stopPreview: () => Promise<void> }` — uses `expo-av` `Audio.Sound`:
  > - `previewSound(sound)`: if `playingId` matches `sound.id`, calls `stopPreview()` and returns (toggle off). Otherwise, calls `stopPreview()` first if anything is playing, then loads the asset at `sound.assetPath` via `Audio.Sound.createAsync(require(sound.assetPath))`, plays it, sets `playingId = sound.id`, and attaches a `setOnPlaybackStatusUpdate` callback that clears `playingId` when `status.isLoaded && status.didJustFinish === true`.
  > - `stopPreview()`: unloads the current sound object if loaded; sets `playingId = null`.
  > - Cleanup: `useEffect` returns a cleanup function that calls `stopPreview()` on unmount.
  > - The current `Audio.Sound` object is stored in a `useRef` (not state) to avoid re-render loops.

`src/components/SoundRow.tsx`:
- `SoundRowProps` — `{ sound: Sound; isSelected: boolean; isPlaying: boolean; onSelect: () => void; onPreviewPress: () => void }`
- Default export `SoundRow` — one row in the sound list. Renders sound name, group pill (`sound.group`), a play/stop icon button (`<Text>` with `"▶"` or `"■"` toggled by `isPlaying`) that calls `onPreviewPress`, and a checkmark (`<Text>"✓"</Text>`) when `isSelected` is true.

`app/(tabs)/sounds.tsx` (replace stub):
- Default export `SoundsScreen`
- Uses `useSoundPreview` from `~/hooks/useSoundPreview`
- Uses `getSoundsByGroup`, `DEFAULT_SOUND_PROFILE`, and `SOUNDS` from `~/domain/soundLibrary`
- Local state `selectedProfile: { T15: string; T5: string; T0: string }` — initialized to `DEFAULT_SOUND_PROFILE`
- On mount: attempts to load sound profile assignments from AsyncStorage key `'@runway/sound_profiles'` via a direct `AsyncStorage.getItem` call (the full `soundProfileStore` module is delivered in Task 4; for this task, inline the single read here to keep things reachable). If a stored value exists and parses, find the entry with `blockId === '__default__'` and use its `T15`/`T5`/`T0` values to initialize `selectedProfile`. If absent or parse fails, keep `DEFAULT_SOUND_PROFILE`.
- Layout: three sections, one per `SoundGroup` (`Gentle`, `Clear`, `Firm`); each section has a `<Text>` header with the group name and a list of `<SoundRow>` components for all sounds in that group (from `getSoundsByGroup`):
  - `isSelected`: for the Gentle section, `sound.id === selectedProfile.T15`; for Clear, `sound.id === selectedProfile.T5`; for Firm, `sound.id === selectedProfile.T0`
  - `isPlaying`: `playingId === sound.id`
  - `onPreviewPress`: calls `previewSound(sound)`
  - `onSelect`: updates `selectedProfile` (Gentle updates `T15`, Clear updates `T5`, Firm updates `T0`) and persists by writing `JSON.stringify([{ blockId: '__default__', ...updatedProfile }])` to AsyncStorage key `'@runway/sound_profiles'`
- This file is not modified in subsequent tasks; the inline AsyncStorage call here is intentional and permanent — the Sounds screen does not use the `soundProfileStore` module.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 4: Storage layer, Today screen wired, and onboarding screen

**Why this grouping works:** The storage modules (`blockStore`, `settingsStore`, `soundProfileStore`, `storageKeys`) are all imported by the real `useTodaySchedule` hook and the real onboarding screen — both delivered in this task. `app/index.tsx` is modified to remove its inline stub and import `settingsStore` properly. Every new file is immediately reachable.

**Files:**
- `src/storage/storageKeys.ts` — create
- `src/storage/blockStore.ts` — create
- `src/storage/settingsStore.ts` — create
- `src/storage/soundProfileStore.ts` — create
- `src/hooks/useTodaySchedule.ts` — create
- `src/hooks/useBlocks.ts` — create (partial — create/update/delete without alarm integration; alarm calls added in Task 9)
- `app/(tabs)/today.tsx` — modify (replace inline stub hook with real `useTodaySchedule`)
- `app/index.tsx` — modify (remove inline stub, import `settingsStore`)
- `app/onboarding.tsx` — modify (replace stub with real onboarding screen minus the real alarm bridge; uses a permission stub)

**What to build:**

`src/storage/storageKeys.ts`:
- `STORAGE_KEYS` — exported constant object:
  ```ts
  {
    BLOCKS: '@runway/blocks',
    BLOCK_EXCEPTIONS: '@runway/block_exceptions',
    SETTINGS: '@runway/settings',
    SOUND_PROFILES: '@runway/sound_profiles',
  }
  ```

`src/storage/blockStore.ts`:
- `StorageReadError` — exported class extending `Error`; constructor takes `(key: string, cause: unknown)`; sets `message` to `` `Failed to read storage key: ${key}` `` and attaches `cause` as a property
- `loadBlocks(): Promise<Block[]>` — reads `STORAGE_KEYS.BLOCKS` via `AsyncStorage.getItem`; returns `[]` if absent; throws `StorageReadError` if JSON parsing fails
- `saveBlocks(blocks: Block[]): Promise<void>` — serializes and writes to `STORAGE_KEYS.BLOCKS`
- `loadBlockExceptions(): Promise<BlockException[]>` — reads `STORAGE_KEYS.BLOCK_EXCEPTIONS`; returns `[]` if absent; throws `StorageReadError` on parse failure
- `saveBlockExceptions(exceptions: BlockException[]): Promise<void>` — serializes and writes to `STORAGE_KEYS.BLOCK_EXCEPTIONS`

`src/storage/settingsStore.ts`:
- `DEFAULT_SETTINGS: AppSettings` — `{ defaultSoundProfileId: null, onboardingComplete: false }`
- `loadSettings(): Promise<AppSettings>` — reads `STORAGE_KEYS.SETTINGS`; returns `DEFAULT_SETTINGS` if absent; throws `StorageReadError` on parse failure
- `saveSettings(settings: AppSettings): Promise<void>` — serializes and writes to `STORAGE_KEYS.SETTINGS`

`src/storage/soundProfileStore.ts`:
- `loadSoundProfiles(): Promise<SoundProfileAssignment[]>` — reads `STORAGE_KEYS.SOUND_PROFILES`; returns `[]` if absent; throws `StorageReadError` on parse failure
- `saveSoundProfiles(profiles: SoundProfileAssignment[]): Promise<void>` — serializes and writes to `STORAGE_KEYS.SOUND_PROFILES`
- `getSoundProfileForBlock(blockId: string, profiles: SoundProfileAssignment[]): SoundProfileAssignment` — finds the assignment for `blockId` in `profiles`; if not found, returns `{ blockId, ...DEFAULT_SOUND_PROFILE }` using `DEFAULT_SOUND_PROFILE` imported from `~/domain/soundLibrary`

`src/hooks/useTodaySchedule.ts`:
- `useTodaySchedule(): { activeBlock: Block | undefined; nextBlock: Block | undefined; nextRunwayStep: { stepKey: RunwayStepKey; scheduledHHMM: string } | undefined; conflicts: Array<[Block, Block]>; nowHHMM: string }` — on mount, loads blocks and exceptions from `blockStore`; stores them in state; computes `nowHHMM` from `new Date()` formatted as `HH:mm` (zero-padded); updates `nowHHMM` every 30 seconds via `setInterval`; derives `activeBlock` via `getActiveBlock`, `nextBlock` via `getNextBlock`, today's resolved blocks via `resolveBlocksForDate(todayDateString, blocks, exceptions)`, `nextRunwayStep` via `getNextRunwayStep(activeBlock, nowHHMM)` only when `activeBlock` is defined, and `conflicts` via `detectOverlaps(resolvedBlocks)`; today's date string is `new Date().toISOString().slice(0, 10)`

`src/hooks/useBlocks.ts`:
- `useBlocks(): { blocks: Block[]; exceptions: BlockException[]; loading: boolean; error: StorageReadError | null; createBlock: (block: Block) => Promise<void>; updateBlock: (block: Block) => Promise<void>; deleteBlock: (blockId: string) => Promise<void>; addException: (ex: BlockException) => Promise<void>; removeException: (blockId: string, date: string) => Promise<void> }` — loads blocks and exceptions from `blockStore` on mount; exposes CRUD actions that update storage then update local state:
  > - `createBlock`: calls `detectOverlaps([...blocks, block])`; if any overlaps, throws an `Error` with message `"Block overlaps with existing block"` and attaches the overlapping pairs as property `overlaps: Array<[Block, Block]>`; otherwise calls `saveBlocks([...blocks, block])` and updates state
  > - `updateBlock`: replaces the block with matching `id` in state; calls `saveBlocks`
  > - `deleteBlock`: removes the block from state; calls `saveBlocks`; does NOT call alarm cancellation here (alarm integration is added in Task 9 when `alarmManager` exists)
  > - `addException`: appends the exception; calls `saveBlockExceptions`
  > - `removeException`: removes exception matching `blockId` and `date`; calls `saveBlockExceptions`

`app/(tabs)/today.tsx` (modify — remove inline stub):
- Remove the `useTodayScheduleStub` function defined in Task 2
- Add import: `import { useTodaySchedule } from '~/hooks/useTodaySchedule'`
- Replace `useTodayScheduleStub()` call with `useTodaySchedule()`
- All other JSX remains identical to Task 2

`app/index.tsx` (modify — remove inline stub):
- Remove the inline `loadSettings` stub function
- Add import: `import { loadSettings } from '~/storage/settingsStore'`
- The `useEffect` body is otherwise unchanged

`app/onboarding.tsx` (replace stub):
- Default export `OnboardingScreen`
- Local state: `permissionStatus: 'granted' | 'denied' | 'notDetermined'` initialized to `'notDetermined'`, `requesting: boolean` initialized to `false`, `error: string | null` initialized to `null`
- On mount: sets `permissionStatus` to `'notDetermined'` (the real permission check happens via `useAlarmPermission` in Task 9; for now, the button flow is fully wired but the bridge call is stubbed — see below)
- Screen content:
  - `<Text>` title: `"Welcome to Runway"`
  - `<Text>` body: `"Runway uses iPhone alarms to help you transition between activities. These alarms break through silent mode and Focus. Alarm access is required for the app to work."`
  - Primary `<Pressable>` button with label `"Allow alarm access"` — disabled when `requesting === true`, shows label `"Requesting…"` while in-flight
  - `handleRequestPermission` async function called by the button:
    > 1. Sets `requesting = true`, clears `error`
    > 2. Calls `grantPermissionStub()` — a local async function in the file that returns `{ granted: true }` (this is replaced in Task 9 with the real `AlarmBridge.requestPermission()` call)
    > 3. If `granted === true`: calls `loadSettings()` then `saveSettings({ ...settings, onboardingComplete: true })`; then calls `router.replace('/(tabs)/today')`
    > 4. If `granted === false`: sets `permissionStatus = 'denied'`
    > 5. On any thrown error: sets `error = 'Permission was denied. Please enable alarm access in Settings > Runway.'`
    > 6. Sets `requesting = false`
  - If `error` is not null or `permissionStatus === 'denied'` or `permissionStatus === 'restricted'`: renders `<Text>` with `"Permission was denied. Please enable alarm access in Settings > Runway."`
- Imports `loadSettings`, `saveSettings` from `~/storage/settingsStore`
- Imports `router` from `expo-router`
- `grantPermissionStub` is replaced (file modified) in Task 9

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 5: Block editor screen and Weekly setup screen

**Why this grouping works:** `app/block/[id].tsx` and `app/(tabs)/week.tsx` both import `useBlocks` and domain utilities created in previous tasks. The block editor is navigated to from the week screen. Both files are created together so the navigation reference in `week.tsx` is not dangling.

**Files:**
- `app/block/[id].tsx` — create
- `app/(tabs)/week.tsx` — modify (replace stub with real Week screen)

**What to build:**

`app/block/[id].tsx`:
- Default export `BlockEditorScreen`
- Route param: `id` — either a `Block.id` string for editing, or `"new"` for creation
- Uses `useBlocks` from `~/hooks/useBlocks` and `useLocalSearchParams` from `expo-router`
- Uses `getSoundsByGroup` from `~/domain/soundLibrary`
- Uses `toMinutes` from `~/domain/blockUtils`
- Local form state (all typed):
  - `name: string` — text input; initialized from `block.name` when editing, `""` for new
  - `type: BlockType` — initialized from `block.type` when editing, `'Anchor'` for new
  - `startTime: string` — initialized from `block.startTime` when editing, `"09:00"` for new
  - `endTime: string` — initialized from `block.endTime` when editing, `"10:00"` for new
  - `recurringDays: number[]` — initialized from `block.recurringDays` when editing, `[1]` for new
  - `runwayConfig: RunwayConfig` — initialized from `block.runwayConfig` when editing; default for new: `{ T15: { soundId: 'gentle-chime-1', message: '15 minutes until transition' }, T5: { soundId: 'clear-bell-1', message: '5 minutes until transition' }, T0: { soundId: 'firm-tone-1', message: 'Time to transition' } }`
  - `validationErrors: Record<string, string>` — field-keyed validation messages
  - `conflictPair: [Block, Block] | null` — set when `createBlock` throws due to overlap
  - `expandedStepSound: RunwayStepKey | null` — which runway step has its sound picker open
- `validateForm(): boolean` — checks all fields; populates `validationErrors`:
  - `name`: `"Name is required"` if blank
  - `endTime`: `"End time must be after start time"` if `toMinutes(endTime) <= toMinutes(startTime)`
  - `recurringDays`: `"Select at least one day"` if array is empty
  - Returns `true` if no errors
- Inline sound selection per runway step: each of T15, T5, T0 has a `"Change sound"` button that toggles `expandedStepSound`; when open, renders a list of `SoundRow` items filtered to the matching group (T15 → Gentle, T5 → Clear, T0 → Firm) via `getSoundsByGroup`; selecting a row updates the step's `soundId` in `runwayConfig` state and sets `expandedStepSound = null`
- Save button: calls `validateForm()`; if invalid, shows errors inline; if valid, calls `createBlock(block)` or `updateBlock(block)` from `useBlocks`:
  > - If `createBlock` throws with `overlaps` property, sets `conflictPair = overlaps[0]` and renders `<ConflictBanner conflictingPair={conflictPair} />`
  > - On success, calls `router.back()`
- Delete button (visible only when editing an existing block): calls `deleteBlock(block.id)` then calls `router.back()`
- Weekday toggle: renders 7 pressable buttons Mon–Sun (labels `"M"`, `"Tu"`, `"W"`, `"Th"`, `"F"`, `"Sa"`, `"Su"`); ISO day number in order 1–7; pressing a day toggles its presence in `recurringDays`

`app/(tabs)/week.tsx` (replace stub):
- Default export `WeekScreen`
- Uses `useBlocks` from `~/hooks/useBlocks`
- Uses `resolveBlocksForDate`, `detectOverlaps` from `~/domain/blockUtils`
- Uses `ConflictBanner` from `~/components/ConflictBanner`
- Local helper `getISOWeekStart(date: Date): Date` — not exported; returns a new `Date` set to midnight of the Monday of the week containing `date`:
  > `const day = date.getDay(); const diff = (day + 6) % 7; const monday = new Date(date); monday.setDate(date.getDate() - diff); monday.setHours(0, 0, 0, 0); return monday;`
- Derives current ISO week: 7 days starting from `getISOWeekStart(new Date())`
- Layout: a `<ScrollView>` with one section per day (Monday through Sunday):
  - Day header: `<Text>` with the full day name and short date formatted as `"Monday, Apr 7"`
  - A horizontal strip of pressable block chips for blocks scheduled that day (uses `resolveBlocksForDate(dayDateString, blocks, exceptions)`); each chip shows the block name and on press navigates to `app/block/[id]` with the block's id via `router.push('/block/' + block.id)`
  - An `"Add block"` pressable at the end of each day's chip strip → `router.push('/block/new')`
- If `detectOverlaps(blocks).length > 0`: renders `<ConflictBanner conflictingPair={detectOverlaps(blocks)[0]} />` at the top of the screen

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 6: Runway scheduler and alarm manager (pure TypeScript, no native)

**Why this grouping works:** `src/domain/runwayScheduler.ts` and `src/alarm/alarmManager.ts` are both imported by the real block editor save path and by `useBlocks.deleteBlock`. Both files are wired into `app/block/[id].tsx` (which already exists from Task 5) in this task — the block editor's save handler calls `rescheduleAllBlocksForDate` after a successful save. Nothing is left unreachable.

**Files:**
- `src/domain/runwayScheduler.ts` — create
- `src/alarm/AlarmBridge.ts` — create (TypeScript interface + unavailable-module stub)
- `src/alarm/alarmManager.ts` — create
- `app/block/[id].tsx` — modify (add `rescheduleAllBlocksForDate` call after save)
- `src/hooks/useBlocks.ts` — modify (add `cancelBlockAlarms` call inside `deleteBlock`)

**What to build:**

`src/domain/runwayScheduler.ts`:
- `buildAlarmRequests(block: Block, date: string): AlarmRequest[]` — returns exactly three `AlarmRequest` objects (T15, T5, T0) for a given block on a given calendar date:
  > For each `RunwayStepKey` in `['T15', 'T5', 'T0']`:
  > 1. Call `getRunwayStepTime(block, stepKey)` to get the `HH:mm` of the step.
  > 2. Build full ISO 8601 datetime: `` `${date}T${hhmm}:00` ``.
  > 3. Build `alarmId` as `` `${block.id}-${stepKey}-${date}` ``.
  > 4. Return `{ alarmId, blockId: block.id, stepKey, scheduledAt }`.
  > Returns all three regardless of whether a step time is in the past; the caller decides whether to skip past steps.
- `filterFutureRequests(requests: AlarmRequest[], nowISO: string): AlarmRequest[]` — returns only requests where `new Date(request.scheduledAt) > new Date(nowISO)`

`src/alarm/AlarmBridge.ts`:
- `AlarmPermissionStatus` — `'granted' | 'denied' | 'notDetermined' | 'restricted'`
- `AlarmBridgeError` — exported class extending `Error`; has `code: string` property; constructor takes `(message: string, code: string)`
- `AlarmBridgeInterface` — exported interface:
  ```ts
  requestPermission(): Promise<{ granted: boolean }>
  checkPermission(): Promise<{ status: AlarmPermissionStatus }>
  scheduleAlarm(alarmId: string, scheduledAt: string, title: string): Promise<{ alarmId: string }>
  cancelAlarm(alarmId: string): Promise<{ alarmId: string }>
  ```
- `AlarmBridge` — exported singleton object implementing `AlarmBridgeInterface`; at this task stage, each method imports `RunwayAlarmNativeModule` from `modules/runway-alarm/index.ts` and calls the corresponding method on it; if the native module import throws (e.g. on simulator), catches and rethrows as `AlarmBridgeError` with `code: 'MODULE_UNAVAILABLE'`; wraps any other thrown value in `AlarmBridgeError` with the native `code` field preserved
- Note: `modules/runway-alarm/index.ts` is currently the stub from Task 1; `AlarmBridge` calls into it and catches `MODULE_UNAVAILABLE` gracefully. The real native module is wired in Task 9.

`src/alarm/alarmManager.ts`:
- `AlarmScheduleError` — exported class extending `Error`; has `alarmId: string` and `cause: unknown` properties; constructor takes `(alarmId: string, cause: unknown)`
- `scheduleBlockAlarms(block: Block, date: string): Promise<AlarmResult[]>` — end-to-end scheduling for one block on one date:
  > 1. `buildAlarmRequests(block, date)` → three requests
  > 2. `filterFutureRequests(requests, new Date().toISOString())` → drop past steps
  > 3. Load profiles via `loadSoundProfiles()` + `getSoundProfileForBlock(block.id, profiles)`
  > 4. For each remaining request, build `title` as `` `${block.name} — ${stepLabel} (${block.runwayConfig[stepKey].message})` `` where `stepLabel` maps `T15` → `'15 min warning'`, `T5` → `'5 min warning'`, `T0` → `'Time to transition'`
  > 5. Call `AlarmBridge.scheduleAlarm(request.alarmId, request.scheduledAt, title)`
  > 6. Collect into `AlarmResult[]`: `{ alarmId, success: true, errorCode: null }` on success; `{ alarmId, success: false, errorCode: e.code }` on `AlarmBridgeError`
  > 7. Return results array — do not throw; all errors are captured in results
- `cancelBlockAlarms(block: Block, date: string): Promise<AlarmResult[]>` — cancels all three runway alarms:
  > 1. `buildAlarmRequests(block, date)` to reconstruct the `alarmId` strings
  > 2. For each, call `AlarmBridge.cancelAlarm(alarmId)`
  > 3. Return `AlarmResult[]` in the same pattern
- `rescheduleAllBlocksForDate(date: string): Promise<void>` — full reschedule for a day:
  > 1. `loadBlocks()` and `loadBlockExceptions()`
  > 2. `resolveBlocksForDate(date, blocks, exceptions)`
  > 3. For each resolved block, call `scheduleBlockAlarms(block, date)`
  > 4. If any result has `success: false`, throw `AlarmScheduleError` with `alarmId` set to the first failing `alarmId` and `cause` set to the collected failed error codes

`app/block/[id].tsx` (modify — add alarm reschedule after save):
- In the save success path (after `createBlock` or `updateBlock` resolves), add:
  ```ts
  await rescheduleAllBlocksForDate(new Date().toISOString().slice(0, 10));
  ```
  Import `rescheduleAllBlocksForDate` from `~/alarm/alarmManager`. Wrap in try/catch; if it throws `AlarmScheduleError`, show `Alert.alert('Alarm scheduling failed', 'Your block was saved but alarms could not be scheduled. Check alarm permissions.')` — do not block navigation, still call `router.back()`.

`src/hooks/useBlocks.ts` (modify — add alarm cancellation in deleteBlock):
- In `deleteBlock`, after calling `saveBlocks`, add:
  ```ts
  const todayISO = new Date().toISOString().slice(0, 10);
  await cancelBlockAlarms(block, todayISO);
  ```
  Import `cancelBlockAlarms` from `~/alarm/alarmManager`. The found `block` is retrieved by filtering `blocks` state by `blockId`. Wrap in try/catch; ignore `AlarmBridgeError` with `code: 'MODULE_UNAVAILABLE'`; rethrow other errors.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 7: Permission gate component and alarm permission hook

**Why this grouping works:** `PermissionGate` is used by `app/_layout.tsx`, which is modified in this task. `useAlarmPermission` is used by both `_layout.tsx` and `app/onboarding.tsx`, both modified here. All files are immediately reachable.

**Files:**
- `src/components/PermissionGate.tsx` — create
- `src/hooks/useAlarmPermission.ts` — create
- `app/_layout.tsx` — modify (add `PermissionGate` and `useAlarmPermission`)
- `app/onboarding.tsx` — modify (replace `grantPermissionStub` with real `AlarmBridge` call)

**What to build:**

`src/components/PermissionGate.tsx`:
- `PermissionGateProps` — `{ status: AlarmPermissionStatus; children: React.ReactNode }`
- Default export `PermissionGate`:
  > - `status === 'granted'`: renders `children`
  > - `status === 'notDetermined'`: renders `<ActivityIndicator />` with a `<Text>` label `"Checking alarm permission…"`
  > - `status === 'denied'` or `status === 'restricted'`: renders a full-screen `<View>` with `<Text>` title `"Alarm access required"` and `<Text>` body `"Runway needs alarm access to work. Please enable it in Settings > Runway."` — no fallback mode

`src/hooks/useAlarmPermission.ts`:
- `useAlarmPermission(): { status: AlarmPermissionStatus; requestPermission: () => Promise<void> }`:
  > - Initial `status` state: `'notDetermined'`
  > - On mount: calls `AlarmBridge.checkPermission()` and updates `status` from the returned `status` field. If `AlarmBridgeError` with `code: 'MODULE_UNAVAILABLE'` is caught, keeps `status` as `'notDetermined'` and does not throw.
  > - `requestPermission()`: calls `AlarmBridge.requestPermission()`; on success updates `status` by calling `AlarmBridge.checkPermission()` again; on `AlarmBridgeError` with `code: 'MODULE_UNAVAILABLE'`, keeps status at `'notDetermined'` and rethrows; on other `AlarmBridgeError`, updates `status = 'denied'`

`app/_layout.tsx` (modify):
- Import `useAlarmPermission` from `~/hooks/useAlarmPermission`
- Import `PermissionGate` from `~/components/PermissionGate`
- Call `const { status } = useAlarmPermission()` inside `RootLayout`
- Wrap the existing `<Stack>` in `<PermissionGate status={status}>…</PermissionGate>` (only when `isPlatformSupported()` is true; the unsupported-platform branch is unchanged)

`app/onboarding.tsx` (modify — replace stub with real AlarmBridge call):
- Remove `grantPermissionStub` local function
- Import `AlarmBridge` from `~/alarm/AlarmBridge`
- Replace the `grantPermissionStub()` call in `handleRequestPermission` with `AlarmBridge.requestPermission()`
- All other onboarding logic is unchanged

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 8: app.json and package.json finalization

**Why this task:** Finalizes the `app.json` (scheme is already set; this task confirms `expo-doctor` passes cleanly with all plugin and platform fields correct) and verifies no missing dependencies. No new source files.

**Files:**
- `app.json` — review and confirm all required fields are present (no content change expected if Task 1 applied them all; if any field was missed, add it here)
- `package.json` — confirm `expo-router`, `@react-native-async-storage/async-storage`, and `expo-av` are listed (added in Task 1; this task is a verification checkpoint with no code changes expected)

**What to build:**

Confirm `app.json` has all of the following inside the `expo` object:
- `"scheme": "runway"`
- `"platforms": ["ios"]`
- `"ios": { "bundleIdentifier": "com.runway.app", "deploymentTarget": "26.0" }`
- `"plugins": ["./modules/runway-alarm"]`
- `"web": { "bundler": "metro" }`

If any field is missing, add it. Otherwise this task is a no-op file-wise but still requires a `make check` run to confirm `expo-doctor` is clean.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent (if files changed); otherwise note this was a verification-only checkpoint and skip the commit
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash

---

### Task 9: Native iOS alarm bridge (Swift Expo Module)

**Why this goes last:** The native Swift module cannot affect `make check` (TypeScript/lint/knip pipeline) — `modules/runway-alarm/index.ts` already exists as a reachable stub. This task replaces that stub with the real typed re-export and adds the Swift implementation. The TypeScript side (`AlarmBridge.ts`) already calls into this module; after this task the wiring is complete end-to-end.

**Files:**
- `modules/runway-alarm/ios/RunwayAlarmModule.swift` — create
- `modules/runway-alarm/ios/RunwayAlarmModule.podspec` — create
- `modules/runway-alarm/index.ts` — modify (replace stub with real typed re-export)

**What to build:**

`modules/runway-alarm/ios/RunwayAlarmModule.swift`:
- Expo Module named `RunwayAlarm`; uses `ExpoModulesCore`
- Declares one `EKEventStore` instance as a lazy property to avoid creating multiple stores
- Functions registered in `func definition(appContext: AppContext) -> ModuleDefinition` as async functions:
  - `requestPermission(promise: Promise)` — calls `EKEventStore().requestFullAccessToReminders` (iOS 17+) or `requestAccess(to: .reminder)` depending on availability; resolves with `{ granted: Bool }`; rejects with `{ code: 'PERMISSION_DENIED' }` if denied
  - `scheduleAlarm(alarmId: String, scheduledAt: String, title: String, promise: Promise)` — parses `scheduledAt` (ISO 8601) into a `Date`; creates an `EKReminder` in the default reminders calendar; sets `dueDateComponents` from the parsed `Date`; sets `title`; saves via the lazy `EKEventStore`; resolves with `{ alarmId: String }`; rejects with `{ code: 'SCHEDULE_FAILED', message: String }` on any `EKEventStore` error
  - `cancelAlarm(alarmId: String, promise: Promise)` — fetches reminders with `calendarItemIdentifier` matching `alarmId`; removes them; resolves with `{ alarmId: String }`; rejects with `{ code: 'CANCEL_FAILED', message: String }` on error
  - `checkPermission(promise: Promise)` — checks `EKEventStore.authorizationStatus(for: .reminder)` synchronously; resolves with `{ status: 'granted' | 'denied' | 'notDetermined' | 'restricted' }` mapping the `EKAuthorizationStatus` enum values

`modules/runway-alarm/ios/RunwayAlarmModule.podspec`:
- Standard Expo Module podspec format
- `name = 'RunwayAlarm'`
- Links `EventKit.framework` via `s.frameworks = 'EventKit'`
- `s.ios.deployment_target = '26.0'`
- Sources pattern: `modules/runway-alarm/ios/**/*.{swift}`

`modules/runway-alarm/index.ts` (replace stub):
- `import { requireNativeModule } from 'expo-modules-core'`
- Define `RunwayAlarmInterface`:
  ```ts
  export interface RunwayAlarmInterface {
    requestPermission(): Promise<{ granted: boolean }>;
    checkPermission(): Promise<{ status: 'granted' | 'denied' | 'notDetermined' | 'restricted' }>;
    scheduleAlarm(alarmId: string, scheduledAt: string, title: string): Promise<{ alarmId: string }>;
    cancelAlarm(alarmId: string): Promise<{ alarmId: string }>;
  }
  ```
- `export const RunwayAlarmNativeModule: RunwayAlarmInterface = requireNativeModule('RunwayAlarm')`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-03-30-runway-design.md` and this commit hash
