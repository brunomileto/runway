# Runway V1 - Expo Notifications Design

**Date:** 2026-04-05
**Last Updated:** 2026-04-06
**Status:** Draft

---

## What Is Being Built and Why

Runway is an iPhone app that helps users transition between planned blocks of time using a structured three-step runway. The core problem is not scheduling by itself. The problem is the moment of switching: disengaging from what is sticky, entering what is difficult, and doing both with less surprise and less friction.

V1 delivers that experience through `expo-notifications`. For each runway-enabled block, the app schedules staged local notifications at `T-15`, `T-5`, and `T-0` relative to the block end time.

- `T-15` = prepare
- `T-5` = wrap up
- `T-0` = switch

This product is intentionally not a native iPhone alarm app. It does not promise alarm-grade delivery, Silent Mode bypass, Focus bypass, Critical Alerts behavior, or guaranteed audibility. It provides staged transition reminders in normal phone conditions, and the UI must communicate that honestly.

**V1 scope:** local-first block planning, editorial block categories, per-step runway configuration, a sound archive with preview and default-sound selection, onboarding, a notifications-disabled state, weekly planning, block management, a Now view, and calm error handling.

**V1 is not:** a native alarm replacement, a Critical Alerts product, a Focus-management workflow, or a promise that notification sounds will always break through device settings.

---

## Design Files

**Location:** `designs/`

The current `designs/` directory is the authoritative visual source of truth. Implementers must match the coded screen references pixel-perfectly unless this spec explicitly marks a state as inferred.

### Pixel-Perfect Screen References

| File | Covers |
|---|---|
| `designs/DESIGN.md` | Primary Soft Nocturne design system contract |
| `designs/onboarding_transition_cues/code.html` | Onboarding and permission education |
| `designs/notifications_disabled_state/code.html` | Notifications-disabled degraded mode |
| `designs/unsupported_device_header_fixed/code.html` | Unsupported-device state |
| `designs/now_view_soft_nocturne_flat/code.html` | Now tab |
| `designs/blocks_list_final_reference/code.html` | Blocks tab |
| `designs/blocks_editor_source_of_truth/code.html` | Block create/edit screen |
| `designs/weekly_setup_final_reference/code.html` | Weekly tab |
| `designs/sounds_archive_refined/code.html` | Sounds tab |

### Error-State Exception

Error states that do not already exist as full coded screen references are inferred rather than pixel-perfect:

- retryable data-load failure
- non-blocking notification scheduling failure

These inferred states must still follow `designs/DESIGN.md` exactly at the system level:

- Soft Nocturne surfaces and tonal layering
- serif narrative headline + Manrope body copy
- subdued `error_dim` emphasis rather than bright/destructive red
- ghost-border fallback only when needed
- calm, non-punitive, actionable messaging

`designs/data_load_error_state/screen.png` is a directional visual aid, not a coded pixel-perfect contract.

---

## Product Behavior

Runway uses four canonical block categories:

- `FOCUS`
- `RECOVERY`
- `SOCIAL`
- `ANCHOR`

These categories drive color, copy treatment, and editorial grouping across the app.

Because the active design set uses some shortened display language, the UI may map canonical values to screen labels where needed:

- `FOCUS` may appear as `Focus` in compact contexts such as editor chips or list sections
- `RECOVERY` displays as `Recovery`
- `SOCIAL` displays as `Social`
- `ANCHOR` displays as `Anchor`

For runway-enabled blocks, the app may schedule up to three local notifications:

- `T-15`
- `T-5`
- `T-0`

Each step can be enabled or disabled independently. Each step stores its selected sound in app data. The app presents these sounds as part of the transition ritual, but actual delivery and audibility remain subject to iPhone notification behavior and device settings.

The user-facing framing is:

- first cue: soften entry into the transition
- second cue: complete the current block
- third cue: move now

Permission denial is a degraded mode, not a hard gate. Users can still create, edit, review, and organize blocks without notification permission. What becomes unavailable is staged reminder delivery.

The onboarding and sounds surfaces may include short expectation-setting notes that mention:

- notifications must be enabled for the full runway experience
- audibility depends on system settings such as Silent Mode or Focus
- the app uses local notification reminders, not native alarms

---

## Architecture

The app is split into four layers with strict downward dependencies.

```text
┌─────────────────────────────────────────────────────┐
│ React Native UI (screens, hooks, components)       │
├─────────────────────────────────────────────────────┤
│ Storage and Notification Orchestration             │
├─────────────────────────────────────────────────────┤
│ Notification Delivery (expo-notifications)         │
├─────────────────────────────────────────────────────┤
│ Domain (pure TypeScript scheduling logic)          │
└─────────────────────────────────────────────────────┘
```

### Domain Layer

The domain layer owns:

- block categories and runway-step types
- recurrence expansion
- active and next block derivation
- runway-step timing calculation
- notification-request generation for upcoming block occurrences

This layer must not import React, AsyncStorage, or Expo APIs.

### Notification Delivery Layer

This layer is the single boundary around `expo-notifications`. It owns:

