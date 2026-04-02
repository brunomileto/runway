# Runway Design Spec

## What Is Being Built

`Runway` is a mobile-only v1 app for iPhone users who struggle to start necessary tasks and stop sticky enjoyable tasks.

It is based on the `life-system.md` idea:

- `Anchors`: things that should usually stay fixed
- `Containers`: protected time blocks that may move week to week
- `Flow`: unscheduled time that happens naturally

The core job of the app is not general productivity. The core job is to support transitions between activities using a structured 3-step runway with sounds designed for autistic-friendly use.

## Why

The real problem is not only planning. The real problem happens at the moment of switching:

- starting something necessary but unpleasant
- stopping something enjoyable that tends to trap attention

A normal calendar is weak here because its alarms are too limited and too generic. `Runway` exists to make transitions clearer, more predictable, and more actionable.

## Product Scope For V1

V1 is a mobile-only app focused on:

- creating time blocks
- assigning each block a 3-step runway
- using a built-in sound library with a small number of hand-picked sounds
- showing the current block and next transition clearly
- storing all user data on device
- scheduling real iPhone alarms through Apple's alarm system

V1 is not:

- a full calendar replacement
- a web app
- a backend-driven product
- a reporting or analytics product
- an AI scheduling system
- a large customization platform

## Platform Constraint

V1 targets iPhone on iOS 26+.

This is a hard product requirement because the app depends on Apple alarm support that can:

- create alarms from the app
- break through silent mode
- break through Focus
- use app-managed alarm behavior instead of ordinary weak notifications

If the device cannot support this, the app should not offer a degraded version.

## Technology Direction

V1 should be built as a React Native app.

This choice keeps the mobile UI and app logic in a cross-platform-friendly structure while still allowing a later web product to reuse the same domain concepts and data shapes.

React Native does not remove the need for native iPhone code. The alarm feature depends on Apple APIs, so the app needs a small native iPhone bridge or module whose only job is alarm integration.

V1 does not include a backend. The app should still be structured so that a future backend and web frontend can reuse the same concepts for blocks, runway settings, and sound profiles.

## Architecture

The app has 5 main parts:

1. `Mobile app`

Built with React Native. This is the part the user sees and touches. It contains the screens for:

- setting up blocks
- choosing sound profiles
- seeing what is happening now
- checking what comes next

2. `App logic`

This is the brain of the app. It decides:

- which block is active now
- which one comes next
- when `T-15`, `T-5`, and `T-0` should happen
- whether blocks conflict
- which sound level each runway step should use

This part should be written in a clean way so the future web app can reuse the same ideas and data structure, even if it does not reuse the exact same code.

3. `Local storage`

For v1, all user data stays on the phone. This stores:

- blocks
- weekly setup
- sound profile choices
- app settings

There is no backend in v1.

4. `Native iPhone alarm module`

This is a small iPhone-specific part connected to the React Native app. Its only job is to talk to Apple's alarm system. The React Native app asks it to:

- request alarm permission
- create alarms
- update alarms
- cancel alarms

5. `Future-ready data shape`

Even though there is no backend in v1, the app should be organized so that later it can add:

- backend sync
- a web app
- shared concepts for blocks, runway settings, and sound profiles

That means the app should avoid mixing screen code with core scheduling logic.

## Components

1. `Block editor`

This is where the user creates or changes a block.

Each block should have:

- name
- type: `Anchor`, `Container`, or `Flow`
- start time
- end time
- runway setup
- sound profile

This screen should feel simple, not like a complex calendar tool.

2. `Weekly setup screen`

This is where the user builds the week structure. The goal is to set up repeated patterns so daily life needs less decision-making.

For v1, this should support:

- recurring blocks
- changing a block for a specific day
- seeing the week in a simple structured way

3. `Today view`

This is the main daily-use screen.

It should show:

- what block is active now
- how much time is left
- what block comes next
- what the next runway step is

This screen is the center of the product. It should reduce confusion and help the user switch.

4. `Sound profile picker`

This is where the user previews and chooses sounds.

It should let the user:

- hear the sound before picking it
- understand whether it feels gentle, clear, or firm
- choose a runway sound style that fits their nervous system better

5. `Runway scheduler`

This is the app part that turns a block into the 3 transition moments:

- `T-15`
- `T-5`
- `T-0`

