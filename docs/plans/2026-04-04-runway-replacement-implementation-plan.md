# Runway Replacement Implementation Plan

**Goal:** Build the approved Runway iPhone app exactly to the complete HTML design set, with the real four-tab information architecture (Now, Blocks, Weekly, Sounds), the approved data model, and end-to-end block/alarm behavior.

**Architecture:** This plan follows the approved downward-only architecture: pure TypeScript domain modules in `src/domain/`, AsyncStorage adapters in `src/storage/`, React Native + Expo Router UI in `app/`, `src/components/`, and `src/hooks/`, and a Swift Expo Module alarm bridge in `modules/runway-alarm/`. The implementation is intentionally vertically sliced: each task delivers one working user capability end-to-end instead of building technical layers in isolation. Visual fidelity is locked to `designs/html/*.html` plus `designs/html/DESIGN.md`; where the spec requires editor controls not visibly surfaced in `Blocks Editor.html` (category and recurrence), the implementation must reuse existing visual patterns from `Weekly Setup 1.html`, `Weekly Setup 2.html`, and `Blocks List.html` rather than invent a new visual language.

**Tech Stack:** React Native 0.79, Expo SDK 53, Expo Router v4, TypeScript 5.8, NativeWind v4, Tailwind CSS, AsyncStorage, Expo AV, Expo Modules API + Swift + EventKit, Biome, Jest, knip.

**Files:**
- Create: `tailwind.config.js` — NativeWind theme tokens mirroring `designs/html/DESIGN.md`
- Create: `metro.config.js` — NativeWind Metro integration using `global.css`
- Create: `global.css` — Tailwind entry stylesheet imported by Expo Router root layout
- Create: `nativewind-env.d.ts` — NativeWind TypeScript definitions
- Create: `src/designSystem/tokens.ts` — runtime color, spacing, typography, radius, and accent token exports
- Create: `src/designSystem/categoryStyles.ts` — canonical mapping from `BlockCategory` to labels, section names, icon names, and accents
- Create: `src/platform/platformGuard.ts` — iOS 26+ runtime gate and exported error metadata
- Create: `src/components/RunwayTabBar.tsx` — custom four-tab glass navigation matching the design files
- Create: `src/components/UnsupportedDeviceScreen.tsx` — unsupported-device state from `Unsupported Device.html`
- Create: `src/components/PermissionDeniedScreen.tsx` — permission-denied state from `Permission Denied.html`
- Create: `src/components/PermissionGate.tsx` — permission wrapper with no internal fetching
- Create: `src/components/SoundRow.tsx` — selectable/previewable sound item variants for the Sounds screen
- Create: `src/components/BlockListRow.tsx` — editorial row used in the Blocks tab
- Create: `src/components/RunwayStepToggleRow.tsx` — per-step toggle + sound picker control for the block editor
- Create: `src/components/ConflictBanner.tsx` — overlap warning banner linking to the newer conflicting block
- Create: `src/components/StorageErrorState.tsx` — retryable load-failure state styled with project tokens
- Create: `src/components/CategoryPip.tsx` — category pip used in Weekly rows
- Create: `src/components/WeeklyBlockListItem.tsx` — hybrid weekly list row using Weekly Setup 1 + 2 references
- Create: `src/components/WeekDayStrip.tsx` — reusable seven-day selector strip for Weekly and block recurrence selection
- Create: `src/components/BlockCard.tsx` — active/next block card for the Now screen
- Create: `src/components/RunwayStepBadge.tsx` — runway step node/badge used in the Now runway strip
- Create: `src/components/RunwayCountdownRing.tsx` — animated progress ring for the Now screen countdown
- Create: `src/domain/types.ts` — canonical approved data model for blocks, sounds, settings, and alarms
- Create: `src/domain/soundLibrary.ts` — static bundled sound catalog grouped by `SoundGroup`
- Create: `src/domain/blockUtils.ts` — pure block lookup, overlap, duration, recurrence, and runway helpers
- Create: `src/domain/runwayScheduler.ts` — pure alarm-request construction for enabled runway steps
- Create: `src/storage/storageKeys.ts` — AsyncStorage key constants
- Create: `src/storage/settingsStore.ts` — persisted app settings reader/writer helpers
- Create: `src/storage/blockStore.ts` — persisted block CRUD plus alarm-id replacement helpers
- Create: `src/hooks/useAlarmPermission.ts` — permission state hook with foreground refresh
- Create: `src/hooks/useSoundPreview.ts` — single-sound preview playback hook using stored volume
- Create: `src/hooks/useBlocks.ts` — in-memory block state + create/update/delete actions backed by storage and alarm scheduling
- Create: `src/hooks/useTodaySchedule.ts` — 1-second schedule derivation hook consuming in-memory blocks
- Create: `src/alarm/AlarmBridge.ts` — the only TypeScript file that imports the Expo alarm module
- Create: `src/alarm/alarmManager.ts` — block scheduling/cancellation orchestrator that writes `alarmIds` back to storage
- Create: `modules/runway-alarm/index.ts` — typed Expo module entry point
- Create: `modules/runway-alarm/ios/RunwayAlarmModule.swift` — Swift EventKit module implementation
- Create: `modules/runway-alarm/ios/RunwayAlarmModule.podspec` — CocoaPods spec for the alarm module
- Create: `app/_layout.tsx` — font loading, unsupported-device handling, stack shell, and permission gate wiring
- Create: `app/index.tsx` — startup redirect based on settings + permission status
- Create: `app/(tabs)/_layout.tsx` — four-tab layout using `RunwayTabBar`
- Create: `app/(tabs)/now.tsx` — Now tab screen matching `Now View.html`
- Create: `app/(tabs)/blocks.tsx` — Blocks tab screen matching `Blocks List.html`
- Create: `app/(tabs)/weekly.tsx` — Weekly tab screen hybridizing `Weekly Setup 1.html` and `Weekly Setup 2.html`
- Create: `app/(tabs)/sounds.tsx` — Sounds tab screen matching `Sounds Picker.html`
- Create: `app/onboarding.tsx` — first-launch permission education flow matching `Onboarding.html`
- Create: `app/block/[id].tsx` — create/edit block screen matching `Blocks Editor.html`
- Create: `assets/sounds/*.mp3` — bundled sound assets referenced by `soundLibrary.ts`
- Modify: `App.tsx` — switch entry point to Expo Router
- Modify: `package.json` — add Expo Router, NativeWind, font, storage, AV, and related dependencies; set `main` to `expo-router/entry`
- Modify: `app.json` — lock iOS-only config, deployment target, and Expo module/plugin wiring
- Modify: `babel.config.js` — enable NativeWind and Reanimated transforms
- Modify: `tsconfig.json` — add path aliasing and NativeWind/Expo Router-friendly compiler config
- Modify: `knip.json` — mark Expo Router route files and module entry points as knip entries so all created files remain reachable

