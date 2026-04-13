import { act, renderHook, waitFor } from "@testing-library/react-native";

import type { Block } from "../../src/domain/types";
import { useTodaySchedule } from "../../src/hooks/useTodaySchedule";
import * as blocksStorage from "../../src/storage/blocksStorage";

jest.mock("../../src/storage/blocksStorage", () => ({
  __esModule: true,
  loadBlocks: jest.fn(),
}));

const loadBlocksMock = jest.mocked(blocksStorage.loadBlocks);

function createBlock(overrides: Partial<Block> = {}): Block {
  return {
    id: "block-1",
    title: "Deep Synthesis",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:00",
    recurrence: [1],
    runwayConfig: {
      t15: { enabled: true, soundId: "sound-t15" },
      t5: { enabled: true, soundId: "sound-t5" },
      t0: { enabled: true, soundId: "sound-t0" },
    },
    notificationIds: [],
    ...overrides,
  };
}

describe("useTodaySchedule", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("loads blocks on mount and derives the active and next block", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 9, 50, 0, 0));
    loadBlocksMock.mockResolvedValueOnce([
      createBlock(),
      createBlock({
        id: "block-2",
        title: "Sensory Calibration",
        startTime: "10:30",
        endTime: "11:00",
      }),
    ]);

    const { result } = renderHook(() => useTodaySchedule());

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.activeBlock).toMatchObject({
      block: { id: "block-1" },
      occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
    });
    expect(result.current.nextBlock).toMatchObject({
      block: { id: "block-2" },
      occurrenceDate: new Date(2026, 3, 13, 10, 30, 0, 0),
      minutesUntil: 40,
    });
  });

  it("refreshes the derived schedule every 30 seconds", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 9, 59, 45, 0));
    loadBlocksMock.mockResolvedValueOnce([
      createBlock(),
      createBlock({
        id: "block-2",
        title: "Transition Session",
        startTime: "10:00",
        endTime: "10:45",
      }),
    ]);

    const { result } = renderHook(() => useTodaySchedule());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activeBlock?.block.id).toBe("block-1");

    act(() => {
      jest.setSystemTime(new Date(2026, 3, 13, 10, 0, 15, 0));
      jest.advanceTimersByTime(30000);
    });

    await waitFor(() => {
      expect(result.current.activeBlock?.block.id).toBe("block-2");
    });
  });

  it("surfaces load failures and clears the loading state", async () => {
    const loadError = new Error("load failed");
    loadBlocksMock.mockRejectedValueOnce(loadError);

    const { result } = renderHook(() => useTodaySchedule());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activeBlock).toBeNull();
    expect(result.current.nextBlock).toBeNull();
    expect(result.current.error).toBe(loadError);
  });

  it("reports an empty schedule when storage has no blocks", async () => {
    loadBlocksMock.mockResolvedValueOnce([]);

    const { result } = renderHook(() => useTodaySchedule());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.activeBlock).toBeNull();
    expect(result.current.nextBlock).toBeNull();
  });
});