It calculates when those moments happen and sends them to the native iPhone alarm module.

6. `Native alarm bridge`

This is the small iPhone-specific layer. It receives requests from the React Native app and talks to Apple's alarm API.

Its job is narrow:

- request permission
- schedule alarms
- update alarms
- remove alarms

7. `Local data store`

This stores the app data on device. It holds:

- weekly blocks
- block exceptions
- sound profile assignments
- settings

Important boundary: the mobile app should keep the core logic separate from the screen layer, so a future backend or web app can reuse the same product model.

## Sound System

The sound system is one of the most important parts of the app.

V1 should ship with a very small built-in sound library, around 6 to 12 sounds total.

These sounds should be grouped by function and feeling, not by arbitrary names.

Example groups:

- `Gentle`: soft, low stress, low surprise
- `Clear`: noticeable, structured, not harsh
- `Firm`: direct, strong, unambiguous

A block's runway can then map like this:

- `T-15` -> `Gentle`
- `T-5` -> `Clear`
- `T-0` -> `Firm`

The user should be able to preview sounds before choosing them.

The app should not begin with:

- user-uploaded sounds
- endless sound options
- generated sounds
- complicated audio editing

The initial library should be hand-picked and intentional.

## Data Flow

1. The user creates weekly blocks in the mobile app.
2. The user chooses runway behavior for each block:

- `T-15`
- `T-5`
- `T-0`
- message per step
- sound profile or sound mapping for those steps

3. The app stores this on the phone.
4. The app logic calculates:

- current block
- next block
- next runway step
- whether any blocks overlap

5. The app sends alarm requests to the native iPhone bridge.
6. The native iPhone bridge creates the real alarms.
7. During the day, the `Today view` shows:

- what is active now
- what comes next
- what warning is coming next

8. When a block approaches the end, the runway alarms happen.
9. Later, if a backend or web app is added, the core structure should stay the same:

- blocks
- runway settings
- sound profiles
- transition logic

The mobile app owns the user experience, the phone owns the alarms, and the data stays local in v1.

## Error Handling

1. `No alarm permission`

This is a blocker. If the user does not allow alarm access, the app should clearly explain that the product cannot work correctly.

2. `Unsupported iPhone or iOS version`

If the phone does not support the Apple alarm feature needed for this app, the app should stop early and explain that iOS 26+ is required.

3. `Native alarm bridge failure`

If the React Native side asks the iPhone bridge to create or update alarms and that fails, the app should show a clear error and avoid pretending the alarms were created.

4. `Overlapping blocks`

If two blocks conflict, the app should show the conflict and ask the user to fix it. For v1, the app should not auto-solve schedule conflicts.

5. `Missing sound choice`

If the user has not chosen a sound profile, the app should use a safe default built-in profile so the runway still works.

6. `Local data problem`

If the schedule data on device is broken or cannot be read, the app should fail clearly and protect the user from silently running with wrong timing data.

7. `Missed or ignored runway step`

If one runway step is ignored, the next steps should still happen. The runway should not collapse because one alert was missed.

Main rule: no fake success. If alarms were not scheduled, the app should say so clearly.

## Testing Strategy

Testing should focus on product behavior and on the bridge between React Native and the iPhone alarm layer.

Main test areas:

- block creation and editing
- weekly setup behavior
- runway calculation
- sound profile assignment
- conflict detection
- local storage behavior
- alarm bridge behavior
- platform requirement handling
- today view accuracy

The hardest thing is not rendering screens. The hardest thing is correctly turning schedule data into reliable transition behavior.

## Constraints

- iOS 26+ only
- React Native mobile app for v1
- local storage only in v1
- native iPhone alarm bridge required
- no backend in v1
- no fake fallback if alarm support is missing
- sound system is a core feature
- app logic should be structured so future web and backend work can reuse the same domain concepts

## Out Of Scope For V1

- web app
- backend sync
- desktop app
- Android app
- heavy analytics
- task lists unrelated to time blocks
- AI-generated schedules
- importing external calendars as a core requirement
- custom sound upload

## Recommended Implementation Direction Later

If this spec is approved, the next planning step should likely break the work into small tasks around:

- app shell and navigation
- block and runway domain model
- local data store
- sound library and preview
- runway scheduling logic
- native iPhone alarm bridge
- today view
- permission and setup flow
- schedule conflict validation