---

## Supersedes the old plan

This document replaces `docs/plans/2026-04-02-runway-implementation-plan.md`.

Key corrections:
- It uses meaningful vertical slices instead of horizontal layer-by-layer work.
- It follows the approved screen/file structure exactly: `app/(tabs)/now.tsx`, `blocks.tsx`, `weekly.tsx`, `sounds.tsx`, plus onboarding, editor, permission-denied, and unsupported-device states.
- It uses the approved data model from `docs/specs/2026-04-04-runway-design.md` exactly, including `BlockCategory`, lowercase `runwayConfig` keys (`t15`, `t5`, `t0`), per-step `enabled`, persisted `alarmIds`, and the full `AppSettings` shape.
- It treats the HTML design files and `DESIGN.md` as the visual source of truth; no new visual language is introduced.
- It explicitly includes NativeWind and design-system setup required to make the React Native implementation match the HTML deliverables.
- It accounts for knip with Expo Router by making route files explicit knip entries.

---

### Task 1: Build the NativeWind app shell, fonts, routing, and unsupported-device flow

**Design files:** `designs/html/DESIGN.md`, `designs/html/Unsupported Device.html`, `designs/html/Now View.html`, `designs/html/Blocks List.html`, `designs/html/Weekly Setup 1.html`, `designs/html/Sounds Picker.html`

**Files:**
- `package.json` — modify
- `app.json` — modify
- `babel.config.js` — modify
- `tsconfig.json` — modify
- `knip.json` — modify
- `App.tsx` — modify
- `tailwind.config.js` — create
- `metro.config.js` — create
- `global.css` — create
- `nativewind-env.d.ts` — create
- `src/designSystem/tokens.ts` — create
- `src/platform/platformGuard.ts` — create
- `src/components/RunwayTabBar.tsx` — create
- `src/components/UnsupportedDeviceScreen.tsx` — create
- `app/_layout.tsx` — create
- `app/index.tsx` — create
- `app/(tabs)/_layout.tsx` — create
- `app/(tabs)/now.tsx` — create
- `app/(tabs)/blocks.tsx` — create
- `app/(tabs)/weekly.tsx` — create
- `app/(tabs)/sounds.tsx` — create
- `app/onboarding.tsx` — create
- `app/block/[id].tsx` — create

**What to build:**

`package.json`:
- Set `main` to `"expo-router/entry"`.
- Add runtime dependencies required by the approved architecture: `expo-router`, `nativewind`, `tailwindcss`, `react-native-reanimated`, `expo-blur`, `expo-linear-gradient`, `expo-font`, `@expo-google-fonts/manrope`, `@expo-google-fonts/noto-serif`, `@react-native-async-storage/async-storage`, `expo-av`, and any Expo module dependency needed by the Swift bridge entry point.
- Do not add ESLint or Prettier packages; Biome remains the sole formatter/linter.

`app.json`:
- Restrict the app to iOS and set `ios.deploymentTarget` to `26.0`.
- Add Expo Router and the local alarm module plugin entries.
- Preserve a configuration that keeps the app offline-only; no analytics or remote services.

