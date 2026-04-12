# Test Plan: Task 2 Onboarding, Permission Gate, and Startup Routing

**Spec:** [thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md](/home/mileto/dev/runway/thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md)
**Plan Task:** [thoughts/shared/plans/2026-04-05-runway-expo-notifications-plan.md](/home/mileto/dev/runway/thoughts/shared/plans/2026-04-05-runway-expo-notifications-plan.md)
**Date:** 2026-04-11

---

## Surface under test

- `src/domain/types.ts`
  - `BlockCategory`
  - `RunwayStep`
  - `RunwayStepConfig`
  - `RunwayConfig`
  - `Block`
  - `SoundGroup`
  - `Sound`
  - `AppSettings`
  - `NotificationRequest`
  - `NotificationResult`
- `src/storage/settingsStorage.ts`
  - `loadSettings(): Promise<AppSettings>`
  - `saveSettings(settings: AppSettings): Promise<void>`
- `src/notifications/notificationService.ts`
  - `checkPermission(): Promise<"granted" | "denied" | "undetermined">`
  - `requestPermission(): Promise<"granted" | "denied">`
  - `scheduleNotification(request: NotificationRequest): Promise<NotificationResult>`
  - `cancelNotifications(ids: string[]): Promise<void>`
- `src/hooks/useNotificationPermission.ts`
  - `useNotificationPermission(): { status: "granted" | "denied" | "undetermined" | "loading"; requestPermission: () => Promise<"granted" | "denied"> }`
- `src/hooks/useSettings.ts`
  - `useSettings(): { settings: AppSettings | null; loading: boolean; error: Error | null; saveSettings: (settings: AppSettings) => Promise<void> }`
- `app/_layout.tsx`
  - Root stack registration for `index`, `onboarding`, `notifications-disabled`, `unsupported-device`, `(tabs)`, `block/[id]`
- `app/index.tsx`
  - Startup routing gate
- `app/onboarding.tsx`
  - Onboarding permission-request flow
- `app/notifications-disabled.tsx`
  - Degraded-mode screen and actions
- `app/unsupported-device.tsx`
  - Unsupported iOS version screen
- `app/(tabs)/_layout.tsx`
  - Tab shell configuration
- `app/(tabs)/now.tsx`
  - Stub placeholder
- `app/(tabs)/blocks.tsx`
  - Stub placeholder
- `app/(tabs)/weekly.tsx`
  - Stub placeholder
- `app/(tabs)/sounds.tsx`
  - Stub placeholder

---

## Test cases

