# Test Plan: Blocks Navigation-Context Crash Fix

**Spec:** `thoughts/shared/specs/2026-04-05-runway-expo-notifications-design.md`  
**Date:** 2026-04-13

---

## Surface under test

- `app/(tabs)/blocks.tsx`
  - `BlocksScreen(): React.JSX.Element`
- `app/block/[id].tsx`
  - `BlockEditorScreen(): React.JSX.Element`
- `src/components/BlockCard.tsx`
  - `BlockCard({ block, onPress }: { block: Block; onPress: () => void }): React.JSX.Element`

---

## Test cases

### Happy path

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | Tapping a saved block from the Blocks screen works inside a real router context | Render the app through `renderRouter` or an equivalent Expo Router test shell with `BlocksScreen` and `BlockEditorScreen`; seed `useBlocks()` with one persisted block; tap that block card | The editor screen opens for that block and no navigation-context crash occurs | Blocks tab and block editing remain usable inside the navigation shell |

### Edge cases

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | The same tap path works for a newly created block after save/return | Save a new block through the editor flow, return to Blocks, then tap the new card | The new block opens in the editor without throwing, and the tap still resolves through the router context | Users can create/edit blocks and then revisit them from the list |

### Error conditions

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | The regression does not reappear as a hook-mocking artifact | Do not mock `useRouter`; use the actual router test harness and only mock `useBlocks()` data | The test fails if the screen depends on an invalid navigation context, proving the crash path is covered | Navigation remains valid in the real app shell |

### Integration points

| # | Scenario | Input / Setup | Expected behavior | Spec requirement |
|---|----------|---------------|-------------------|------------------|
| 1 | Blocks screen routes into the editor through the Expo Router stack | Mount the router with the tab shell and block editor route, then press a block card | The router transitions into `/block/{id}` and the destination screen renders normally | Blocks routes into block editing |

---

## Gaps flagged

- Existing tests already verify the `router.push("/block/{id}")` and `router.push("/block/new")` calls, plus editor save/delete unmount guards. They do not prove the tap path works in a real router context.
- The only missing regression coverage is the navigation-context smoke test above. No additional behavior gaps are apparent for this fix.

---

## Cases requiring domain knowledge

- None. This is a UI/navigation regression, not a product-rule or storage-logic change.