`babel.config.js`:
- Keep `babel-preset-expo`.
- Add `nativewind/babel` and `react-native-reanimated/plugin` in the correct order so NativeWind classnames and Reanimated-based UI primitives both work.

`tsconfig.json`:
- Add `baseUrl` and `paths` for `~/* -> src/*`.
- Include `nativewind-env.d.ts` in the project includes.

`knip.json`:
- Expand `entry` so Expo Router routes and the alarm module entry are treated as roots:
  - `App.tsx`
  - `app/**/*.{ts,tsx}`
  - `modules/runway-alarm/index.ts`
- Keep the existing project globs; this change exists solely to stop Expo Router route files from being flagged as unreachable.

`tailwind.config.js`:
- Export a Tailwind config that mirrors `DESIGN.md` tokens exactly: Soft Nocturne surface colors, primary/secondary/tertiary/warm-sand accents, editorial spacing scale, Noto Serif + Manrope font families, and the roundedness values used across the HTML files.
- Expose semantic color names for all design files rather than ad-hoc per-screen literals.

`metro.config.js`:
- Wrap Expo’s default Metro config with NativeWind support using `global.css` as the stylesheet input.

`global.css`:
- Include Tailwind base/component/utility directives.
- Define any shared utility classes needed to reproduce the glass/backdrop and no-line design rules without introducing a parallel styling system.

`nativewind-env.d.ts`:
- Add the NativeWind triple-slash reference so `className` usage is typed.

`src/designSystem/tokens.ts`:
- Export `colors`, `spacing`, `radii`, `typography`, and `tabAccents` objects matching `DESIGN.md`.
- Export `glassStyles` and `ghostBorderColor` values for RN APIs that cannot use Tailwind classes directly (for example, SVG strokes, blur overlays, and shadows).

`src/platform/platformGuard.ts`:
- `isPlatformSupported(): boolean` — return `true` only for iOS 26 or newer.
- `PlatformUnsupportedError` — `new PlatformUnsupportedError(platform: string, version: string)`; store `platform` and `version` on the error instance.

`src/components/UnsupportedDeviceScreen.tsx`:
- `UnsupportedDeviceScreen(props: { platform: string; version: string; onLearnMore: () => void }): React.JSX.Element`
- Render the layout from `Unsupported Device.html` exactly: serif headline, warm-sand icon, detected platform/version line, glass top strip, and tonal atmospheric background.
- `onLearnMore` should be wired by the caller; the screen itself stays presentational.

`src/components/RunwayTabBar.tsx`:
- `RunwayTabBar(props: BottomTabBarProps): React.JSX.Element`
- Render the four tabs in this exact order: Now, Blocks, Weekly, Sounds.
- Match the glassmorphism, uppercase Manrope labels, filled active icon state, and per-tab accent behavior shown across the design files.
- Use `tabAccents` from `tokens.ts` so active colors stay consistent with the designs.

`app/_layout.tsx`:
- Default export `RootLayout(): React.JSX.Element`.
- Import `../global.css` once.
- Load the Noto Serif and Manrope font families before rendering the navigation tree.
- Call `isPlatformSupported()` once during layout initialization; when unsupported, render `UnsupportedDeviceScreen` with the actual platform/version values.
- When supported, render an Expo Router `<Stack>` with `(tabs)`, `onboarding`, and `block/[id]` routes.
- Do not include permission logic yet; that arrives in Task 2.

`app/index.tsx`:
- Default export `IndexScreen(): null`.
- Immediately `router.replace("/onboarding")` on mount so the first routed experience is stable before permission state is introduced.

`app/(tabs)/_layout.tsx`:
- Default export `TabsLayout(): React.JSX.Element`.
- Use Expo Router `<Tabs>` with `tabBar={(props) => <RunwayTabBar {...props} />}`.
- Declare the four route names exactly: `now`, `blocks`, `weekly`, `sounds`.