- permission checks and requests
- scheduling local notifications
- canceling local notifications
- normalizing permission and scheduling failures for the rest of the app

No UI component should call Expo notification APIs directly.

### Storage and Orchestration Layer

This layer owns:

- storing blocks and settings
- storing scheduled notification IDs on blocks
- canceling stale IDs before rescheduling
- maintaining the rolling seven-day notification window

### UI Layer

This layer owns:

- onboarding
- notifications-disabled degraded mode
- unsupported-device handling
- Now, Blocks, Weekly, and Sounds tabs
- block creation and editing
- user-facing load and scheduling error states

Screens remain thin and depend on hooks and domain outputs.

---

## Tech Stack

| Concern | Choice |
|---|---|
| Framework | React Native |
| SDK | Expo |
| Navigation | Expo Router |
| Language | TypeScript |
| Local persistence | AsyncStorage |
| Notification delivery | `expo-notifications` |
| Audio preview | `expo-av` |
| Styling | NativeWind |
| Testing | Jest + React Native Testing Library |
| Formatting / linting | Biome |

No custom native alarm bridge is part of this design.

---

## Data Model

All canonical app types should live in the domain layer.

```ts
export type BlockCategory =
  | "FOCUS"
  | "RECOVERY"
  | "SOCIAL"
  | "ANCHOR";

export type RunwayStep = "T15" | "T5" | "T0";

export interface RunwayStepConfig {
  enabled: boolean;
  soundId: string;
}

export interface RunwayConfig {
  t15: RunwayStepConfig;
  t5: RunwayStepConfig;
  t0: RunwayStepConfig;
}

export interface Block {
  id: string;
  title: string;
  category: BlockCategory;
  startTime: string;
  endTime: string;
  recurrence: number[];
  runwayConfig: RunwayConfig;
  notificationIds: string[];
}

export type SoundGroup = "NATURE" | "RESONANCE" | "FOCUS";

export interface Sound {
  id: string;
  name: string;
  group: SoundGroup;
  assetPath: string;
}

export interface AppSettings {
  onboardingComplete: boolean;
  defaultSoundProfileId: string | null;
  volume: number;
  hapticsEnabled: boolean;
  fadeInEnabled: boolean;
}

export interface NotificationRequest {
  blockId: string;
  step: RunwayStep;
  scheduledAt: string;
  soundId: string;
  title: string;
  body: string;
}

export interface NotificationResult {
  step: RunwayStep;
  notificationId: string;
  success: boolean;
  errorCode: string | null;
}
```

### Data Decisions

- `notificationIds` are persisted so edits and deletes can cancel stale notifications cleanly.
- `recurrence` uses ISO weekday numbers.
- `startTime` and `endTime` remain local-time strings.
- `RunwayConfig` uses lowercase keys and `RunwayStep` keeps uppercase discriminants.
- `fadeInEnabled` is retained in settings because it is part of the designed Sounds controls; in V1 it governs in-app preview behavior and future-facing sensory preferences, not system notification volume behavior.

---

## Screen Contracts

### Onboarding

`designs/onboarding_transition_cues/code.html` is the exact visual source.

This screen:

- introduces Runway as a three-step local-notification transition tool
- requests notification permission
- explains `T-15`, `T-5`, and `T-0` as staged cues
- sets realistic expectations about Silent Mode and Focus without sounding technical or defensive

### Notifications Disabled

`designs/notifications_disabled_state/code.html` is the exact visual source.

This state:

- is shown when notification permission is denied or disabled
- keeps the app in a usable planning mode
- explains that blocks can still be created and managed
- explains that staged reminders are paused until notifications are enabled

### Unsupported Device

`designs/unsupported_device_header_fixed/code.html` is the exact visual source.

This state:

- appears outside primary navigation
- explains that Runway requires iOS 26 or later
- is task-focused and not part of the tab flow

### Now

`designs/now_view_soft_nocturne_flat/code.html` is the exact visual source.

This screen shows:

- current active block
- time remaining
- three-step runway status
- next upcoming block

Its copy and labels must frame runway moments as reminders or cues, not alarm-grade interruptions.

### Blocks

`designs/blocks_list_final_reference/code.html` is the exact visual source.

This screen:

- groups blocks editorially by category
- routes into the block editor
- uses the current tab structure and floating add action shown in the design

### Block Editor

`designs/blocks_editor_source_of_truth/code.html` is the exact visual source, with one explicit addition.

The screen must include:

- title
- category selection
- start and end time
- recurrence day selection
- per-step sound assignment
- per-step enable and disable toggles

The design already shows category and recurrence controls. One additional `Anchor` category option must be added in the same pill style as the existing category controls because the canonical model has four categories while the current mock visually shows only three.

### Weekly

`designs/weekly_setup_final_reference/code.html` is the exact visual source.

This screen is no longer a hybrid. It is implemented directly from the current weekly reference, including:

- top app bar
- week header
- seven-day selector with dimmed weekends
- vertical timeline treatment
- category badge styling

### Sounds

