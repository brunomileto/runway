# Runway V1 — Expo Notifications Implementation Plan

**Goal:** Build the complete Runway V1 app: onboarding, permission handling, block CRUD with local notification scheduling (T-15 / T-5 / T-0), a Now view, a Weekly view, a Sounds tab, and all pixel-perfect screens from the Soft Nocturne design system.

**Architecture:** The app is split into four downward-dependent layers — pure domain logic, a thin expo-notifications delivery boundary, a storage and orchestration layer (AsyncStorage), and a UI layer of thin screens backed by hooks. Every task delivers one working end-to-end capability so the app is always in a shippable state after each commit.

**Tech Stack:** React Native, Expo SDK 54.0.2, Expo Router, TypeScript strict, NativeWind v4, AsyncStorage, expo-notifications (to be added), expo-av, expo-linear-gradient, Biome.

**Files:**

Create:
- `app/_layout.tsx` — root Expo Router layout: font loading, safe area, startup routing
- `app/index.tsx` — startup gate: loads settings, checks iOS version, routes to unsupported / onboarding / tabs
- `app/onboarding.tsx` — onboarding screen (permission request)
- `app/notifications-disabled.tsx` — degraded-mode screen shown when permission denied
- `app/unsupported-device.tsx` — iOS version gate screen
- `app/(tabs)/_layout.tsx` — tab bar layout (Now / Blocks / Weekly / Sounds)
- `app/(tabs)/now.tsx` — Now tab screen
- `app/(tabs)/blocks.tsx` — Blocks tab screen
- `app/(tabs)/weekly.tsx` — Weekly tab screen
- `app/(tabs)/sounds.tsx` — Sounds tab screen
- `app/block/[id].tsx` — block create / edit screen
- `src/domain/types.ts` — all canonical app types
- `src/domain/sounds.ts` — static sound registry (Sound[] catalogue)
- `src/domain/runway.ts` — runway-step timing, recurrence expansion, active/next block, notification-request generation
- `src/notifications/notificationService.ts` — expo-notifications boundary: permission check/request, schedule, cancel
- `src/storage/settingsStorage.ts` — AsyncStorage read/write for AppSettings
- `src/storage/blocksStorage.ts` — AsyncStorage read/write for Block[]
- `src/hooks/useNotificationPermission.ts` — permission state + request
- `src/hooks/useSettings.ts` — settings load/save
- `src/hooks/useBlocks.ts` — block CRUD with notification side effects
- `src/hooks/useTodaySchedule.ts` — active/next block derivation from Block[] and current time
- `src/hooks/useSoundPreview.ts` — expo-av sound preview
- `src/hooks/useForegroundRefresh.ts` — AppState listener that re-validates on foreground
- `src/components/BlockCard.tsx` — shared block list row used in Blocks and Weekly
- `src/components/RunwayStepBadge.tsx` — T-15 / T-5 / T-0 status pip
- `src/components/RunwayStepRow.tsx` — per-step toggle + sound picker row used in block editor
- `src/components/CategoryPill.tsx` — category selection pill used in block editor
- `src/components/DataLoadError.tsx` — inferred retryable load-error state
- `src/components/SchedulingErrorBanner.tsx` — inferred non-blocking scheduling failure banner

Modify:
- `app.json` — add expo-notifications plugin entry
- `package.json` — add expo-notifications dependency
- `tailwind.config.js` — add `calm-blue`, `soft-lavender`, `sage-mint`, `warm-sand`, `charcoal`, `secondary-bg`, `surface-card`, `surface-raised`, `divider` colour aliases used across design files

Delete:
- `App.tsx` will be kept as the Expo entry point shim (no changes needed — it delegates to expo-router)

---

## Task decomposition map

Before any tasks: the four design-system colour sets used across screens share a common canonical palette already captured in `tailwind.config.js`, but several screen-specific aliases (`calm-blue`, `soft-lavender`, `sage-mint`, `charcoal`, etc.) are not yet present. Task 1 adds these alongside the `expo-notifications` dependency so every subsequent task can use them.

| Task | Capability added |
|---|---|
| 1 | Dependency + tailwind aliases — `make check` passes |
| 2 | Onboarding + permission flow — user can open the app, see onboarding, grant/deny permission, and be routed correctly |
| 3 | Now tab — static shell; shows active block, countdown, runway step badges, and next block from real storage |
| 4 | Blocks tab + block editor — user can create / edit / delete blocks; notifications are scheduled on save |
| 5 | Weekly tab — shows blocks for a selected day on a vertical timeline |
| 6 | Sounds tab — user can preview sounds, set default, toggle haptics and fade-in |
| 7 | Foreground refresh + inferred error states — app re-validates on foreground; load errors and scheduling failures surface correctly |

---

## Task 1: Install expo-notifications and extend the Tailwind token set

**Goal:** Add the `expo-notifications` package and all missing colour/alias tokens to Tailwind so subsequent tasks can use both without errors.

**Files:**
- `package.json` — add `expo-notifications` dependency
- `app.json` — add `expo-notifications` plugin
- `tailwind.config.js` — extend colour map with aliases used across designs

**What to build:**

`package.json`:
- Add `"expo-notifications": "~0.30.0"` to `dependencies` (Expo SDK 54.0.2 compatible version). Run `pnpm install` after editing.

`app.json`:
- Add `"expo-notifications"` to the `plugins` array (before `expo-router`).

`tailwind.config.js`:
- Add the following to the `colors` extension block. These aliases map the screen-specific names from design HTML files to canonical Soft Nocturne palette values:
  - `"calm-blue": "#7FA8FF"` — used in Now tab, Blocks editor, Sounds tab for primary interactive colour
  - `"soft-lavender": "#B39DFF"` — T-15 step colour (maps to `secondary-dim`)
  - `"sage-mint": "#7FD1B9"` — T-5 step colour (maps to `tertiary-dim`)
  - `"charcoal": "#0B0D10"` — Now tab background (slightly deeper than `surface`)
  - `"secondary-bg": "#12161B"` — Sounds tab secondary background
  - `"surface-card": "#171C22"` — Sounds tab card surface
  - `"surface-raised": "#1D232B"` — Sounds tab raised surface
  - `"divider": "#2A313A"` — Sounds tab divider colour
  - `"primary-text": "#F3F5F7"` — Sounds tab primary text (maps to `on-surface` at full opacity)
  - `"secondary-text": "#B8C0C8"` — Sounds tab secondary text
  - `"muted-text": "#8A949E"` — Sounds tab muted text
  - `"accent-warm": "#E3C38A"` — editor alias for `warm-sand`

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path (`thoughts/shared/specs2026-04-05-runway-expo-notifications-design.md`) and this commit hash.

---

## Task 2: Onboarding, permission gate, and app startup routing

**Goal:** After this commit, a user can open the app, see the onboarding screen, tap "Allow & Begin" to request notification permission, and be routed to the tab shell (or to the notifications-disabled screen if denied), with iOS version checking and settings persistence.

**Design files:**
- `designs/onboarding_transition_cues/code.html`
- `designs/notifications_disabled_state/code.html`
- `designs/unsupported_device_header_fixed/code.html`

**Files:**
- `src/domain/types.ts` — create
- `src/storage/settingsStorage.ts` — create
- `src/notifications/notificationService.ts` — create
- `src/hooks/useNotificationPermission.ts` — create
- `src/hooks/useSettings.ts` — create
- `app/_layout.tsx` — create
- `app/index.tsx` — create
- `app/onboarding.tsx` — create
- `app/notifications-disabled.tsx` — create
- `app/unsupported-device.tsx` — create
- `app/(tabs)/_layout.tsx` — create (stub tabs; real screens come in Tasks 3-6)
- `app/(tabs)/now.tsx` — create (stub placeholder)
- `app/(tabs)/blocks.tsx` — create (stub placeholder)
- `app/(tabs)/weekly.tsx` — create (stub placeholder)
- `app/(tabs)/sounds.tsx` — create (stub placeholder)

**What to build:**

`src/domain/types.ts`:
- Export all canonical types exactly as defined in the spec data model section:
  - `BlockCategory = "FOCUS" | "RECOVERY" | "SOCIAL" | "ANCHOR"`
  - `RunwayStep = "T15" | "T5" | "T0"`
  - `RunwayStepConfig`, `RunwayConfig`, `Block`, `SoundGroup`, `Sound`, `AppSettings`, `NotificationRequest`, `NotificationResult`