`app/(tabs)/now.tsx`, `app/(tabs)/blocks.tsx`, `app/(tabs)/weekly.tsx`, `app/(tabs)/sounds.tsx`, `app/onboarding.tsx`, `app/block/[id].tsx`:
- Create shell screens that already use the correct background color, safe-area spacing, and header/title typography for their eventual design file.
- Each file must export a reachable React component now; later tasks replace the body content with the full feature implementation.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-04-04-runway-design.md` and this commit hash

---

### Task 2: Deliver onboarding, permission gating, and the native alarm bridge contract

**Design files:** `designs/html/Onboarding.html`, `designs/html/Permission Denied.html`, `designs/html/DESIGN.md`

**Files:**
- `src/domain/types.ts` — create
- `src/storage/storageKeys.ts` — create
- `src/storage/settingsStore.ts` — create
- `modules/runway-alarm/index.ts` — create
- `modules/runway-alarm/ios/RunwayAlarmModule.swift` — create
- `modules/runway-alarm/ios/RunwayAlarmModule.podspec` — create
- `src/alarm/AlarmBridge.ts` — create
- `src/hooks/useAlarmPermission.ts` — create
- `src/components/PermissionDeniedScreen.tsx` — create
- `src/components/PermissionGate.tsx` — create
- `app/onboarding.tsx` — modify
- `app/_layout.tsx` — modify
- `app/index.tsx` — modify

**What to build:**

`src/domain/types.ts`:
- Define the approved canonical contract exactly:
  - `export type BlockCategory = "DEEP_WORK" | "RECOVERY" | "COLLABORATION" | "GROUNDED";`
  - `export type RunwayStep = "T15" | "T5" | "T0";`
  - `export interface RunwayStepConfig { soundId: string; enabled: boolean; }`
  - `export interface RunwayConfig { t15: RunwayStepConfig; t5: RunwayStepConfig; t0: RunwayStepConfig; }`
  - `export interface Block { id: string; title: string; category: BlockCategory; startTime: string; endTime: string; recurrence: number[]; runwayConfig: RunwayConfig; alarmIds: string[]; }`
  - `export type SoundGroup = "GENTLE" | "CLEAR" | "FIRM";`
  - `export interface Sound { id: string; name: string; group: SoundGroup; assetPath: string; }`
  - `export interface AppSettings { defaultSoundProfileId: string | null; onboardingComplete: boolean; volume: number; hapticsEnabled: boolean; fadeInEnabled: boolean; }`
  - `export interface AlarmRequest { blockId: string; step: RunwayStep; scheduledAt: string; soundId: string; }`
  - `export interface AlarmResult { step: RunwayStep; alarmId: string; success: boolean; errorCode: string | null; }`
- Keep this file pure TypeScript with no React or device imports.

`src/storage/storageKeys.ts`:
- Export `STORAGE_KEYS` with `SETTINGS` and `BLOCKS` keys only; do not reintroduce a sound-profile store that the approved spec does not define.

`src/storage/settingsStore.ts`:
- `DEFAULT_SETTINGS: AppSettings` — initialize from the design/spec defaults:
  - `defaultSoundProfileId: null`
  - `onboardingComplete: false`
  - `volume: 0.64`
  - `hapticsEnabled: true`
  - `fadeInEnabled: false`
- `loadSettings(): Promise<AppSettings>` — return defaults when storage is empty, throw a storage-specific error when JSON is invalid.
- `saveSettings(settings: AppSettings): Promise<void>` — persist the full object.
- `updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>` — merge into the stored object, clamp `volume` into `0..1`, and return the saved result.

`modules/runway-alarm/index.ts`:
- Export a typed module interface with:
  - `getPermissionStatus(): Promise<"granted" | "denied" | "unknown">`
  - `requestPermission(): Promise<"granted" | "denied">`
  - `scheduleAlarms(requests: AlarmRequest[]): Promise<AlarmResult[]>`
  - `cancelAlarms(alarmIds: string[]): Promise<void>`
- Re-export the native module via Expo Modules, not `NativeModules` directly.

`modules/runway-alarm/ios/RunwayAlarmModule.swift`:
- Implement the Expo Module in Swift only.
- Expose `getPermissionStatus`, `requestPermission`, `scheduleAlarms`, and `cancelAlarms`.
- Permission methods must map EventKit authorization into `granted`, `denied`, or `unknown`.
- `scheduleAlarms` must accept an array of `AlarmRequest`, create one EventKit reminder/alarm per request, and return an `AlarmResult[]` preserving the input order and `step` values.
- `cancelAlarms` must remove every EventKit item whose identifier appears in the input array.
- All failures must resolve back into typed error codes instead of crashing the JS bridge.

`modules/runway-alarm/ios/RunwayAlarmModule.podspec`:
- Standard Expo Module podspec with EventKit linkage and iOS 26 deployment target.

`src/alarm/AlarmBridge.ts`:
- `getPermissionStatus(): Promise<"granted" | "denied" | "unknown">`
- `requestPermission(): Promise<"granted" | "denied">`
- `scheduleAlarms(requests: AlarmRequest[]): Promise<AlarmResult[]>`
- `cancelAlarms(alarmIds: string[]): Promise<void>`
- This file must be the only TypeScript import site for `modules/runway-alarm/index.ts`.
- Normalize native exceptions into a small, typed JS error shape so hooks and screens can show deterministic messages.

`src/hooks/useAlarmPermission.ts`:
- `useAlarmPermission(): { status: "granted" | "denied" | "unknown"; requestPermission: () => Promise<"granted" | "denied">; refreshPermission: () => Promise<void>; }`
- On mount, call `getPermissionStatus()`.
- Subscribe to app foreground transitions and re-run `refreshPermission()` so the Settings return path works.

`src/components/PermissionDeniedScreen.tsx`:
- `PermissionDeniedScreen(props: { onOpenSettings: () => void; onRetry: () => Promise<void> | void }): React.JSX.Element`
- Match `Permission Denied.html` exactly: centered icon narrative, serif title, warm-sand ghost button, secondary retry action, and suppressed bottom-nav treatment.

`src/components/PermissionGate.tsx`:
- `PermissionGate(props: { status: "granted" | "denied" | "unknown"; onOpenSettings: () => void; onRetry: () => Promise<void> | void; children: React.ReactNode; }): React.JSX.Element`
- Render `children` for `granted` and `unknown` so onboarding can still route on first launch.
- Render `PermissionDeniedScreen` only for `denied`.
- Do not fetch permission state internally.

`app/onboarding.tsx`:
- Replace the shell with the full screen from `Onboarding.html`.
- Use `useAlarmPermission()` and `updateSettings()`.
- Button behavior:
  > 1. Disable the CTA while a permission request is in flight.
  > 2. Call `requestPermission()`.
  > 3. If the result is `granted`, persist `onboardingComplete: true` and route to `/(tabs)/now`.
  > 4. If the result is `denied`, leave navigation alone; the root `PermissionGate` will swap to the denied screen.
- Keep the copy and editorial spacing faithful to the HTML file.

`app/_layout.tsx`:
- Wrap the supported-device stack in `PermissionGate`.
- Wire `onOpenSettings` with a native Settings deep link.
- Wire `onRetry` to `refreshPermission` from `useAlarmPermission()`.

`app/index.tsx`:
- Replace the temporary fixed redirect with conditional startup logic:
  > 1. Load settings from `settingsStore`.
  > 2. Read permission status from `AlarmBridge`.
  > 3. If `settings.onboardingComplete` is `false` or permission status is `unknown`, route to `/onboarding`.
  > 4. If permission status is `granted`, route to `/(tabs)/now`.
  > 5. If permission status is `denied`, route to `/(tabs)/now`; `PermissionGate` will replace the visible content with the denied view.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-04-04-runway-design.md` and this commit hash