`designs/sounds_archive_refined/code.html` is the exact visual source.

This screen supports:

- previewing available sounds
- choosing the default transition sound
- viewing and adjusting app-level sensory settings shown in the design

The UI may describe these sounds as transition cues, but it must not imply guaranteed audible delivery under all device conditions.

### Inferred Error States

Two user-visible states are required even though they are not backed by coded pixel-perfect files:

- a retryable data-load failure state
- a non-blocking scheduling failure treatment after block save

Both must be derived from `designs/DESIGN.md` and feel consistent with the transactional, calm states already present in the design set.

---

## Components

### Screens

| Screen | Purpose |
|---|---|
| `onboarding` | Introduces transition cues and requests notification permission |
| `notifications-disabled` | Degraded mode when reminders cannot be delivered |
| `unsupported-device` | Explains iOS version requirement |
| `now` | Shows active block, time remaining, next block, and runway progression |
| `blocks` | Lists blocks grouped by editorial category |
| `weekly` | Shows a selected day and its timeline of blocks |
| `sounds` | Previews sounds, selects defaults, and exposes sensory settings |
| `block/[id]` | Creates or edits a block with category, recurrence, and runway configuration |

### Hooks and Services

- block CRUD hook with notification side effects
- today-schedule hook for active/next block derivation
- sound-preview hook
- notification-permission hook
- notification scheduler service wrapping `expo-notifications`

### Shared Components

- block card
- block list row
- weekly timeline row
- runway step badge
- runway step toggle row
- notifications-disabled state
- inferred load-error state
- inferred scheduling-error treatment

---

## Data Flow

### App Startup

1. Load settings and blocks from storage.
2. Check notification permission state.
3. Validate the rolling seven-day notification window.
4. Render the unsupported-device state, onboarding flow, disabled-reminders state, or main app shell as appropriate.

### Create or Edit Block

1. User saves a block in the editor.
2. The block is written to storage.
3. Existing `notificationIds` for that block are canceled if present.
4. The block is expanded into upcoming occurrences for the next seven days.
5. Notification requests are built for enabled runway steps only.
6. The notification layer schedules the local notifications.
7. Returned IDs are written back to the block.
8. If scheduling fails, the block remains saved and the UI shows a non-blocking scheduling failure.

### Delete Block

1. Cancel stored notification IDs for the block.
2. Remove the block from storage.
3. If cancellation fails, show a non-blocking message and continue with deletion.

### Foreground Refresh

When the app returns to the foreground, it re-checks permission state and re-validates the rolling seven-day notification window.

---

## Error Handling

| Failure | Handling |
|---|---|
| Notification permission denied | Show the designed notifications-disabled state and keep planning usable |
| Notification scheduling failure | Keep the block save, then show an inferred non-blocking scheduling error treatment |
| Notification cancellation failure | Show a non-blocking message; stale notifications may remain temporarily |
| Storage read/write failure | Show an inferred retryable load or save error state with no silent data loss |

The app must communicate one limitation clearly across onboarding, sounds, and disabled/error states: reminder delivery depends on notification permission, app sound configuration, Silent Mode, Focus behavior, and device state. The app must not claim guaranteed audible delivery.

---

## Testing Strategy

### Domain Tests

- runway-step time calculation for `T-15`, `T-5`, and `T-0`
- recurrence expansion across the next seven days
- category-aware grouping inputs for Blocks and Weekly
- skipping runway steps already in the past
- disabled runway steps producing no scheduling requests

### Notification Layer Tests

- mapping notification requests into Expo scheduling payloads
- canceling scheduled notifications by stored notification ID
- normalizing permission and scheduling failures

### Hook and Integration Tests

- create block schedules notifications
- edit block replaces existing notifications
- delete block cancels stored notifications
- permission denial keeps planning usable
- scheduling failure does not discard saved block data

### UI and Content Checks

- onboarding copy describes local notifications, not native alarms
- notifications-disabled copy preserves degraded-mode behavior
- Sounds notes do not overpromise audibility
- Weekly and Blocks reflect the editorial category model
- inferred error states follow the Soft Nocturne design language

---

## Constraints and Known Hurdles

- V1 must be buildable without a custom native iOS alarm implementation.
- Silent Mode bypass is out of scope.
- Critical Alerts entitlement is out of scope.
- Focus configuration is informational only, not a dedicated feature area.
- The scheduling model for V1 is a rolling seven-day window.
- The design set is authoritative and current under `designs/`, not `designs/html/`.

---

## Acceptance Criteria

- A user can create a runway-enabled block and schedule local notifications at `T-15`, `T-5`, and `T-0` for enabled steps.
- Editing a block replaces its previously scheduled notifications cleanly.
- Deleting a block cancels its scheduled notifications.
- The app continues to function as a planner when notification permission is denied.
- The app implements the current coded design files pixel-perfectly, except for the explicitly inferred error states.
- The product never claims to function like an iPhone alarm or to bypass Silent Mode.
- The editorial category model is implemented consistently across editor, Blocks, Weekly, and supporting UI.