- No imports from React, AsyncStorage, or Expo. Pure TypeScript only.

`src/storage/settingsStorage.ts`:
- `loadSettings(): Promise<AppSettings>` — reads key `"runway:settings"` from AsyncStorage; returns the parsed value or a default `AppSettings` object if the key is absent or the parse fails. Default: `{ onboardingComplete: false, defaultSoundProfileId: null, volume: 0.64, hapticsEnabled: true, fadeInEnabled: false }`.
- `saveSettings(settings: AppSettings): Promise<void>` — serialises and writes to `"runway:settings"`. Throws `StorageWriteError` (a plain `Error` with `code: "STORAGE_WRITE"`) if the write fails.

`src/notifications/notificationService.ts`:
- `checkPermission(): Promise<"granted" | "denied" | "undetermined">` — calls `Notifications.getPermissionsAsync()`, returns one of the three string literals based on `status`.
- `requestPermission(): Promise<"granted" | "denied">` — calls `Notifications.requestPermissionsAsync()`, returns `"granted"` or `"denied"`. If the platform call throws, catches and returns `"denied"`.
- `scheduleNotification(req: NotificationRequest): Promise<NotificationResult>` — calls `Notifications.scheduleNotificationAsync` with a date trigger set to `new Date(req.scheduledAt)`, content `{ title: req.title, body: req.body, sound: true }`, and identifier derived from `"${req.blockId}-${req.step}"`. Returns `NotificationResult` with `success: true` and the returned `notificationId`. If the call throws, returns `NotificationResult` with `success: false` and `errorCode: "SCHEDULE_FAILED"`.
- `cancelNotifications(ids: string[]): Promise<void>` — calls `Notifications.cancelScheduledNotificationAsync` for each ID in sequence. Swallows individual failures but rethrows if all fail (i.e., if `ids` is non-empty and no cancellation succeeded, throws `Error` with `code: "CANCEL_ALL_FAILED"`).
- Import from `expo-notifications` only. No React or UI imports.

`src/hooks/useNotificationPermission.ts`:
- `useNotificationPermission(): { status: "granted" | "denied" | "undetermined" | "loading"; requestPermission: () => Promise<"granted" | "denied"> }` — on mount calls `checkPermission()` from `notificationService` and sets `status`. Exposes `requestPermission` which calls `requestPermission()` from `notificationService` then re-checks and updates `status`.

`src/hooks/useSettings.ts`:
- `useSettings(): { settings: AppSettings | null; loading: boolean; error: Error | null; saveSettings: (s: AppSettings) => Promise<void> }` — loads settings from `settingsStorage.loadSettings()` on mount, exposes `saveSettings` which calls `settingsStorage.saveSettings()` and updates local state. On load error, sets `error` to the caught error and `loading` to false.

`app/_layout.tsx`:
- Root Expo Router `Stack` layout.
- Loads fonts using `useFonts` from `expo-font` with the already-installed `@expo-google-fonts/noto-serif` and `@expo-google-fonts/manrope` packages: `NotoSerif_400Regular`, `NotoSerif_700Bold`, `Manrope_300Light`, `Manrope_400Regular`, `Manrope_500Medium`, `Manrope_600SemiBold`.
- Returns `null` while fonts load (prevents flash).
- Wraps the stack in `<SafeAreaProvider>` from `react-native-safe-area-context`.
- Configures `Stack.Screen` entries: `index` (headerShown: false), `onboarding` (headerShown: false), `notifications-disabled` (headerShown: false), `unsupported-device` (headerShown: false), `(tabs)` (headerShown: false), `block/[id]` (headerShown: false).

`app/index.tsx`:
- Startup routing gate — no UI rendered, just a `useEffect` on mount.
- Checks iOS version: reads `Platform.Version` from `react-native`. If the version string parses to a major version below 26, calls `router.replace("/unsupported-device")` and returns.
- Calls `loadSettings()`. On error, calls `router.replace("/unsupported-device")` (safe fallback, since we cannot know state). Note: a proper data-load error screen is wired in Task 7.
- If `settings.onboardingComplete === false`, calls `router.replace("/onboarding")`.
- Otherwise calls `checkPermission()` from `notificationService`. If `"denied"`, calls `router.replace("/notifications-disabled")`. Otherwise calls `router.replace("/(tabs)")`.
- Renders a single `View` with `className="flex-1 bg-surface"` while the async work completes (brief blank surface).

`app/onboarding.tsx` — **pixel-perfect from `designs/onboarding_transition_cues/code.html`**:

Layout: full-screen `flex-1 bg-surface` column, content centered vertically, footer pinned to bottom.

Background atmosphere (absolute, `z-0`, `pointerEvents: "none"`):
- Top-left blob: `absolute top-[10%] left-[5%] w-96 h-96 bg-primary-container/5 rounded-full blur-[120px]` — implemented as a blurred view using `expo-blur` or a plain semi-transparent rounded view.
- Bottom-right blob: `absolute bottom-[20%] right-[10%] w-[500px] h-[500px] bg-secondary-container/5 rounded-full blur-[150px]`.

Main content (`flex-1`, centered, `px-10 py-20 max-w-lg mx-auto`):
1. Icon area: `relative w-32 h-32 rounded-full border border-primary/10 bg-surface-container-low/30`. Contains the Material Symbol `moving` at `text-6xl text-primary-dim` with wght=200 weight. Absolute background glow: `absolute inset-0 bg-primary/20 blur-[80px] rounded-full scale-150`. Below icon, three dots: `w-1 h-1 rounded-full bg-tertiary/40`, `w-2 h-2 rounded-full bg-tertiary/60`, `w-1 h-1 rounded-full bg-tertiary/40`.
2. Headline group (`space-y-6 text-center mt-16`):
   - `h1`: `"Welcome to Runway"` — `font-headline text-5xl text-on-surface tracking-tight`
   - `p`: `"A sensory-aware companion to help you navigate your day with calm, clear, and staged cues during intentional transitions."` — `font-body text-lg text-on-surface-variant leading-relaxed font-light`
3. Permissions section (`space-y-4 max-w-md mx-auto mt-16 text-center`):
   - Label row: `verified_user` icon (filled, `text-secondary-dim text-xl`) + `"Transition Reminders"` label (`font-label text-xs uppercase tracking-[0.2em] font-semibold text-secondary-dim`)
   - Primary note (`font-body text-sm text-on-surface-variant leading-relaxed opacity-80`): `"To guide your transitions accurately, Runway sends staged cues as local notifications at T-15, T-5, and T-0. We use sensory-safe sounds to keep you anchored without the jar of a typical alarm."`
   - Secondary note (`font-body text-[11px] text-on-surface-variant/60 leading-relaxed mt-4 italic`): `"Note: For the best experience, please ensure notification permissions are enabled. Delivery and audibility may be affected by Silent Mode or your current Focus settings."`

Footer (`w-full px-10 pb-20 flex-col items-center`):
- Primary button: `w-full max-w-sm rounded-full py-5 overflow-hidden relative`. Inner gradient layer: `absolute inset-0 bg-gradient-to-r from-primary to-primary-container`. Button text: `"Allow & Begin"` + `east` icon (`text-lg`). Text colour: `text-on-primary font-label text-sm font-semibold tracking-widest uppercase`. On press: calls `requestPermission()` from `useNotificationPermission`. If `"granted"`, saves `settings` with `onboardingComplete: true` via `saveSettings`, then `router.replace("/(tabs)")`. If `"denied"`, saves `onboardingComplete: true`, then `router.replace("/notifications-disabled")`.
- Trust line below button: `"Nocturne Encryption Enabled"` — `font-label text-[10px] text-on-surface-variant/40 tracking-[0.3em] uppercase mt-8`.

`app/notifications-disabled.tsx` — **pixel-perfect from `designs/notifications_disabled_state/code.html`**:

Layout: `flex-1 bg-surface` column. Fixed header. Main content vertically centered.

Fixed header (`fixed top-0 w-full z-50 h-20 px-10 bg-transparent backdrop-blur-xl flex-row items-center justify-between`):
- Back button: `arrow_back` icon, `text-on-surface-variant text-2xl`. On press: `router.back()`.
- Centre: `"Runway"` — `font-headline text-lg text-[#F3F5F7] tracking-tight`.
- Right: `w-6` spacer.