### Happy path

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Canonical domain types are exported for task 2 consumers | Import all task-2 domain types from `src/domain/types.ts` | Module exports the exact canonical shapes needed by storage, notification, hook, and UI layers with no framework dependencies required by callers | Data Model; Architecture: Domain Layer; Task 2 `src/domain/types.ts` |
| 2 | `loadSettings` returns default settings when nothing is stored | AsyncStorage key `runway:settings` missing | Returned settings equal `{ onboardingComplete: false, defaultSoundProfileId: null, volume: 0.64, hapticsEnabled: true, fadeInEnabled: false }` | Data Model `AppSettings`; Error Handling; Task 2 `loadSettings` |
| 3 | `loadSettings` returns persisted settings when valid JSON exists | AsyncStorage returns valid serialized `AppSettings` | Parsed settings are returned unchanged | Data Model `AppSettings`; Task 2 `loadSettings` |
| 4 | `saveSettings` persists a complete settings object | Call `saveSettings()` with a valid `AppSettings` object | Storage writes serialized settings under `runway:settings` and resolves | Storage and Orchestration Layer; Task 2 `saveSettings` |
| 5 | Permission check maps Expo granted status correctly | Mock `Notifications.getPermissionsAsync()` to return granted | `checkPermission()` resolves `"granted"` | Notification Delivery Layer; Task 2 `checkPermission` |
| 6 | Permission request maps Expo granted status correctly | Mock `Notifications.requestPermissionsAsync()` to return granted | `requestPermission()` resolves `"granted"` | Notification Delivery Layer; Task 2 `requestPermission` |
| 7 | Notification scheduling builds the expected Expo payload | Pass a `NotificationRequest` with block id, step, scheduled time, title, and body | `scheduleNotification()` calls Expo with a date trigger using `new Date(req.scheduledAt)`, content title/body, `sound: true`, and identifier `${blockId}-${step}`; returns success result with Expo notification id | Notification Delivery Layer; Product Behavior runway cues; Task 2 `scheduleNotification` |
| 8 | Notification cancellation cancels each provided id | Provide multiple notification ids; at least one Expo cancellation succeeds | `cancelNotifications()` calls cancellation sequentially for each id and resolves | Notification Delivery Layer; Task 2 `cancelNotifications` |
| 9 | Permission hook loads current permission on mount | Mock `checkPermission()` to resolve `"undetermined"` or `"granted"` | Hook starts in `"loading"` then transitions to the resolved permission state | Hooks and Services; Task 2 `useNotificationPermission` |
| 10 | Permission hook request action refreshes status after requesting | Mock request result and follow-up permission check | Hook `requestPermission()` resolves the request result and updates exposed `status` from a re-check | Hooks and Services; Task 2 `useNotificationPermission` |
| 11 | Settings hook loads settings on mount | Mock `loadSettings()` to resolve defaults or saved settings | Hook exposes `loading: false`, `error: null`, and the loaded settings | Hooks and Services; Task 2 `useSettings` |
| 12 | Settings hook saves and updates local state | Mock initial load success and `saveSettings()` success | Calling hook `saveSettings()` persists and updates exposed `settings` immediately | Hooks and Services; Task 2 `useSettings` |
| 13 | Root layout blocks rendering until fonts load, then registers required routes | Mock `useFonts()` first false then true | Layout returns `null` while loading, then renders stack inside `SafeAreaProvider` with all required task-2 screens registered and header hidden | Screen Contracts; Task 2 `app/_layout.tsx` |
| 14 | Startup gate sends first-time user to onboarding | Mock iOS version `26+`, `loadSettings()` returns `onboardingComplete: false` | Index route replaces to `/onboarding` and renders only the blank surface while work is in flight | App Startup flow; Onboarding; Task 2 `app/index.tsx` |
| 15 | Startup gate sends onboarded user with denied permission to degraded mode | Mock iOS version `26+`, loaded settings with `onboardingComplete: true`, permission `"denied"` | Index route replaces to notifications-disabled state | App Startup flow; Notifications Disabled; Error Handling permission denied; Task 2 `app/index.tsx` |
| 16 | Startup gate sends onboarded user with non-denied permission into the main app shell | Mock iOS version `26+`, loaded settings with `onboardingComplete: true`, permission `"granted"` or `"undetermined"` | Startup routing lands the user in the initial post-onboarding tab shell without a 404 or unsupported-device fallback | App Startup flow; Permission denial is degraded mode not hard gate; Task 2 `app/index.tsx` |
| 17 | Startup gate blocks unsupported iOS versions | Mock `Platform.Version` below 26 | Index route replaces to `/unsupported-device` | Unsupported Device; Task 2 `app/index.tsx` |
| 18 | Onboarding allows begin and persists onboarding completion on granted permission | Mock hook status ready, permission request returns granted, settings save succeeds | Pressing `Allow & Begin` requests permission, saves `onboardingComplete: true`, and lands the user in the initial post-onboarding app shell without a 404 | Onboarding; Product Behavior expectation-setting; Task 2 `app/onboarding.tsx` |
| 19 | Onboarding persists onboarding completion and routes to degraded mode on denied permission | Mock permission request denied, settings save succeeds | Pressing `Allow & Begin` still saves `onboardingComplete: true` and routes to notifications-disabled | Onboarding; Permission denial is degraded mode not hard gate; Task 2 `app/onboarding.tsx` |
| 20 | Notifications-disabled screen opens iPhone settings | Press `Go to Settings` | Calls `Linking.openURL("app-settings:")` | Notifications Disabled; Task 2 `app/notifications-disabled.tsx` |
| 21 | Notifications-disabled Maybe Later respects existing onboarding completion | Mock settings with `onboardingComplete: true` | Pressing `Maybe Later` enters the main app shell without saving defaults again and without a routing error | Notifications Disabled degraded mode; Task 2 `app/notifications-disabled.tsx` |
| 22 | Notifications-disabled Maybe Later completes onboarding when needed | Mock settings with `onboardingComplete: false` or null-y initial completion state after load | Pressing `Maybe Later` saves `onboardingComplete: true` and then enters the main app shell without a routing error | Notifications Disabled degraded mode remains usable; Task 2 `app/notifications-disabled.tsx` |
| 23 | Unsupported-device screen shows current platform version and keeps learn-more inert | Mock `Platform.Version` and press `Learn More` | Screen displays `iPhone • iOS {Platform.Version}` and press performs no navigation or external open in V1 | Unsupported Device; Task 2 `app/unsupported-device.tsx` |
| 24 | Tab shell exposes the four task-2 stub tabs | Render tabs layout | Tabs exist in order `Now`, `Blocks`, `Weekly`, `Sounds` with the configured labels and shell styling hooks | Screen Contracts; Task 2 `app/(tabs)/_layout.tsx` |
| 25 | Stub screens render the expected placeholder labels | Render each stub screen | Each screen shows a centered label matching its tab name on a surface background | Task 2 stub screens |
| 26 | Onboarding and degraded-mode copy preserve product claims | Render onboarding and notifications-disabled screens | Copy describes local notifications and staged cues, and does not claim native-alarm behavior or guaranteed audibility | What Is Being Built and Why; Error Handling messaging constraint; UI and Content Checks |

