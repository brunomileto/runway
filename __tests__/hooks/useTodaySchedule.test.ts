import { act, renderHook, waitFor } from "@testing-library/react-native";

import type { Block } from "../../src/domain/types";
import { useBlocks } from "../../src/hooks/useBlocks";
import { useTodaySchedule } from "../../src/hooks/useTodaySchedule";
import * as notificationService from "../../src/notifications/notificationService";
import * as blocksStorage from "../../src/storage/blocksStorage";
import { notifyBlocksChanged } from "../../src/storage/blocksChangeSignal";

jest.mock("../../src/storage/blocksStorage", () => ({
  __esModule: true,
  loadBlocks: jest.fn(),
  saveBlocks: jest.fn(),
}));

jest.mock("../../src/notifications/notificationService", () => ({
  __esModule: true,
  cancelNotifications: jest.fn(),
  scheduleNotification: jest.fn(),
}));

const loadBlocksMock = jest.mocked(blocksStorage.loadBlocks);
const saveBlocksMock = jest.mocked(blocksStorage.saveBlocks);
const cancelNotificationsMock = jest.mocked(notificationService.cancelNotifications);
const scheduleNotificationMock = jest.mocked(notificationService.scheduleNotification);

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

function createNotificationResult(
  step: "T15" | "T5" | "T0",
  notificationId: string,
): {
  step: "T15" | "T5" | "T0";
  notificationId: string;
  success: boolean;
  errorCode: null;
} {
  return {
    step,
    notificationId,
    success: true,
    errorCode: null,
  };
}

function createDeferredPromise<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolvePromise!: (value: T) => void;

  const promise = new Promise<T>((resolve) => {
    resolvePromise = resolve;
  });

  return {
    promise,
    resolve: resolvePromise,
  };
}

describe("useTodaySchedule", () => {
  beforeEach(() => {
    jest.resetAllMocks();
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

  it("stops listening for block-change notifications after unmount", async () => {
    loadBlocksMock.mockResolvedValueOnce([createBlock()]);

    const { unmount } = renderHook(() => useTodaySchedule());

    await waitFor(() => {
      expect(loadBlocksMock).toHaveBeenCalledTimes(1);
    });

    unmount();

    act(() => {
      notifyBlocksChanged();
    });

    expect(loadBlocksMock).toHaveBeenCalledTimes(1);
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

  it("recomputes the schedule on block-change notifications at an exact start boundary", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 8, 59, 30, 0));
    const originalBlock = createBlock({
      title: "Original Planning",
    });
    const editedBlock = createBlock({
      title: "Edited Planning",
    });

    loadBlocksMock.mockResolvedValueOnce([originalBlock]).mockResolvedValueOnce([editedBlock]);

    const { result } = renderHook(() => useTodaySchedule());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await waitFor(() => {
      expect(result.current.currentTime.getTime()).toBeGreaterThanOrEqual(
        new Date(2026, 3, 13, 8, 59, 30, 0).getTime(),
      );
      expect(result.current.currentTime.getTime()).toBeLessThan(
        new Date(2026, 3, 13, 9, 0, 0, 0).getTime(),
      );
    });

    act(() => {
      jest.setSystemTime(new Date(2026, 3, 13, 9, 0, 0, 0));
      notifyBlocksChanged();
    });

    await waitFor(() => {
      expect(result.current.currentTime.getTime()).toBeGreaterThanOrEqual(
        new Date(2026, 3, 13, 9, 0, 0, 0).getTime(),
      );
      expect(result.current.currentTime.getTime()).toBeLessThan(
        new Date(2026, 3, 13, 9, 0, 2, 0).getTime(),
      );
      expect(result.current.activeBlock).toMatchObject({
        block: { title: "Edited Planning" },
        occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
      });
    });
  });

  it("recomputes the active block from a real saveBlock notification without rerendering", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 9, 5, 0, 0));
    const originalBlock = createBlock({ title: "Original Planning" });
    const editedBlock = createBlock({ title: "Edited Planning" });

    loadBlocksMock
      .mockResolvedValueOnce([originalBlock])
      .mockResolvedValueOnce([originalBlock])
      .mockResolvedValueOnce([originalBlock])
      .mockResolvedValueOnce([editedBlock]);
    saveBlocksMock.mockResolvedValueOnce();
    cancelNotificationsMock.mockResolvedValueOnce();
    scheduleNotificationMock
      .mockResolvedValueOnce(createNotificationResult("T15", "notif-t15"))
      .mockResolvedValueOnce(createNotificationResult("T5", "notif-t5"))
      .mockResolvedValueOnce(createNotificationResult("T0", "notif-t0"));

    const scheduleHook = renderHook(() => useTodaySchedule());
    const blocksHook = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(scheduleHook.result.current.loading).toBe(false);
    });

    await waitFor(() => {
      expect(blocksHook.result.current.loading).toBe(false);
    });

    expect(scheduleHook.result.current.activeBlock).toMatchObject({
      block: { title: "Original Planning" },
    });

    await act(async () => {
      await blocksHook.result.current.saveBlock(editedBlock);
    });

    await waitFor(() => {
      expect(scheduleHook.result.current.activeBlock).toMatchObject({
        block: { title: "Edited Planning" },
      });
    });
  });

  it("timestamps schedule loads when the request completes", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 9, 59, 50, 0));
    const deferredLoad = createDeferredPromise<Block[]>();
    loadBlocksMock.mockReturnValueOnce(deferredLoad.promise);

    const { result } = renderHook(() => useTodaySchedule());

    expect(result.current.loading).toBe(true);

    await act(async () => {
      jest.setSystemTime(new Date(2026, 3, 13, 10, 0, 5, 0));
      deferredLoad.resolve([createBlock()]);
      await deferredLoad.promise;
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.currentTime).toEqual(new Date(2026, 3, 13, 10, 0, 5, 0));
  });
});