Main content (`flex-1 items-center justify-center px-8 text-center max-w-lg mx-auto space-y-12`):
1. Icon area: `notifications_off` icon at `text-7xl text-tertiary` (wght=100). Background glow: `absolute inset-0 bg-tertiary/10 blur-[60px] rounded-full scale-150`.
2. Headline group (`space-y-6`):
   - `h1`: `"Reminders Paused"` — `font-headline text-4xl text-on-surface tracking-tight leading-tight`
   - `p`: `"You can still create and manage your blocks, but Runway won't be able to send you staged transition reminders (T-15, T-5, T-0) without notification permissions."` — `font-body text-lg text-on-surface-variant leading-relaxed font-light`
3. Instruction: `"To experience the full 3-step runway, please enable notifications in your iPhone Settings."` — `font-body text-sm uppercase tracking-[0.2em] text-on-surface-variant/60 font-medium pt-4`
4. Action area (`flex-col items-center space-y-8 w-full max-w-xs`):
   - Primary button (ghost border): `w-full py-4 px-8 rounded-full border border-outline-variant/15`. Text: `"Go to Settings"` — `text-warm-sand font-bold font-label text-sm uppercase tracking-widest`. On press: calls `Linking.openURL("app-settings:")` from `react-native`.
   - Secondary button: `"Maybe Later"` — `text-on-surface-variant font-body text-sm font-medium tracking-wide`. On press: if `settings.onboardingComplete` is already true, `router.replace("/(tabs)")`, otherwise saves `onboardingComplete: true` and routes to tabs.

Background blobs (absolute, pointer-events none):
- Top-right: `absolute top-[-10%] right-[-5%] w-[60%] h-[60%] bg-primary/5 blur-[120px] rounded-full`
- Bottom-left: `absolute bottom-[-10%] left-[-5%] w-[50%] h-[50%] bg-secondary/5 blur-[120px] rounded-full`

`app/unsupported-device.tsx` — **pixel-perfect from `designs/unsupported_device_header_fixed/code.html`**:

Layout: `flex-1 bg-surface items-center justify-center p-8`.

Fixed header (same pattern as notifications-disabled header):
- Back `arrow_back` in `text-on-surface-variant`.
- Centre: `"Runway"` in `font-headline text-lg text-[#F3F5F7] tracking-tight`.
- Right: `w-6` spacer.

Main content (`w-full max-w-xl flex-col items-center text-center space-y-12 mt-16`):
1. Icon: `error_outline` at `text-[64px] text-warm-sand`. Glow: `absolute inset-0 blur-[80px] bg-warm-sand/5 rounded-full scale-150`.
2. Narrative (`space-y-6 px-4`):
   - `h1`: `"iOS Update Required"` — `font-headline text-4xl text-on-surface tracking-tight leading-[1.1]`
   - `p`: `"To provide the best creative experience, Runway now requires an iPhone running "` + `"iOS 26 or later"` (in `text-on-surface font-medium`) + `"."` — `font-body text-lg text-on-surface-variant max-w-md leading-relaxed`
3. Device details section (`space-y-2`):
   - Label: `"Device Details"` — `font-label text-xs uppercase tracking-[0.2em] text-on-surface-variant/60`
   - Reads current iOS version using `Platform.Version` from `react-native`. Displays: `"iPhone • iOS {Platform.Version}"` — `font-headline text-[#B8C0C8] text-xl`
   - Divider line: `h-px w-12 bg-outline-variant/30 mx-auto mt-4`
4. Footer (`flex-col items-center space-y-10 pt-4`):
   - `"Learn More"` button: `text-warm-sand font-headline text-lg tracking-wide border-b border-warm-sand/20` + `north_east` icon `text-sm`. On press: no-op in V1 (feature left intentionally disabled; no URL to open yet).
   - Support note: `"Our team is here to support your transition. If you have questions, please reach out."` — `font-body text-sm max-w-xs italic text-on-surface-variant/60`

Bottom gradient décor (absolute, pointer-events none): `fixed bottom-0 w-full h-[265px] bg-gradient-to-t from-surface-container-low/40 to-transparent`

`app/(tabs)/_layout.tsx`:
- Expo Router `Tabs` layout.
- Tab bar style: `bg-charcoal/80 backdrop-blur-xl border-t border-outline-variant/10 h-20 px-4`.
- Active tint: `#7FA8FF` (calm-blue). Inactive tint: `#A7ABB3` at 40% opacity.
- Tabs in order, with icons from `@expo/vector-icons` MaterialCommunityIcons or `Ionicons` (whichever provides the closest match); alternatively render as a custom tab bar component wrapping `Tabs.Screen`:
  - `now` — icon `timer` (filled when active), label `"Now"` — `font-label text-[10px] uppercase tracking-[0.2em]`
  - `blocks` — icon `grid_view` (filled when active), label `"Blocks"`
  - `weekly` — icon `calendar_view_week`, label `"Weekly"`
  - `sounds` — icon `audiotrack` (filled when active), label `"Sounds"`
- Bottom padding accounts for safe area using `useSafeAreaInsets().bottom`.

Stub screens (`app/(tabs)/now.tsx`, `blocks.tsx`, `weekly.tsx`, `sounds.tsx`):
- Each renders a `View className="flex-1 bg-surface"` with a centred `Text` placeholder (`"Now"` / `"Blocks"` / `"Weekly"` / `"Sounds"`). These are replaced in Tasks 3–6.

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path and this commit hash.

---

## Task 3: Now tab — active block, countdown, and runway step badges

**Goal:** After this commit, the Now tab shows the current active block title, a circular countdown, the three-step runway badge row, and the next upcoming block pulled from real storage.

**Design file:** `designs/now_view_soft_nocturne_flat/code.html`

**Files:**
- `src/domain/types.ts` — no changes (already created)
- `src/domain/runway.ts` — create
- `src/storage/blocksStorage.ts` — create
- `src/hooks/useTodaySchedule.ts` — create
- `src/components/RunwayStepBadge.tsx` — create
- `app/(tabs)/now.tsx` — replace stub

**What to build:**

`src/domain/runway.ts`:
- `expandRecurrence(block: Block, fromDate: Date, days: number): Date[]` — for each ISO weekday number in `block.recurrence` (1=Mon … 7=Sun), finds the next occurrence within `days` days of `fromDate` (inclusive). Returns sorted ascending array of `Date` objects representing the start of each block occurrence on that day (combining the date from the recurrence expansion with the hour/minute from `block.startTime`, parsed as `"HH:MM"` local time).
- `getRunwayStepTimes(block: Block, occurrenceDate: Date): Record<RunwayStep, Date>` — computes:
  - `T15`: `endTime - 15 minutes`
  - `T5`: `endTime - 5 minutes`
  - `T0`: `endTime`
  where `endTime` is `occurrenceDate` adjusted by `block.endTime`'s hours/minutes.
- `getActiveBlock(blocks: Block[], now: Date): { block: Block; occurrenceDate: Date } | null` — returns the block whose occurrence covers `now` (i.e., `startTime <= now < endTime` for that occurrence within the current day). If multiple, returns the earliest-starting one. Returns `null` if none.
- `getNextBlock(blocks: Block[], now: Date): { block: Block; occurrenceDate: Date; minutesUntil: number } | null` — returns the next block occurrence after `now` within the next 24 hours. Returns `null` if none.
- `buildNotificationRequests(block: Block, occurrenceDate: Date): NotificationRequest[]` — for each of `t15`, `t5`, `t0` in `block.runwayConfig`, if `enabled === true` and the computed step time is in the future relative to `new Date()`, returns a `NotificationRequest`. Title/body copy:
  - T15: title `"Transition in 15 minutes"`, body `"${block.title} — time to start wrapping up."`
  - T5: title `"5 minutes remaining"`, body `"${block.title} — complete your current task."`
  - T0: title `"Time to shift"`, body `"${block.title} — your runway is complete. Move now."`

`src/storage/blocksStorage.ts`:
- `loadBlocks(): Promise<Block[]>` — reads key `"runway:blocks"` from AsyncStorage, parses JSON. Returns `[]` if key absent or parse fails. Throws `StorageReadError` (plain `Error` with `code: "STORAGE_READ"`) if AsyncStorage itself throws.
- `saveBlocks(blocks: Block[]): Promise<void>` — serialises and writes to `"runway:blocks"`. Throws `StorageWriteError` if write fails.
- `loadBlockById(id: string): Promise<Block | null>` — reads `loadBlocks()` then finds by `id`. Returns `null` if not found.