---

### Task 3: Build the Sounds tab with bundled catalog, preview playback, and persisted app audio settings

**Design file:** `designs/html/Sounds Picker.html`

**Files:**
- `assets/sounds/*.mp3` — create
- `src/domain/soundLibrary.ts` — create
- `src/hooks/useSoundPreview.ts` — create
- `src/components/SoundRow.tsx` — create
- `app/(tabs)/sounds.tsx` — modify

**What to build:**

`assets/sounds/*.mp3`:
- Add the bundled audio assets referenced by the catalog. The filenames must match `soundLibrary.ts` exactly so Expo bundling stays deterministic.

`src/domain/soundLibrary.ts`:
- Export `SOUNDS: Sound[]` with a stable catalog covering all three sound groups.
- Include ids and asset paths that support the UI language already present in `Sounds Picker.html`.
- Export `getSoundById(id: string): Sound | undefined`.
- Export `getSoundsByGroup(group: SoundGroup): Sound[]`.
- Export `DEFAULT_NEW_BLOCK_RUNWAY: { t15: string; t5: string; t0: string }` so block creation can seed new runway configs from the approved sound catalog without adding a separate sound-profile data model.

`src/hooks/useSoundPreview.ts`:
- `useSoundPreview(): { activeSoundId: string | null; isPlaying: boolean; play: (sound: Sound) => Promise<void>; stop: () => Promise<void>; }`
- On `play(sound)`:
  > 1. Stop and unload any currently playing sound.
  > 2. Load the new sound via Expo AV.
  > 3. Read the current `volume` from `settingsStore` and apply it to playback.
  > 4. Mark `activeSoundId` and `isPlaying`.
- When playback completes naturally, reset state to idle.
- Clean up the sound object on unmount.

`src/components/SoundRow.tsx`:
- `SoundRow(props: { sound: Sound; variant: "hero" | "list" | "orb"; isSelected: boolean; isPlaying: boolean; onPlayPress: () => void; onSelectPress: () => void; }): React.JSX.Element`
- Support the three presentation modes visible in `Sounds Picker.html`:
  - large editorial cards
  - compact resonance rows
  - circular focus items
- Keep the component presentational; the screen owns playback and selection state.

`app/(tabs)/sounds.tsx`:
- Replace the shell with the full Sounds experience from `Sounds Picker.html`.
- Read and update `AppSettings` through `loadSettings()` / `updateSettings()`.
- Persist these controls exactly because they are in the approved data model and visual design:
  - `volume`
  - `hapticsEnabled`
  - `fadeInEnabled`
  - `defaultSoundProfileId`
- Organize the catalog into three visual sections that still respect the spec’s `SoundGroup` model:
  - GENTLE sounds render as the large editorial cards
  - CLEAR sounds render as the compact resonance list
  - FIRM sounds render as the circular grid