### Edge cases

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | `loadSettings` tolerates malformed JSON | AsyncStorage returns invalid JSON string | Function returns default settings instead of throwing | Error Handling storage read failure; Task 2 `loadSettings` |
| 2 | `loadSettings` tolerates structurally invalid parsed data | AsyncStorage returns valid JSON that is not a full `AppSettings` object | Function returns default settings | Data Model `AppSettings`; Task 2 `loadSettings` |
| 3 | Permission check maps any non-granted/non-denied Expo status to undetermined | Mock Expo permission status such as undetermined/provisional | `checkPermission()` resolves `"undetermined"` | Notification Delivery Layer normalization; Task 2 `checkPermission` |
| 4 | Notification cancellation with empty ids is a no-op | Call `cancelNotifications([])` | Function resolves without calling Expo cancellation APIs | Task 2 `cancelNotifications` |
| 5 | Startup gate accepts string iOS versions with patch components | Mock `Platform.Version` values like `"26.1.2"` | Version parsing still treats device as supported | Task 2 `app/index.tsx` iOS version parsing |
| 6 | Startup gate rejects unparsable version strings safely | Mock `Platform.Version` value not parseable to a major number | Route falls back to unsupported-device | Task 2 `app/index.tsx` safe fallback behavior |
| 7 | Permission hook updates after request when request result and follow-up check differ | Mock `requestPermission()` returns `"granted"` but subsequent `checkPermission()` reports `"denied"` or vice versa | Exposed `status` reflects the follow-up `checkPermission()` result while the returned promise value reflects the request call result | Task 2 `useNotificationPermission` re-check contract |
| 8 | Notifications-disabled Maybe Later works after settings load completes from defaults | Hook initially loading, then resolves default settings | Action becomes safe once settings are loaded and persists completion if needed | Notifications Disabled; Task 2 `app/notifications-disabled.tsx` |
| 9 | Pixel-perfect screens still include key structural content on small viewports | Render onboarding, notifications-disabled, and unsupported-device screens within a narrow mobile viewport | Primary headline, explanatory copy, and primary actions remain present and accessible without losing required content | Screen Contracts; Pixel-perfect design references |