`src/hooks/useTodaySchedule.ts`:
- `useTodaySchedule(): { activeBlock: { block: Block; occurrenceDate: Date } | null; nextBlock: { block: Block; occurrenceDate: Date; minutesUntil: number } | null; loading: boolean; error: Error | null }` — loads blocks from `blocksStorage.loadBlocks()` on mount, computes `getActiveBlock` and `getNextBlock` using `new Date()`. Refreshes every 30 seconds via `setInterval`. On load error, sets `error` and leaves `loading: false`.

`src/components/RunwayStepBadge.tsx`:
- `RunwayStepBadge({ step, status }: { step: RunwayStep; status: "done" | "active" | "pending" })` — renders one step pip.
  - `done`: `w-10 h-10 rounded-full bg-charcoal border border-sage-mint/30` with `check_circle` icon (filled, `text-sage-mint text-sm`)
  - `active`: `w-12 h-12 -mt-1 rounded-full bg-charcoal border-2 border-calm-blue shadow-[0_0_20px_rgba(127,168,255,0.15)]` with `adjust` icon (`text-calm-blue`), plus `absolute inset-0 rounded-full animate-pulse bg-calm-blue/5`
  - `pending`: `w-10 h-10 rounded-full bg-charcoal border border-outline-variant/30` with `radio_button_unchecked` icon (`text-on-surface-variant/30 text-sm`)
  - Below the pip: label text in `font-label text-[10px] uppercase tracking-widest`
    - T15 label: `"T-15 Transition Cue"` — `text-on-surface-variant/40` (pending/done) or `text-calm-blue font-bold` (active)
    - T5 label: `"T-5 Mindful Shift"`
    - T0 label: `"T-0 Flow State"`

`app/(tabs)/now.tsx` — **pixel-perfect from `designs/now_view_soft_nocturne_flat/code.html`**:

Uses `useTodaySchedule()`.

Fixed top bar (`fixed top-0 w-full z-50 bg-charcoal/80 backdrop-blur-xl h-16 px-6 border-b border-outline-variant/10 flex-row items-center justify-between`):
- Left: `menu` icon (`text-on-surface-variant/70 text-2xl`) — no-op press in V1 + `"RUNWAY"` in `font-headline font-bold text-2xl text-on-surface tracking-[-0.02em]`
- Right: `w-8 h-8 rounded-full bg-surface-container border border-outline-variant/30 overflow-hidden` — placeholder initial avatar (no real user in V1; render a grey circle with first letter of a hardcoded placeholder).

Main scroll content (`pt-24 pb-32 px-6 flex-col items-center`):

Section 1 — Active block (`w-full max-w-2xl text-center space-y-12`):
- Label: `"Current Session Flow"` — `font-label text-[11px] uppercase tracking-[0.3em] text-on-surface-variant/60`
- Title: active block's `title` or `"No active block"` — `font-headline font-bold text-5xl text-on-surface tracking-tighter`
- Empty-state copy when no active block: `"Your next block starts soon."` below the title in `font-body text-on-surface-variant text-base italic`.

Section 2 — Circular countdown:
- Outer glow: `absolute w-64 h-64 bg-calm-blue/5 rounded-full blur-[80px]`
- Ring: `w-64 h-64 rounded-full border-[1.5px] border-outline-variant/30 relative flex-col items-center justify-center`
- SVG progress circle drawn with `react-native-svg` (already bundled with Expo): `circle` at 48% radius, stroke `text-calm-blue/40`, `strokeWidth=2`, `strokeDasharray=1000`. `strokeDashoffset` computed from fraction of block elapsed (`elapsed / duration * 1000`, capped 0–1000). Rotated `-90deg`.
- Centre text: remaining minutes and seconds formatted as `"MM:SS"` — `font-headline font-light text-6xl text-warm-sand`. Below: `"Minutes Remaining"` — `font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/80 mt-2`. When no active block, displays `"--:--"`.

Section 3 — Runway badge row (`w-full max-w-lg mx-auto px-4 relative`):
- Connector line: `absolute top-[20px] left-[15%] right-[15%] h-[1px] bg-outline-variant/20 z-0`
- Three-column grid: `RunwayStepBadge` for T15, T5, T0.
- Step status is computed from `getRunwayStepTimes` and current time: if `now >= stepTime`, status is `"done"`; if `now >= stepTime - 1 minute`, status is `"active"` (i.e., the step is the currently firing or about-to-fire one); otherwise `"pending"`. When no active block, all three show `"pending"`.

Section 4 — Next block (`mt-32 w-full max-w-lg border-t border-outline-variant/10 pt-12`):
- Row: left column with label `"Coming Up Next"` (`font-label text-[10px] uppercase tracking-[0.3em] text-on-surface-variant/60`) and `h3` title in `font-headline font-bold text-4xl text-on-surface italic`. Right column: `"Duration"` label + computed duration in minutes as `"Xm"` in `font-headline text-xl text-warm-sand`.
- Body row: a `w-full h-20 bg-surface-container rounded-sm grayscale opacity-40` placeholder rect (no real image) + `p` description showing `block.title` with copy `"Starting at {startTime}"` in `font-body text-sm italic text-on-surface-variant/80 leading-relaxed`.
- When no next block: renders `"Nothing scheduled today."` in `font-body text-on-surface-variant italic text-sm`.

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path and this commit hash.

---

## Task 4: Blocks tab and block editor with notification scheduling

**Goal:** After this commit, the user can view all blocks grouped by category, tap to edit an existing block or tap the FAB to create a new one, save changes, and have notifications scheduled automatically.

**Design files:**
- `designs/blocks_list_final_reference/code.html`
- `designs/blocks_editor_source_of_truth/code.html`

**Files:**
- `src/hooks/useBlocks.ts` — create
- `src/components/BlockCard.tsx` — create
- `src/components/CategoryPill.tsx` — create
- `src/components/RunwayStepRow.tsx` — create
- `src/components/DataLoadError.tsx` — create
- `src/components/SchedulingErrorBanner.tsx` — create
- `src/domain/sounds.ts` — create
- `app/(tabs)/blocks.tsx` — replace stub
- `app/block/[id].tsx` — create

**What to build:**

`src/domain/sounds.ts`:
- `SOUNDS: Sound[]` — static exported array of sound objects matching the names shown in the Sounds design. At minimum include these IDs and names (asset paths are placeholders pointing to non-existent files; they will be wired in Task 6 when real assets are added):
  - `{ id: "gentle-rain", name: "Gentle Rain", group: "NATURE", assetPath: "assets/sounds/gentle-rain.mp3" }`
  - `{ id: "ocean-tide", name: "Ocean Tide", group: "NATURE", assetPath: "assets/sounds/ocean-tide.mp3" }`
  - `{ id: "vibrating-hum", name: "Vibrating Hum", group: "RESONANCE", assetPath: "assets/sounds/vibrating-hum.mp3" }`
  - `{ id: "soft-chime", name: "Soft Chime", group: "RESONANCE", assetPath: "assets/sounds/soft-chime.mp3" }`
  - `{ id: "aeolian-wind", name: "Aeolian Wind", group: "RESONANCE", assetPath: "assets/sounds/aeolian-wind.mp3" }`
  - `{ id: "zen-garden", name: "Zen Garden", group: "FOCUS", assetPath: "assets/sounds/zen-garden.mp3" }`
  - `{ id: "distant-cafe", name: "Distant Café", group: "FOCUS", assetPath: "assets/sounds/distant-cafe.mp3" }`
  - `{ id: "library-dust", name: "Library Dust", group: "FOCUS", assetPath: "assets/sounds/library-dust.mp3" }`
  - `{ id: "pink-noise", name: "Pink Noise", group: "FOCUS", assetPath: "assets/sounds/pink-noise.mp3" }`
- `getSoundById(id: string): Sound | undefined` — finds from `SOUNDS` by `id`.