- Tapping a sound selects it as `defaultSoundProfileId`.
- Tapping play/stop uses `useSoundPreview()`.
- Render the floating mini-player shown in the HTML when a preview is active; it shows the active sound title and exposes a stop action.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-04-04-runway-design.md` and this commit hash

---

### Task 4: Build block management end-to-end — blocks list, block editor, storage, overlap detection, and alarm scheduling

**Design files:** `designs/html/Blocks List.html`, `designs/html/Blocks Editor.html`, `designs/html/Weekly Setup 1.html`, `designs/html/Weekly Setup 2.html`, `designs/html/DESIGN.md`

**Files:**
- `src/designSystem/categoryStyles.ts` — create
- `src/domain/blockUtils.ts` — create
- `src/domain/runwayScheduler.ts` — create
- `src/storage/blockStore.ts` — create
- `src/alarm/alarmManager.ts` — create
- `src/hooks/useBlocks.ts` — create
- `src/components/BlockListRow.tsx` — create
- `src/components/RunwayStepToggleRow.tsx` — create
- `src/components/ConflictBanner.tsx` — create
- `src/components/StorageErrorState.tsx` — create
- `app/(tabs)/blocks.tsx` — modify
- `app/block/[id].tsx` — modify

**What to build:**

`src/designSystem/categoryStyles.ts`:
- Export `CATEGORY_STYLES: Record<BlockCategory, { label: string; sectionTitle: string; icon: string; accentColor: string; accentClassName: string; pipClassName: string; }>`.
- Map categories to the approved visual system:
  - `DEEP_WORK` -> primary / focus-session language
  - `RECOVERY` -> secondary / recovery language
  - `COLLABORATION` -> tertiary / collaboration language
  - `GROUNDED` -> warm-sand / grounding language
- Reuse this single mapping across Blocks, Weekly, Now, and the editor.

`src/domain/blockUtils.ts`:
- Keep every export pure.
- `toMinutes(time: string): number` — parse local `HH:MM` strings and throw on invalid format.
- `formatTime(minutes: number): string` — emit zero-padded `HH:MM`.
- `getIsoWeekday(date: Date): number` — Monday = 1, Sunday = 7.
- `blockOccursOnDate(block: Block, date: Date): boolean` — return `true` when `block.recurrence` contains the ISO weekday.
- `getBlocksForDate(blocks: Block[], date: Date): Block[]` — filter by recurrence and sort by start time.
- `getActiveBlock(blocks: Block[], now: Date): Block | undefined` — derive today’s active block.
- `getNextBlock(blocks: Block[], now: Date): Block | undefined` — derive the next block later today.
- `getTimeUntilEnd(block: Block, now: Date): number` — return whole minutes remaining, minimum `0`.
- `getNextRunwayStep(block: Block, now: Date): { step: RunwayStep; scheduledAt: Date } | undefined` — return the next enabled step strictly after `now`.
- `detectOverlaps(blocks: Block[]): Array<{ older: Block; newer: Block }>` — flag overlaps only when two blocks share at least one recurrence day and their time ranges intersect.
- `getBlockDurationMinutes(block: Block): number` — derive the duration used in list metadata.
- `describeRecurrence(recurrence: number[]): string` — compact human label used by the Blocks list and editor summary.

`src/domain/runwayScheduler.ts`:
- `buildAlarmRequests(block: Block, date: Date): AlarmRequest[]`
- For each enabled runway step, create one `AlarmRequest` with the block id, step, the concrete local occurrence datetime on `date`, and the configured `soundId`.
- Skip disabled steps entirely.
- Clamp any step that would fall before the block start time up to the block start time rather than producing an impossible negative time.

`src/storage/blockStore.ts`:
- `loadBlocks(): Promise<Block[]>`
- `saveBlocks(blocks: Block[]): Promise<void>`
- `saveBlock(block: Block): Promise<Block>` — insert or replace by `id`, persist, return the saved block.
- `deleteBlock(blockId: string): Promise<void>`
- `replaceBlockAlarmIds(blockId: string, alarmIds: string[]): Promise<Block>` — write back scheduled EventKit identifiers after successful scheduling.
- Throw typed read/write errors so UI hooks can surface deterministic retry states.

`src/alarm/alarmManager.ts`:
- `scheduleForBlock(block: Block, fromDate: Date): Promise<void>`
- `cancelForBlock(block: Block): Promise<void>`
- `rescheduleForBlockUpdate(previousBlock: Block, nextBlock: Block, fromDate: Date): Promise<void>`
- Scheduling behavior:
  > 1. Compute every matching recurrence date in the rolling 7-day window starting at `fromDate`.
  > 2. Build alarm requests for each occurrence with `buildAlarmRequests`.
  > 3. Call `AlarmBridge.scheduleAlarms(requests)` once with the flattened array.
  > 4. Collect successful `alarmId`s and persist them back to the block via `replaceBlockAlarmIds`.
  > 5. If scheduling partially fails, keep the block saved, clear any just-created alarms that succeeded in the same batch, and throw a typed error so the UI can show “saved but alarms not scheduled.”
- Cancellation behavior:
  > If `block.alarmIds` is empty, return immediately.
  > Otherwise cancel them through `AlarmBridge.cancelAlarms` and clear the stored `alarmIds`.

`src/hooks/useBlocks.ts`:
- `useBlocks(): { blocks: Block[]; loading: boolean; error: string | null; createBlock: (input: Omit<Block, "id" | "alarmIds">) => Promise<Block>; updateBlock: (block: Block) => Promise<Block>; deleteBlock: (blockId: string) => Promise<void>; reload: () => Promise<void>; }`
- Load all blocks once from `blockStore` and keep them in memory.
- `createBlock`:
  > 1. Create the UUID and initialize `alarmIds: []`.
  > 2. Run overlap detection against the full saved set including the candidate.
  > 3. Persist the block first.
  > 4. Call `scheduleForBlock(savedBlock, new Date())`.
  > 5. Reload or update local state from storage so returned `alarmIds` are fresh.
- `updateBlock`:
  > 1. Detect overlaps against the updated collection.
  > 2. Persist the edited block with its current `alarmIds` cleared.
  > 3. Cancel old alarms, then schedule the new version.
  > 4. Refresh local state.
- `deleteBlock`:
  > 1. Call `cancelForBlock(block)` before removing it from storage.
  > 2. Delete from storage even if cancellation fails; log the failure path and keep the UI moving, per spec.
- Surface storage errors through `error` and recover through `reload()`.

`src/components/StorageErrorState.tsx`:
- `StorageErrorState(props: { title: string; body: string; retryLabel: string; onRetry: () => Promise<void> | void; }): React.JSX.Element`
- Use the project design tokens to render a calm retry state without inventing a new visual language.

`src/components/ConflictBanner.tsx`:
- `ConflictBanner(props: { conflict: { older: Block; newer: Block }; onOpenBlock: (blockId: string) => void; }): React.JSX.Element`
- Render a warning message naming both blocks and route to the newer conflicting block when tapped.

`src/components/BlockListRow.tsx`:
- `BlockListRow(props: { block: Block; onPress: () => void; }): React.JSX.Element`
- Match `Blocks List.html`: category icon, serif title, muted metadata line, hover/press affordance, and trailing chevron reveal.
- Metadata line includes duration plus recurrence summary using `describeRecurrence`.

`src/components/RunwayStepToggleRow.tsx`:
- `RunwayStepToggleRow(props: { step: RunwayStep; label: string; detail: string; accentColor: string; enabled: boolean; selectedSoundId: string; availableSounds: Sound[]; onToggle: (enabled: boolean) => void; onSelectSound: (soundId: string) => void; }): React.JSX.Element`
- Match the row rhythm from `Blocks Editor.html`: circular T-minus chip, descriptive copy, sound selector control, and pill toggle.

`app/(tabs)/blocks.tsx`:
- Replace the shell with the full Blocks screen from `Blocks List.html`.
- Use `useBlocks()`.
- Group blocks by `CATEGORY_STYLES[block.category].sectionTitle`.
- Render `StorageErrorState` when `error` is present and there are no usable blocks in memory.
- Render the floating add button from the design and route it to `/block/new`.
- Tapping a row routes to `/block/[id]`.

`app/block/[id].tsx`:
- Replace the shell with the full block editor from `Blocks Editor.html`.
- Route param behavior:
  - `id === "new"` => create mode
  - otherwise load the existing block from `useBlocks().blocks`
- Local form state:
  - `title: string`
  - `category: BlockCategory`
  - `startTime: string`
  - `endTime: string`
  - `recurrence: number[]`
  - `runwayConfig: RunwayConfig`
  - `formError: string | null`
- New-block defaults:
  - `category` defaults to `DEEP_WORK`
  - `recurrence` defaults to `[1, 2, 3, 4, 5]`
  - each runway step uses `DEFAULT_NEW_BLOCK_RUNWAY` from `soundLibrary.ts` and `enabled: true`
- Validation:
  - title required
  - `endTime` must be after `startTime`
  - require at least one selected recurrence day in the current V1 UI, even though the canonical type allows empty recurrence for future one-time support
- Visual reconciliation rule for missing editor controls:
  - Render the spec-required category selector using the category chips/badges already established in `Weekly Setup 2.html` and `Blocks List.html`
  - Render recurrence selection with the day-strip treatment from `Weekly Setup 1.html`
  - Do not invent a new card or form style for either control
- Save flow:
  > Call `createBlock` or `updateBlock`, show inline error text when alarm scheduling fails, and return to `/blocks` only after persistence succeeds.
- Delete flow:
  > Visible only in edit mode; call `deleteBlock` then `router.back()`.

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-04-04-runway-design.md` and this commit hash

