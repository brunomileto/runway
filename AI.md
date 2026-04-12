# Project: Runway

## Project Overview
Runway is a mobile-only iOS app for users who struggle to start necessary tasks and stop sticky enjoyable tasks. It structures daily life into time blocks (Anchors, Containers, Flow) and manages transitions between them using a 3-step alarm runway (T-15, T-5, T-0) with escalating sounds designed for autistic-friendly use. Built with React Native (Expo), and a native iPhone alarm bridge.

---

## Commands

```bash
# Install dependencies and set up project
make setup

# Run full CI pipeline (format, lint, typecheck, test, doctor, structure, audit, security, sonar)
make check

# Run tests
make test

# Run linter
make lint

# Format code
make fmt

# Check formatting without writing
make fmt-check

# Security scan (semgrep)
make security

# Dependency audit
make audit

# Run refactor detector manually
make refactor-check

# Start Expo dev server
pnpm run dev

# Type-check without emitting
pnpm run typecheck

# Detect unused exports and circular dependencies
make structure

# Start SonarQube container
make sonar-up

# Run SonarQube analysis
make sonar

# Stop SonarQube container
make sonar-down
```

---

## Architecture

The app has 5 main parts:

1. **Mobile app** -- React Native (Expo) screens: block editor, weekly setup, today view, sound profile picker
2. **App logic** -- Domain layer: block scheduling, runway calculation (T-15/T-5/T-0), conflict detection, sound mapping. Must stay separate from screen code for future web reuse.
3. **Local storage** -- All user data on device (blocks, weekly setup, sound profiles, settings). No backend in V1.
4. **Native iPhone alarm module** -- Small native bridge to Apple's alarm API. Only job: request permission, schedule/update/cancel alarms.
5. **Future-ready data shape** -- Domain concepts (blocks, runway settings, sound profiles) structured for later backend sync and web app reuse.

### Data Flow
User creates weekly blocks -> chooses runway behavior and sounds per block -> app stores locally -> app logic calculates current/next block and runway steps -> sends alarm requests to native bridge -> native bridge creates real iPhone alarms -> Today view shows active block, time left, next transition.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Mobile framework | React Native via Expo SDK 54.0.2 |
| Language | TypeScript 5.8 (strict mode) |
| Runtime | React 19, React Native 0.79 |
| Linter / Formatter | Biome |
| Testing | Jest + @testing-library/react-native |
| Structure checks | Knip (unused exports), Madge (circular deps) |
| Security | Semgrep (TypeScript + React rulesets) |
| Code quality | SonarQube (Docker) |
| Python tooling | uv (scripts for sonar, refactor check) |
| Package manager | pnpm 10.8 |
| Target platform | iOS 26+ (iPhone only) |

---

## Directory Structure

```
/
├── App.tsx              # Expo entry point (root shell)
├── __tests__/           # Jest test files
├── docs/                # Product documentation
│   ├── life-system.md   # Core concept behind the app
│   └── specs/           # Design specs
├── hooks/               # Git hooks (pre-commit runs make check, post-commit runs refactor check)
├── scripts/             # Python tooling (sonar, refactor detection, project init)
├── test-support/        # Jest test helpers
```

---

## Environment Variables

```
SONAR_TOKEN        # SonarQube auth token -- generate at http://localhost:9000/account/security
# SONAR_HOST_URL   # Optional -- defaults to http://localhost:9000
#                  # macOS/Windows Docker Desktop: set to http://host.docker.internal:9000
```

---

## Coding Conventions

### Structure
- App logic (domain) must be separate from screen/UI code
- Core scheduling logic must be reusable outside React Native

### Patterns
- All time block logic goes through the domain layer, never directly in components
- Runway steps (T-15, T-5, T-0) are always calculated from block end time, not hardcoded
- Native alarm interaction goes through a single bridge module, never called directly from UI

### Naming
- Files: camelCase for `.ts`/`.tsx`
- Components: PascalCase
- Types/Interfaces: PascalCase
- Biome enforces: double quotes, semicolons, trailing commas, 2-space indent, 100-char line width

---

## Never Do

- Never edit files under `designs/`. They are design-source references, not implementation files.
- Never skip, ignore, or remove checks in config files just to make `make check` pass. Fix the underlying issue, or stop and ask the user before weakening config.

---

## Known Hurdles

- **Web unsupported-path imports still execute:** Expo Router evaluates the root layout on web even when the app immediately renders an unsupported-device screen. Keep native-only runtime imports and eager side effects out of `app/_layout.tsx` unless they are safe on web, or the unsupported web path can crash before rendering.
- **Expo React Compiler flag requires the Babel plugin:** Setting `expo.experiments.reactCompiler` in `app.json` makes Metro expect `babel-plugin-react-compiler` during bundling. Do not enable that flag unless the plugin is intentionally installed and configured, or web bundling will fail with a Babel 500 error.
- **Do not leave stale native-alarm config in Expo or Knip:** V1 is built on `expo-notifications`, and this repo may not contain any `modules/runway-alarm` implementation. If `app.json` or `knip.json` still reference `modules/runway-alarm`, `expo-doctor` and `knip` will fail before app code is even evaluated.
- **Knip must reflect the current scaffold, not future tasks:** Early tasks intentionally install dependencies before the `app/` tree exists. Point Knip at the real current entrypoint (`App.tsx`) and ignore task-approved packages that are preinstalled for later screens, or `make check` will fail on expected-but-not-yet-used dependencies.
- **Sonar sources must not assume `src/` exists:** This scaffold starts with `App.tsx` at the repo root and may add `app/` and `src/` later. If `sonar-project.properties` hardcodes `sonar.sources=src`, Sonar will fail before analysis begins. Prefer `sonar.sources=.` with explicit exclusions for non-source directories.
- **Exclude scaffold files from Sonar coverage gates:** Before the app screens and tests exist, Sonar can fail the quality gate on uncovered bootstrap/config files even when there are no actionable issues. Keep `sonar.coverage.exclusions` aligned with scaffold-only files until real app code and tests replace them.
- **Expo Winter polyfill warnings fire before `setupFilesAfterEnv`:** Importing Expo modules in Jest can emit `Failed to set polyfill...` console noise before `jest.setup.ts` runs. If those warnings need suppression or instrumentation, do it from a `setupFiles` entry instead of relying on `setupFilesAfterEnv`.
- **Expo Router route groups are not concrete destinations:** Imperative navigation to a group path like `"/(tabs)"` can land on the unmatched-route screen even when the layout has an initial route. Navigate to a real child screen such as `"/now"` instead, and use `unstable_settings.initialRouteName` only to define the group's default child.

---

## Post-Implementation Checklist

- [ ] AI.md updated if a new hurdle was hit or a new pattern emerged that is general and not specific. This is not to update specific issues in tasks but an overall issue that can affect everything