`src/hooks/useBlocks.ts`:
- `useBlocks(): { blocks: Block[]; loading: boolean; error: Error | null; saveBlock: (block: Block) => Promise<{ schedulingError: boolean }>; deleteBlock: (id: string) => Promise<void> }` — loads blocks from `blocksStorage.loadBlocks()` on mount.
- After `useBlocks()` is wired to `Block` types plus `notificationService.scheduleNotification` and `notificationService.cancelNotifications`, remove the temporary `knip.json` ignore entries for `src/domain/types.ts` and `src/notifications/notificationService.ts`.
- `saveBlock(block: Block): Promise<{ schedulingError: boolean }>`:
  1. Load current blocks from storage.
  2. Cancel any existing `notificationIds` on the block via `notificationService.cancelNotifications`. If cancellation throws, log but continue.
  3. Expand block recurrences for the next 7 days via `expandRecurrence(block, new Date(), 7)`.
  4. For each occurrence, call `buildNotificationRequests(block, occurrenceDate)`.
  5. For each request, call `notificationService.scheduleNotification(req)`. Collect all results.
  6. Collect all successful `notificationId` values and write them to `block.notificationIds`.
  7. Upsert the block into the blocks array (replace by `id` if exists, append if new).
  8. Call `blocksStorage.saveBlocks(updatedBlocks)`.
  9. Update local state.
  10. If any `NotificationResult` had `success: false`, return `{ schedulingError: true }`, else `{ schedulingError: false }`.
- `deleteBlock(id: string): Promise<void>`:
  1. Load current blocks.
  2. Find the block by `id`. Cancel its `notificationIds` via `notificationService.cancelNotifications`. On failure, continue.
  3. Filter the block out of the array.
  4. Call `blocksStorage.saveBlocks(filteredBlocks)`.
  5. Update local state.

`src/components/BlockCard.tsx`:
- `BlockCard({ block, onPress }: { block: Block; onPress: () => void })` — list row for a single block.
- Layout: `group flex-row items-center justify-between py-6 px-4 -mx-4 rounded-xl active:bg-surface-container-low active:scale-[0.98]`.
- Left: category icon (Material Symbol) in category colour + `div` with `h4` title and `p` subtitle.
  - `FOCUS`: icon `psychology`, colour `text-primary` (`#AEC6FF`). Subtitle: `"${block.recurrence.length}d/wk • ${durationMinutes}m"`.
  - `RECOVERY`: icon `waves`, colour `text-secondary` (`#CDBDFF`).
  - `SOCIAL`: icon `sync_alt`, colour `text-[#E3C38A]` (warm-sand).
  - `ANCHOR`: icon `anchor`, colour `text-warm-sand`.
- `h4` title: `font-headline text-xl text-on-surface` (Noto Serif).
- `p` subtitle: `font-body text-sm text-on-surface-variant`.
- Right: `chevron_right` icon in `text-outline-variant opacity-0` (revealed on press state in the active transition).
- Duration calculation: parse `startTime` and `endTime` as `"HH:MM"`, compute difference in minutes.

`src/components/CategoryPill.tsx`:
- `CategoryPill({ category, selected, onPress }: { category: BlockCategory; selected: boolean; onPress: () => void })` — one pill button.
- When selected: `px-6 py-2.5 rounded-full border border-primary text-primary bg-primary/5 font-label text-[11px] uppercase tracking-widest flex-none`.
- When not selected: `px-6 py-2.5 rounded-full border border-outline-variant/30 text-on-surface-variant font-label text-[11px] uppercase tracking-widest flex-none`.
- Hover/hover colour per category when not selected: `FOCUS` → `text-primary border-primary/40`, `RECOVERY` → `text-tertiary border-tertiary/40` (sage-mint), `SOCIAL` → `text-secondary border-secondary/40`, `ANCHOR` → `text-warm-sand border-warm-sand/40`. Apply via the `selected` colour only on the active pill.
- Display label map: `FOCUS` → `"Focus"`, `RECOVERY` → `"Recovery"`, `SOCIAL` → `"Social"`, `ANCHOR` → `"Anchor"`.

`src/components/RunwayStepRow.tsx`:
- `RunwayStepRow({ step, config, sounds, onToggle, onSoundChange }: { step: RunwayStep; config: RunwayStepConfig; sounds: Sound[]; onToggle: (enabled: boolean) => void; onSoundChange: (soundId: string) => void })` — one runway step configuration row.
- Layout: `flex-row items-center justify-between py-6 border-b border-outline-variant/20`.
- Left: step badge circle + label column.
  - Step badge: `w-10 h-10 rounded-full border flex items-center justify-center font-headline text-sm`. Colours by step:
    - T15: `border-secondary/30 text-secondary` (`#B39DFF`)
    - T5: `border-tertiary/30 text-tertiary` (`#7FD1B9`, sage-mint in editor palette)
    - T0: `border-accent-warm/30 text-accent-warm` (`#E3C38A`)
  - Badge label text: `"T-15"` / `"T-5"` / `"T-0"`.
  - Column: primary label + secondary label.
    - T15: primary `"Soft Entry"`, secondary `"Haptic Pulsing"`
    - T5: primary `"Final Wrap"`, secondary `"Visual Fade"`
    - T0: primary `"The Shift"`, secondary `"Audio Transition"`
  - Primary label: `font-semibold text-on-surface`.
  - Secondary label: `font-label text-[10px] text-on-surface-variant/60 uppercase tracking-[0.15em]`.
- Right: sound picker + toggle.
  - Sound picker: a `Picker` (from `@react-native-picker/picker` — check if available, otherwise use a `TouchableOpacity` that opens a modal/action sheet) showing sound names from `sounds`. Currently selected sound shown. Styled: `bg-transparent border border-outline-variant/30 rounded-full px-4 py-1.5 font-label text-[10px] uppercase tracking-widest text-on-surface-variant/80`. On change: calls `onSoundChange(soundId)`.
  - Toggle button: `w-10 h-5 rounded-full relative`. When `enabled`: background in step colour (`secondary` / `tertiary` / `accent-warm`), thumb `absolute right-0.5 top-0.5 w-4 h-4 bg-background rounded-full`. When disabled: `border border-outline-variant/50 bg-transparent`, thumb `absolute left-0.5 top-0.5 w-4 h-4 bg-outline-variant/50 rounded-full`. On press: calls `onToggle(!enabled)`.

  Note: `@react-native-picker/picker` is not listed in dependencies. Use a `TouchableOpacity` that renders the selected sound name and opens an `ActionSheetIOS` on iOS (import from `react-native`), falling back to an in-app modal for web/tests.

`app/(tabs)/blocks.tsx` — **pixel-perfect from `designs/blocks_list_final_reference/code.html`**:

Uses `useBlocks()`.

Fixed top bar (`fixed top-0 w-full z-50 bg-[#0C0E11]/60 backdrop-blur-xl px-10 py-6 flex-row items-center justify-between`):
- Left: `w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant/20 overflow-hidden` (avatar placeholder) + `"Runway"` in `font-headline text-2xl text-[#F3F5F7] tracking-tight`.
- Right: `settings` icon in `text-primary`.

Main content (`pt-32 pb-32 px-10 max-w-4xl mx-auto`):
- Page header (`mb-16`):
  - `h2`: `"Blocks"` — `font-headline text-5xl text-on-surface leading-tight` (Noto Serif regular weight, not bold).
  - `p`: `"Your curated mental environments for focused creation and gentle restoration."` — `font-body text-on-surface-variant text-lg max-w-md`.
- Grouped sections (`space-y-16`). Groups in display order: `FOCUS`, `RECOVERY`, `SOCIAL`, `ANCHOR`. Only render a group if there is at least one block in that category.
  - Section header: `"Focus"` / `"Recovery"` / `"Social"` / `"Anchor"` — `font-label text-[11px] uppercase tracking-[0.2em] text-on-surface-variant/60 mb-8 ml-1`.
  - Items: `space-y-4`, one `BlockCard` per block, `onPress` navigates to `/block/${block.id}`.
- Empty state when `blocks.length === 0`: centred text `"No blocks yet. Tap + to create your first block."` in `font-body text-on-surface-variant italic text-base`.
- Error state when `error !== null`: renders `<DataLoadError onRetry={reload} />`.

FAB (floating action button, `fixed bottom-24 right-10`):
- `w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary items-center justify-center`. Use `expo-linear-gradient` `LinearGradient` for the gradient background.
- `add` icon `text-3xl font-light`.
- On press: `router.push("/block/new")`.