---

### Task 5: Build the Weekly tab as the specified hybrid of Weekly Setup 1 and Weekly Setup 2

**Design files:** `designs/html/Weekly Setup 1.html`, `designs/html/Weekly Setup 2.html`

**Files:**
- `src/components/CategoryPip.tsx` — create
- `src/components/WeekDayStrip.tsx` — create
- `src/components/WeeklyBlockListItem.tsx` — create
- `app/(tabs)/weekly.tsx` — modify

**What to build:**

`src/components/CategoryPip.tsx`:
- `CategoryPip(props: { category: BlockCategory; size?: "sm" | "md"; }): React.JSX.Element`
- Render the colored pip defined by `CATEGORY_STYLES` and used in the Weekly list rows.

`src/components/WeekDayStrip.tsx`:
- `WeekDayStrip(props: { selectedDate: Date; onSelectDate: (date: Date) => void; weekAnchor: Date; dimWeekends?: boolean; }): React.JSX.Element`
- Render the seven-day strip matching `Weekly Setup 1.html`: uppercase day labels, serif dates, active-day dot, and dimmed weekend treatment.

`src/components/WeeklyBlockListItem.tsx`:
- `WeeklyBlockListItem(props: { block: Block; onPress: () => void; }): React.JSX.Element`
- Hybridize the two weekly references exactly:
  - row spacing and serif headline from `Weekly Setup 2.html`
  - timer icon + duration + category badge metadata from `Weekly Setup 1.html`
  - category pip color from `CATEGORY_STYLES`