### Error conditions

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | `saveSettings` surfaces storage write failures with the required code | Mock AsyncStorage write rejection | `saveSettings()` rejects with an `Error` carrying `code: "STORAGE_WRITE"` | Error Handling storage write failure; Task 2 `saveSettings` |
| 2 | Permission request degrades to denied when Expo request throws | Mock `Notifications.requestPermissionsAsync()` to throw | `requestPermission()` resolves `"denied"` | Notification Delivery Layer failure normalization; Task 2 `requestPermission` |
| 3 | Notification scheduling failure returns a normalized failed result | Mock `scheduleNotificationAsync()` to throw | `scheduleNotification()` resolves `{ success: false, errorCode: "SCHEDULE_FAILED" }` instead of throwing | Notification Delivery Layer failure normalization; Error Handling scheduling failure; Task 2 `scheduleNotification` |
| 4 | Notification cancellation rethrows only when every cancellation fails | Provide non-empty ids and mock every cancellation call to throw | `cancelNotifications()` throws an `Error` with `code: "CANCEL_ALL_FAILED"` | Notification Delivery Layer failure normalization; Error Handling cancellation failure; Task 2 `cancelNotifications` |
| 5 | Settings hook exposes load error | Mock `loadSettings()` rejection | Hook sets `error` to the caught error and `loading` to false | Task 2 `useSettings` |
| 6 | Startup gate routes to unsupported-device on settings load failure | Mock supported iOS version and `loadSettings()` rejection | Index route replaces to `/unsupported-device` safe fallback | App Startup flow; Task 2 `app/index.tsx` |
| 7 | Onboarding primary action is inert while permission or settings state is still loading | Mock `useNotificationPermission().status = "loading"` or `useSettings().loading = true` | Pressing `Allow & Begin` does not request permission, save settings, or navigate | Task 2 `app/onboarding.tsx` |
| 8 | Notifications-disabled Maybe Later blocks navigation and surfaces an explicit error when persistence fails | Mock save failure during `Maybe Later` from not-yet-complete onboarding | User remains on notifications-disabled, navigation to `/(tabs)` does not occur, and an explicit error is surfaced instead of silently losing onboarding state | Error Handling storage write failure with no silent data loss; Notifications Disabled flow |

### Integration points

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|-----------------|
| 1 | Startup flow integrates storage and notification permission correctly for first launch | Mock supported iOS version, storage defaults, permission check any value | App still routes to onboarding first because onboarding completion gates permission-based routing | App Startup flow ordering |
| 2 | Startup flow integrates storage and permission for returning denied user | Mock saved `onboardingComplete: true` and permission denied | App bypasses onboarding and lands in notifications-disabled degraded mode | App Startup flow; Notifications Disabled |
| 3 | Startup flow integrates storage and permission for returning allowed user | Mock saved `onboardingComplete: true` and permission granted | App bypasses onboarding and lands in the initial post-onboarding tab shell without a 404 | App Startup flow |
| 4 | Onboarding CTA integrates permission request, settings persistence, and navigation on grant | Mock request granted and settings save success | Press completes the full happy-path flow in order: request permission, persist onboarding complete, and land in the initial post-onboarding app shell without a routing error | Onboarding; App Startup/Product Behavior |
| 5 | Onboarding CTA integrates permission request, settings persistence, and degraded-mode routing on denial | Mock request denied and settings save success | Press still persists onboarding complete, then routes to notifications-disabled | Onboarding; Permission denial is degraded mode not hard gate |
| 6 | Notifications-disabled Maybe Later integrates settings persistence with continued planner access | Mock not-complete onboarding state and settings save success | Press persists onboarding completion and then lands in the main app shell despite denied reminders, without a routing error | Permission denial degraded mode remains usable |
| 7 | Notifications-disabled Go to Settings leaves planner state unchanged | Press `Go to Settings` | External settings intent fires without mutating settings or route state inside the app | Notifications Disabled |
| 8 | Root layout and tab layout together expose the initial post-onboarding shell | Render loaded root layout with tab layout reachable | Main app shell includes the four placeholder tabs configured for later tasks | Task 2 shell scaffolding |
| 9 | Screen content review verifies honest messaging across onboarding, disabled, and unsupported screens | Manual or snapshot-assisted content review | Copy mentions local notifications, permission dependency, and iOS 26 requirement without overpromising alarm-grade delivery | What Is Being Built and Why; Error Handling messaging constraint; UI and Content Checks |

---

## Gaps flagged

- Pixel-perfect fidelity for onboarding, notifications-disabled, and unsupported-device screens is intentionally covered by manual review rather than automated test cases in this plan.

---

## Cases requiring domain knowledge

- This plan assumes an iPhone/iOS test environment only. Non-iOS behavior is out of scope for task-2 automated coverage because the product requirement is explicitly iPhone-only.