`src/components/DataLoadError.tsx` — **inferred, follows DESIGN.md Soft Nocturne system**:
- `DataLoadError({ onRetry }: { onRetry: () => void })` — full-screen centred error state.
- Background: `bg-surface` — same base canvas as all screens.
- Icon: `cloud_off` Material Symbol at `text-6xl text-error-dim` (no bright red — use `error-dim: #C54D4A`). Ambient glow: `absolute inset-0 bg-error-dim/5 blur-[80px] rounded-full scale-150`.
- Headline: `"Something went quiet"` — `font-headline text-3xl text-on-surface tracking-tight` (Noto Serif). Calm, non-punitive.
- Body: `"We couldn't load your blocks. Your data is safe — tap to try again."` — `font-body text-on-surface-variant text-base leading-relaxed max-w-xs text-center`.
- Retry button: `rounded-full border border-outline-variant/15 px-8 py-4 mt-8`. Text: `"Try Again"` — `text-primary font-label text-sm font-semibold tracking-widest uppercase`. On press: calls `onRetry()`.
- No bright colours, no destructive language.

`src/components/SchedulingErrorBanner.tsx` — **inferred, follows DESIGN.md Soft Nocturne system**:
- `SchedulingErrorBanner({ visible: boolean; onDismiss: () => void })` — a non-blocking banner rendered absolute-positioned at the top of the screen when `visible`.
- Background: `bg-surface-container-high` with `border border-outline-variant/15` ghost border.
- Icon: `notifications_paused` Material Symbol in `text-error-dim text-lg`.
- Text: `"Block saved. Reminder scheduling didn't complete — we'll retry next time the app opens."` — `font-body text-on-surface-variant text-xs leading-relaxed`.
- Dismiss button: `close` icon in `text-on-surface-variant`. On press: `onDismiss()`.
- Auto-dismisses after 4 seconds via `setTimeout` in a `useEffect` that cleans up on unmount.

`app/block/[id].tsx` — **pixel-perfect from `designs/blocks_editor_source_of_truth/code.html`** (with Anchor pill added):

Uses `useBlocks()`. Reads `id` from `useLocalSearchParams()`. When `id === "new"`, initialises an empty block draft. Otherwise loads block by id via `useBlocks().blocks.find(...)`.

On save calls `useBlocks().saveBlock(draft)`. If `{ schedulingError: true }` is returned, shows `<SchedulingErrorBanner />` — non-blocking, dismissible.

Fixed top bar (`fixed top-0 w-full z-50 bg-[#0B0D10]/80 backdrop-blur-xl px-6 h-16 border-b border-outline-variant/20 flex-row items-center justify-between`):
- Left: `menu` icon in `text-primary` (no-op), + `"RUNWAY"` in `font-headline text-xl font-bold tracking-[0.1em] text-on-surface ml-4`.
- Right: `w-8 h-8 rounded-full overflow-hidden bg-surface-container-high ring-1 ring-outline-variant/30` avatar placeholder.

Main content (`max-w-2xl mx-auto pt-24 px-6 pb-12`):

Header section (`mb-12`):
- Sup label: `"New Sequence"` (for new) or `"Edit Sequence"` (for edit) — `font-label text-[11px] uppercase tracking-[0.2em] text-primary mb-3`.
- `h2`: `"Create Block"` (new) or `"Edit Block"` (edit) — `font-headline text-5xl font-bold tracking-tighter text-on-surface mb-6`.
- `p`: `"Define your intentional window of focus. Set the duration and your sensory cues for a smooth transition."` — `font-body text-on-surface-variant/80 leading-relaxed max-w-md`.

Form fields (`space-y-12`):

1. Title field (`border-b border-outline-variant/30 pb-4`):
   - Label: `"Title"` — `font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/50 ml-1`.
   - `TextInput`: `w-full bg-transparent text-3xl font-headline text-on-surface placeholder:text-on-surface-variant/10`. Placeholder: `"Focus: Editorial Research"`. Value: `draft.title`, `onChangeText` updates draft.

2. Category selection (`space-y-4`):
   - Label: `"Category"` — same style as above.
   - Horizontal scrollable row of four `CategoryPill` components: `FOCUS`, `RECOVERY`, `SOCIAL`, `ANCHOR`. Selected = `draft.category`. On press: updates `draft.category`.

3. Time inputs (`grid grid-cols-2 gap-8 py-2` — in RN: two-column `flex-row gap-8`):
   - Start Time and End Time columns. Each: label in same style, `TextInput` with value `draft.startTime`/`draft.endTime`, `text-4xl font-headline text-primary`, `border-b border-outline-variant/30 pb-4`. Value format: `"HH:MM"` (24-hour, two-digit).
   - On press: opens a time picker. Use `DateTimePicker` from `@react-native-community/datetimepicker` (not in dependencies — note in task: add `@react-native-community/datetimepicker` to package.json as well). Opens in `time` mode. On change: formats as `"HH:MM"` and updates draft.

   Note: `@react-native-community/datetimepicker` must be added to `package.json` (check Expo SDK 54.0.2 compatible version `~8.x`). Add it alongside the expo-notifications in this task's install step.

4. Recurrence row (`space-y-4`):
   - Label: `"Recurrence"` — same style.
   - Seven day buttons in a `flex-row justify-between max-w-sm`: `["S","M","T","W","T","F","S"]` mapping to ISO weekdays `[7,1,2,3,4,5,6]`. Each button: `w-9 h-9 rounded-full border flex items-center justify-center font-label text-[11px]`. Selected: `border-primary bg-primary/10 text-primary font-bold`. Unselected: `border-outline-variant/30 text-on-surface-variant/60`. On press: toggle weekday in/out of `draft.recurrence`.

5. Runway Cues section (`space-y-8 pt-4`):
   - Section header row: `h3` `"Runway Cues"` (`font-headline text-2xl`) + right label `"Sensory Triggers"` (`font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/40`). Separated by `border-b border-outline-variant/30 pb-4 mb-2`.
   - Three `RunwayStepRow` components for T15, T5, T0. Sound list passed: `SOUNDS` from `src/domain/sounds.ts`. `config` from `draft.runwayConfig.t15/t5/t0`. `onToggle` and `onSoundChange` update the corresponding draft config key.

Action area (`pt-12 flex-col gap-6`):
- Save button: `w-full h-16 bg-primary rounded-full text-background font-bold text-lg tracking-tight active:scale-[0.98]`. Label: `"Initialize Block"` (new) or `"Save Changes"` (edit). On press: generates a `uuid` for new blocks (use `crypto.randomUUID()` or a simple `Date.now().toString(36)` if `crypto` is unavailable), calls `saveBlock(draft)`, on success navigates back with `router.back()`.
- Discard button: `w-full h-8 text-on-surface-variant/40 font-label text-[10px] uppercase tracking-[0.3em] text-center`. Label: `"Discard Draft"`. On press: `router.back()` without saving.
- Delete button (only rendered when editing an existing block): `text-error-dim font-label text-[10px] uppercase tracking-widest text-center mt-4`. Label: `"Delete Block"`. On press: calls `deleteBlock(block.id)`, then `router.back()`.

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path and this commit hash.

---

## Task 5: Weekly tab — day selector and vertical timeline

**Goal:** After this commit, the Weekly tab shows a selected day's blocks on a vertical timeline with category badges and the Soft Nocturne editorial header.

**Design file:** `designs/weekly_setup_final_reference/code.html`

**Files:**
- `app/(tabs)/weekly.tsx` — replace stub

**What to build:**

`app/(tabs)/weekly.tsx` — **pixel-perfect from `designs/weekly_setup_final_reference/code.html`**:

Uses `useBlocks()` from `src/hooks/useBlocks.ts` (already created).

State: `selectedDayIndex: number` — index into the current week (0=Mon … 6=Sun). Defaults to today's weekday index.

Fixed top bar (`fixed top-0 w-full z-50 bg-[#0C0E11]/60 backdrop-blur-xl px-6 h-16 flex-row items-center justify-between`):
- Left: `menu` icon in `text-primary` + `"Weekly Setup"` in `font-headline font-bold text-xl text-on-surface tracking-tight`.
- Right: `w-8 h-8 rounded-full overflow-hidden` avatar placeholder.

Main content (`pt-24 pb-32 px-6 max-w-screen-md mx-auto`):

**Header section (`mb-10`):**
- Left column: Month name label (`font-body text-[10px] tracking-widest uppercase text-on-surface-variant font-medium mb-1`) and `"Week {weekNumber}"` in `font-headline text-4xl font-bold text-on-surface`. Week number computed from the current date (ISO week number).
- Right: Italic secondary label `"Quiet Intent"` (static) — `text-secondary/70 font-headline italic text-lg pt-6`.