`app/(tabs)/weekly.tsx`:
- Replace the shell with the hybrid Weekly screen required by the spec.
- Use `useBlocks()` and `getBlocksForDate(blocks, selectedDate)`.
- Keep local state:
  - `weekAnchor: Date` — Monday of the visible week
  - `selectedDate: Date`
- Header:
  - week number display
  - seven-day strip
  - weekends dimmed
  - omit the capacity bar completely
- Body:
  - selected day’s blocks only, not seven stacked day sections
  - render a `ConflictBanner` at the top when any stored blocks overlap on any shared recurrence day
  - render `StorageErrorState` on load failure with retry
- FAB:
  - use the active-tab accent color defined in the design system and route to `/block/new`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-04-04-runway-design.md` and this commit hash

---

### Task 6: Build the live Now tab with countdown ring, runway strip, next block preview, and overlap warning

**Design file:** `designs/html/Now View.html`

**Files:**
- `src/components/BlockCard.tsx` — create
- `src/components/RunwayStepBadge.tsx` — create
- `src/components/RunwayCountdownRing.tsx` — create
- `src/hooks/useTodaySchedule.ts` — create
- `app/(tabs)/now.tsx` — modify

**What to build:**

`src/hooks/useTodaySchedule.ts`:
- `useTodaySchedule(blocks: Block[]): { now: Date; todayBlocks: Block[]; activeBlock: Block | undefined; nextBlock: Block | undefined; timeUntilEnd: number | null; nextRunwayStep: { step: RunwayStep; scheduledAt: Date } | undefined; overlaps: Array<{ older: Block; newer: Block }>; }`
- Set up a 1-second interval on mount and clear it on unmount.
- Derive everything from the passed `blocks` array; do not read storage in this hook.
- On each tick:
  > 1. Filter today’s blocks with `getBlocksForDate`.
  > 2. Derive the active block, next block, time remaining, next enabled runway step, and overlaps.

`src/components/RunwayCountdownRing.tsx`:
- `RunwayCountdownRing(props: { elapsedRatio: number; remainingLabel: string; }): React.JSX.Element`
- Render the circular timer from `Now View.html` with an SVG progress ring and warm-sand remaining-time typography.
- Clamp `elapsedRatio` into `0..1` before drawing.

`src/components/RunwayStepBadge.tsx`:
- `RunwayStepBadge(props: { step: RunwayStep; state: "completed" | "active" | "upcoming"; label: string; }): React.JSX.Element`
- Render one node in the three-step runway strip, matching the color and typography transitions in the design.

`src/components/BlockCard.tsx`:
- `BlockCard(props: { block: Block; variant: "active" | "next"; timeUntilEnd: number | null; onPress?: () => void; }): React.JSX.Element`
- `variant: "active"` supports the current-block layout.
- `variant: "next"` supports the “Coming Up Next” presentation with duration and descriptive metadata.

`app/(tabs)/now.tsx`:
- Replace the shell with the full Now screen from `Now View.html`.
- Use `useBlocks()` to obtain in-memory blocks and `useTodaySchedule(blocks)` to derive live state.
- Screen behavior:
  - when blocks are still loading, keep the page shell visible but omit the dynamic body content
  - when storage load fails, render `StorageErrorState`
  - when overlaps exist, render `ConflictBanner` above the main content
  - when there is no active block, render the exact empty-state copy in the same typographic system rather than inventing a new screen
- Runway strip behavior:
  - completed steps render as completed
  - the next enabled step renders as active
  - later enabled steps render as upcoming
  - disabled steps remain visually absent from the active highlight logic
- Next block preview:
  - show the next upcoming block for today only
  - show duration derived from `getBlockDurationMinutes`

- [ ] **Verify:** `make check` — all checks must pass before committing
- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.
- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with `docs/specs/2026-04-04-runway-design.md` and this commit hash

---

## Execution notes

Work through tasks in order. Each task is a self-contained feat commit:
1. Read the task and the listed design file(s)
2. Implement the files exactly as specified
3. Run `make check`
4. Invoke the atomic-committer agent for the feat commit
5. Start a fresh session and run test-writer with `docs/specs/2026-04-04-runway-design.md` and the new commit hash
6. Move to the next task only after the previous task is green

This plan is the only implementation plan that should be followed for the approved 2026-04-04 spec.