**Day selector (`mb-12`):**
- `flex-row justify-between`. Seven columns, one per day of the current week.
- Day column layout: `flex-col items-center`. Day abbreviation (`"MON"`, `"TUE"`, `"WED"`, `"THU"`, `"FRI"`, `"SAT"`, `"SUN"`) in `font-label text-[10px] font-bold tracking-tighter mb-2`. Day number in `font-headline text-xl`.
- Selected day: day abbr and number in `text-primary`. Includes a `w-1 h-1 rounded-full bg-primary absolute -bottom-2` dot indicator.
- Saturday and Sunday: `opacity-30` (dimmed weekends as per design).
- Non-selected weekdays: `text-on-surface-variant`.
- On press: `setSelectedDayIndex(i)`.

**Vertical timeline section (`space-y-10 relative`):**
- Vertical guide line: `absolute left-[7px] top-2 bottom-0 w-[1px] bg-outline-variant/30`.
- Filter `blocks` from `useBlocks()` to those whose `recurrence` includes the ISO weekday number for the selected day. Sort by `startTime`.
- For each block, render a timeline row:
  - Outer: `relative pl-10`.
  - Dot: `absolute left-0 top-2 w-4 h-4 items-center justify-center`. Inner dot: `w-2 h-2 rounded-full ring-4`. Colour by category:
    - `FOCUS`: `bg-primary ring-primary/10`
    - `RECOVERY`: `bg-secondary ring-secondary/10`
    - `SOCIAL`: `bg-tertiary ring-tertiary/10`
    - `ANCHOR`: `bg-[#E3C38A] ring-[#E3C38A]/10`
  - Content column:
    - Header row: time range (`"${block.startTime} — ${block.endTime}"`) in `font-label text-xs font-bold tracking-wider text-on-surface-variant` + category badge pill.
    - Category badge pill: `font-label text-[9px] font-bold px-2 py-0.5 rounded-full border tracking-widest uppercase`. Colours:
      - `FOCUS`: `border-primary/20 text-primary` — label `"DEEP WORK"` (as shown in design for Focus category items)
      - `RECOVERY`: `border-secondary/20 text-secondary` — label `"RECOVERY"`
      - `SOCIAL`: `border-tertiary/20 text-tertiary` — label `"SOCIAL"`
      - `ANCHOR`: `border-[#E3C38A]/20 text-[#E3C38A]` — label `"ANCHOR"`
    - Block title: `font-headline text-2xl text-on-surface`.
    - Meta row (`mt-3 flex-row gap-4`): duration icon + value. Icon `schedule` in `text-secondary/60 text-sm`. Duration value: `"{hours}H"` or `"{minutes}m"` in `font-label text-[10px] text-on-surface-variant font-bold tracking-wide`.

- Empty day state: centred text `"No blocks scheduled for this day. Tap + in Blocks to add one."` in `font-body text-on-surface-variant italic text-sm`.

FAB (`fixed bottom-24 right-6 w-14 h-14 bg-calm-blue text-charcoal rounded-full items-center justify-center`):
- `add` icon `text-3xl font-light`. On press: `router.push("/block/new")`.

Bottom nav: handled by Expo Router tabs layout (no custom nav needed here).

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path and this commit hash.

---

## Task 6: Sounds tab — preview, default selection, and sensory settings

**Goal:** After this commit, the Sounds tab shows the full sound archive in three groups (Nature Elements, Resonance, Subliminal Focus), allows sound preview via expo-av, sets the default sound profile, and persists haptics and fade-in toggles.

**Design file:** `designs/sounds_archive_refined/code.html`

**Files:**
- `src/hooks/useSoundPreview.ts` — create
- `app/(tabs)/sounds.tsx` — replace stub

**What to build:**

`src/hooks/useSoundPreview.ts`:
- `useSoundPreview(): { playingId: string | null; play: (sound: Sound) => Promise<void>; stop: () => Promise<void> }` — manages one `Audio.Sound` instance at a time via `expo-av`.
- `play(sound: Sound)`: if a sound is currently playing, call `stop()` first. Load `sound.assetPath` via `Audio.Sound.createAsync(sound.assetPath)`. When the file does not exist (asset not yet present), `createAsync` will throw — catch and set `playingId: null` silently. On success, call `.playAsync()` and set `playingId = sound.id`.
- `stop()`: if `playingId !== null`, call `.stopAsync()` and `.unloadAsync()`, set `playingId = null`.
- On component unmount (`useEffect` cleanup), call `stop()`.

`app/(tabs)/sounds.tsx` — **pixel-perfect from `designs/sounds_archive_refined/code.html`**:

Uses `useSettings()` (from Task 2), `useSoundPreview()`, `SOUNDS` from `src/domain/sounds.ts`.

State: `localVolume: number` initialised from `settings.volume`, `localHaptics: boolean` from `settings.hapticsEnabled`, `localFadeIn: boolean` from `settings.fadeInEnabled`. On any change: calls `saveSettings({ ...settings, volume: localVolume, hapticsEnabled: localHaptics, fadeInEnabled: localFadeIn })`.

Fixed top bar (`fixed top-0 w-full z-50 bg-background/70 backdrop-blur-xl px-6 h-16 border-b border-divider/10 flex-row items-center justify-between`):
- Left: `menu` icon in `text-warm-sand` + `"RUNWAY"` in `font-headline text-2xl font-bold tracking-[-0.02em] text-warm-sand`.
- Right: `w-8 h-8 rounded-full bg-surface-raised border border-divider/20 overflow-hidden` avatar.

Scroll content (`pt-24 pb-32 px-6 max-w-6xl mx-auto`):

**Hero section (`mb-16`):**
- Sup label: `"Sensory Landscapes"` — `font-label text-[0.6875rem] uppercase tracking-[0.1em] text-calm-blue mb-4`.
- `h2`: `"The Auditory Archive: Preview and select your default transition cues."` — `font-headline text-5xl font-bold tracking-tighter text-primary-text leading-tight`.
- Body text: `"Select a grounding frequency to anchor your transition. These cues are designed to fade into the background of your consciousness."` — `font-body text-secondary-text text-sm italic leading-relaxed opacity-80 max-w-xs`.
- Disclaimer note: `"Note: These sounds are part of your notification reminders. Audibility depends on your device settings (e.g., Silent Mode or Focus)."` — `font-label text-[10px] uppercase tracking-wider not-italic opacity-60 text-secondary-text mt-2`.

**Quick settings bar (border-y border-divider/10 py-6 mb-20):**

Left column — volume slider:
- Label row: `"Global Volume"` (`font-label text-[11px] uppercase tracking-[0.1em] text-muted-text`) + current percentage (`text-warm-sand font-mono text-xs font-bold`).
- Slider: a `View` with `h-px w-full bg-divider/30 rounded-full relative`. Filled portion: `absolute top-0 left-0 h-full bg-gradient-to-r from-warm-sand to-calm-blue` width = `${localVolume * 100}%`. Thumb: `absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-primary-text rounded-full border-2 border-background`. Implement as a React Native `Slider` component (`@react-native-community/slider` — check availability; if not present, use a `PanResponder`-based drag to update `localVolume` between 0 and 1).

Right column — toggles:
- Haptics toggle: label `"Haptics"` + toggle button. Toggle: `w-12 h-6 rounded-full relative`. When on: `bg-divider/20` background, thumb `absolute right-1 top-1 w-4 h-4 bg-warm-sand rounded-full`. When off: thumb `absolute left-1 top-1 w-4 h-4 bg-muted-text rounded-full`.
- Fade-in toggle: label `"Fade-in"` + same toggle style. When off: thumb is `bg-muted-text`.

**Sound catalogue:**

*Group 1 — Nature Elements (`md:col-span-8 space-y-10`):*
- Section header: `h3` `"Nature Elements"` (`font-headline text-2xl font-bold tracking-tight`) + `flex-grow h-px bg-divider/10` rule.
- Two-column image card grid (`grid grid-cols-2 gap-10`). In React Native: two-column `FlatList` or two-column row `flex-row gap-10 flex-wrap`.
- Each card: `aspect-[4/3] overflow-hidden rounded-xl relative`. Background: a dark rectangle `bg-surface-card` (no real image in V1 — asset not loaded). Gradient overlay: `absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent`.
- Bottom content (`absolute bottom-0 left-0 p-8 w-full flex-row justify-between items-end`):
  - Left: group label (`"Atmospheric"` or `"Organic"` in `font-label text-[10px] uppercase tracking-[0.2em] text-calm-blue mb-2`) + sound name (`font-headline text-2xl font-bold text-primary-text`).
  - Right: play/pause button `w-14 h-14 rounded-full`. When this sound is playing: `bg-warm-sand` with `pause` icon. When not: for the first card `bg-calm-blue` with `play_arrow` filled; for others `bg-background/20 backdrop-blur border border-sage-mint/30 text-sage-mint`.
  - On press play: calls `useSoundPreview().play(sound)`. On press pause: calls `stop()`.
- Sounds shown: `gentle-rain` and `ocean-tide` from `SOUNDS`.
- Tapping the card (not the play button) sets it as the default sound: calls `saveSettings({ ...settings, defaultSoundProfileId: sound.id })`.

*Group 2 — Resonance (`md:col-span-4 space-y-10`):*
- Section header: `h3` `"Resonance"` in same style.
- List of three rows (`flex-col gap-8`):
  - Each row: `flex-row items-center gap-6`.
  - Icon circle: `w-14 h-14 rounded-full border border-divider/20 items-center justify-center`. When this is the default sound: `bg-warm-sand text-background` (filled state). When active default: show animated waveform bars instead of a play button.
  - Details: sound name in `font-bold text-primary-text text-lg` + metadata in `font-label text-[10px] text-muted-text uppercase tracking-widest mt-1`.
  - Right: play icon button `text-muted-text` → `text-soft-lavender`. When playing: animated waveform bars (`w-1 h-3/h-5/h-2 bg-warm-sand rounded-full`).
  - Sounds: `vibrating-hum`, `soft-chime` (shown as active default if `defaultSoundProfileId === "soft-chime"`), `aeolian-wind`.
  - On press row: sets as default sound.

*Group 3 — Subliminal Focus (`md:col-span-12 mt-12`):*
- Section header: `h3` `"Subliminal Focus"` in same style.
- Four-column grid. In React Native: `flex-row flex-wrap gap-12` or a `FlatList numColumns={4}`.
- Each item: `flex-col items-center text-center`. Circle: `w-24 h-24 rounded-full border border-divider/20 items-center justify-center mb-6`. On hover/press: border and icon shift to item accent colour. Icon inside circle (Material Symbol, `text-4xl text-muted-text`). Sound name in `font-bold text-primary-text`. Subtype label below in `font-label text-[10px] text-muted-text uppercase tracking-[0.2em] mt-2 opacity-60`.
  - `zen-garden`: icon `temple_buddhist`, accent `text-soft-lavender border-soft-lavender/40 bg-soft-lavender/5`, subtype `"Minimalist"`.
  - `distant-cafe`: icon `coffee`, accent `text-warm-sand border-warm-sand/40 bg-warm-sand/5`, subtype `"Ambience"`.
  - `library-dust`: icon `library_books`, accent `text-sage-mint border-sage-mint/40 bg-sage-mint/5`, subtype `"Tactile"`.
  - `pink-noise`: icon `waves`, accent `text-calm-blue border-calm-blue/40 bg-calm-blue/5`, subtype `"Engine"`.
  - On press: sets as default sound and calls `play(sound)`.

**Floating mini-player** (`fixed bottom-24 left-1/2 w-[90%] max-w-sm bg-surface-raised/40 backdrop-blur-[40px] p-4 rounded-full border border-divider/20 flex-row items-center gap-4 z-40`):
- Shown only when `playingId !== null`.
- Left: `w-10 h-10 rounded-full bg-warm-sand items-center justify-center text-background` with `graphic_eq` icon (filled).
- Centre: sound name (`text-xs font-bold text-primary-text mb-1`) + `"Active Frequency"` label (`font-label text-[9px] text-muted-text uppercase tracking-[0.2em]`).
- Right: `stop` button → calls `stop()`.

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path and this commit hash.

---

## Task 7: Foreground refresh, inferred error states, and rolling 7-day window re-validation

**Goal:** After this commit, the app re-checks permission and re-validates the rolling 7-day notification window when it returns to the foreground.

**Files:**
- `src/hooks/useForegroundRefresh.ts` — create
- `app/index.tsx` — modify to add foreground refresh with permission re-check and 7-day window re-validation

**What to build:**

`src/hooks/useForegroundRefresh.ts`:
- `useForegroundRefresh(onForeground: () => void): void` — subscribes to `AppState.addEventListener("change", handler)` from `react-native`. When `nextAppState === "active"`, calls `onForeground()`. Cleans up the subscription on unmount.

`app/index.tsx` — modify:
- After initial routing is complete, call `useForegroundRefresh` with a callback that:
  1. Calls `checkPermission()`. If permission changed from `"granted"` to `"denied"`, routes to `/notifications-disabled`.
  2. Re-runs the 7-day notification window validation:
     - Loads current blocks from `blocksStorage.loadBlocks()`.
     - For each block, calls `expandRecurrence(block, new Date(), 7)` to find occurrences in the next 7 days.
     - Calls `buildNotificationRequests(block, occurrenceDate)` for each occurrence.
     - Calls `scheduleNotification` for any request whose `scheduledAt` is in the future and whose notification ID is not already in `block.notificationIds` (determined by checking `Notifications.getAllScheduledNotificationsAsync()` for the expected identifier pattern `"${block.id}-${step}"`).
     - Persists updated `notificationIds` back via `blocksStorage.saveBlocks`.
     - Non-blocking: if any step fails, logs and continues.

- [ ] **Verify:** `make check` — all checks must pass before committing

- [ ] **Commit:** Invoke the atomic-committer agent — it will inspect staged changes, propose a commit message, and execute the commit with your approval.

- [ ] **Trigger test-writer:** Start a fresh session, invoke test-writer with the spec path and this commit hash.

---

## Spec coverage checklist

| Requirement | Covered in |
|---|---|
| All canonical `BlockCategory` values (FOCUS, RECOVERY, SOCIAL, ANCHOR) | Task 2 (types), Task 4 (CategoryPill + BlockCard), Task 5 (Weekly) |
| RunwayStep T15/T5/T0 types and config | Task 2 (types), Task 4 (RunwayStepRow) |
| Runway step timing calculation | Task 3 (runway.ts getRunwayStepTimes) |
| Recurrence expansion | Task 3 (runway.ts expandRecurrence) |
| Active/next block derivation | Task 3 (runway.ts getActiveBlock/getNextBlock + useTodaySchedule) |
| Notification request generation | Task 3 (runway.ts buildNotificationRequests) |
| Permission check and request | Task 2 (notificationService + useNotificationPermission) |
| Schedule local notifications | Task 4 (useBlocks.saveBlock) |
| Cancel notifications by ID | Task 4 (useBlocks.saveBlock + deleteBlock) |
| Normalize scheduling failures | Task 2 (notificationService.scheduleNotification returns NotificationResult) |
| AsyncStorage read/write blocks | Task 3 (blocksStorage) |
| AsyncStorage read/write settings | Task 2 (settingsStorage) |
| Cancel stale IDs before rescheduling | Task 4 (useBlocks.saveBlock step 2) |
| Rolling 7-day window | Task 4 (useBlocks.saveBlock) + Task 7 (foreground refresh) |
| Onboarding screen (pixel-perfect) | Task 2 |
| Notifications-disabled screen (pixel-perfect) | Task 2 |
| Unsupported device screen (pixel-perfect) | Task 2 |
| Now tab (pixel-perfect) | Task 3 |
| Blocks tab (pixel-perfect) | Task 4 |
| Block editor (pixel-perfect + Anchor pill) | Task 4 |
| Weekly tab (pixel-perfect) | Task 5 |
| Sounds tab (pixel-perfect) | Task 6 |
| Sound preview (expo-av) | Task 6 |
| Default sound selection | Task 6 |
| Haptics and fade-in settings | Task 6 |
| Startup routing (version check → onboarding → permission → tabs) | Task 2 |
| Foreground refresh | Task 7 |
| Retryable data-load error state | Task 4 (DataLoadError component) |
| Non-blocking scheduling error state | Task 4 (SchedulingErrorBanner component) |
| App never claims alarm-grade delivery | Task 2 (onboarding copy), Task 6 (sounds disclaimer) |
| Notification cancellation failure is non-blocking | Task 4 (useBlocks.deleteBlock) |
| Storage failure surfaces without silent data loss | Task 2/3 (loadSettings/loadBlocks error propagation) |
