import { act, renderHook, waitFor } from "@testing-library/react-native";

import type { Block, NotificationResult } from "../../src/domain/types";
import * as notificationService from "../../src/notifications/notificationService";
import * as blocksStorage from "../../src/storage/blocksStorage";
import { notifyBlocksChanged } from "../../src/storage/blocksChangeSignal";
import { useBlocks } from "../../src/hooks/useBlocks";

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

function createDeferredPromise<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolvePromise!: (value: T) => void;

  return {
    promise: new Promise<T>((resolve) => {
      resolvePromise = resolve;
    }),
    resolve: resolvePromise,
  };
}

function createBlock(overrides: Partial<Block> = {}): Block {
  return {
    id: "block-1",
    title: "Architectural Planning",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:00",
    recurrence: [1],
    runwayConfig: {
      t15: { enabled: true, soundId: "gentle-rain" },
      t5: { enabled: true, soundId: "soft-chime" },
      t0: { enabled: true, soundId: "zen-garden" },
    },
    notificationIds: [],
    ...overrides,
  };
}

function createNotificationResult(
  step: NotificationResult["step"],
  notificationId: string,
  success = true,
  errorCode: string | null = null,
): NotificationResult {
  return {
    step,
    notificationId,
    success,
    errorCode,
  };
}

describe("useBlocks", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 13, 8, 0, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("loads blocks on mount and reloads them on demand", async () => {
    const initialBlocks = [createBlock()];
    const reloadedBlocks = [
      createBlock({ id: "block-2", title: "Focus Drift", category: "RECOVERY" }),
    ];

    loadBlocksMock.mockResolvedValueOnce(initialBlocks).mockResolvedValueOnce(reloadedBlocks);

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.blocks).toEqual(initialBlocks);
    expect(result.current.error).toBeNull();

    act(() => {
      result.current.reload();
    });

    await waitFor(() => {
      expect(result.current.blocks).toEqual(reloadedBlocks);
    });
  });

  it("stops listening for block-change notifications after unmount", async () => {
    loadBlocksMock.mockResolvedValueOnce([createBlock()]);

    const { unmount } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(loadBlocksMock).toHaveBeenCalledTimes(1);
    });

    unmount();

    act(() => {
      notifyBlocksChanged();
    });

    expect(loadBlocksMock).toHaveBeenCalledTimes(1);
  });

  it("reloads from block-change notifications and ignores stale reloads", async () => {
    const initialBlocks = [createBlock({ id: "block-1", title: "Original" })];
    const staleReload = createDeferredPromise<Block[]>();
    const freshReloadBlocks = [createBlock({ id: "block-2", title: "Edited" })];

    loadBlocksMock
      .mockResolvedValueOnce(initialBlocks)
      .mockImplementationOnce(() => staleReload.promise)
      .mockResolvedValueOnce(freshReloadBlocks);

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.blocks).toEqual(initialBlocks);

    act(() => {
      notifyBlocksChanged();
      notifyBlocksChanged();
    });

    await waitFor(() => {
      expect(result.current.blocks).toEqual(freshReloadBlocks);
    });

    await act(async () => {
      staleReload.resolve([createBlock({ id: "block-stale", title: "Stale" })]);
    });

    expect(result.current.blocks).toEqual(freshReloadBlocks);
  });

  it("does not reload itself after saveBlock emits a change signal", async () => {
    const existingBlock = createBlock({ title: "Original Planning" });
    const editedBlock = createBlock({ title: "Edited Planning" });

    loadBlocksMock
      .mockResolvedValueOnce([existingBlock])
      .mockResolvedValueOnce([existingBlock])
      .mockResolvedValueOnce([existingBlock]);
    saveBlocksMock.mockResolvedValueOnce();
    scheduleNotificationMock
      .mockResolvedValueOnce(createNotificationResult("T15", "notif-t15"))
      .mockResolvedValueOnce(createNotificationResult("T5", "notif-t5"))
      .mockResolvedValueOnce(createNotificationResult("T0", "notif-t0"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.saveBlock(editedBlock);
    });

    expect(loadBlocksMock).toHaveBeenCalledTimes(2);
    expect(result.current.blocks).toEqual([
      expect.objectContaining({
        title: "Edited Planning",
      }),
    ]);
  });

  it("does not reload itself after deleteBlock emits a change signal", async () => {
    const existingBlock = createBlock({
      notificationIds: ["old-1"],
    });

    loadBlocksMock.mockResolvedValueOnce([existingBlock]).mockResolvedValueOnce([existingBlock]);
    saveBlocksMock.mockResolvedValueOnce();
    cancelNotificationsMock.mockResolvedValueOnce();

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.deleteBlock(existingBlock.id);
    });

    expect(loadBlocksMock).toHaveBeenCalledTimes(2);
    expect(result.current.blocks).toEqual([]);
  });

  it("surfaces load failures and clears the loading state", async () => {
    const loadError = new Error("load failed");
    loadBlocksMock.mockRejectedValueOnce(loadError);

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.blocks).toEqual([]);
    expect(result.current.error).toBe(loadError);
  });

  it("saves a new block, schedules future notifications, and persists returned ids", async () => {
    const newBlock = createBlock({ id: "block-9" });

    loadBlocksMock.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    saveBlocksMock.mockResolvedValueOnce();
    scheduleNotificationMock
      .mockResolvedValueOnce(createNotificationResult("T15", "notif-t15"))
      .mockResolvedValueOnce(createNotificationResult("T5", "notif-t5"))
      .mockResolvedValueOnce(createNotificationResult("T0", "notif-t0"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let saveResult: { schedulingError: boolean } | undefined;

    await act(async () => {
      saveResult = await result.current.saveBlock(newBlock);
    });

    expect(cancelNotificationsMock).not.toHaveBeenCalled();
    expect(scheduleNotificationMock).toHaveBeenCalledTimes(3);
    expect(scheduleNotificationMock.mock.calls.map(([request]) => request.step)).toEqual([
      "T15",
      "T5",
      "T0",
    ]);
    expect(saveBlocksMock).toHaveBeenCalledWith([
      expect.objectContaining({
        id: "block-9",
        notificationIds: ["notif-t15", "notif-t5", "notif-t0"],
      }),
    ]);
    expect(result.current.blocks).toEqual([
      expect.objectContaining({
        id: "block-9",
        notificationIds: ["notif-t15", "notif-t5", "notif-t0"],
      }),
    ]);
    expect(saveResult).toEqual({ schedulingError: false });
  });

  it("replaces prior notifications before scheduling replacements for an edited block", async () => {
    const existingBlock = createBlock({
      notificationIds: ["old-1", "old-2"],
    });
    const editedBlock = createBlock({
      title: "Architectural Planning Revised",
    });

    loadBlocksMock.mockResolvedValueOnce([existingBlock]).mockResolvedValueOnce([existingBlock]);
    saveBlocksMock.mockResolvedValueOnce();
    cancelNotificationsMock.mockResolvedValueOnce();
    scheduleNotificationMock
      .mockResolvedValueOnce(createNotificationResult("T15", "new-t15"))
      .mockResolvedValueOnce(createNotificationResult("T5", "new-t5"))
      .mockResolvedValueOnce(createNotificationResult("T0", "new-t0"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.saveBlock(editedBlock);
    });

    expect(cancelNotificationsMock).toHaveBeenCalledWith(["old-1", "old-2"]);
    expect(saveBlocksMock).toHaveBeenCalledWith([
      expect.objectContaining({
        title: "Architectural Planning Revised",
        notificationIds: ["new-t15", "new-t5", "new-t0"],
      }),
    ]);
    expect(cancelNotificationsMock.mock.invocationCallOrder[0]).toBeLessThan(
      scheduleNotificationMock.mock.invocationCallOrder[0],
    );
    expect(
      scheduleNotificationMock.mock.invocationCallOrder[
        scheduleNotificationMock.mock.invocationCallOrder.length - 1
      ],
    ).toBeLessThan(saveBlocksMock.mock.invocationCallOrder[0]);
  });

  it("skips disabled and already-past runway steps when saving", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 9, 58, 0, 0));
    const block = createBlock({
      runwayConfig: {
        t15: { enabled: true, soundId: "gentle-rain" },
        t5: { enabled: false, soundId: "soft-chime" },
        t0: { enabled: true, soundId: "zen-garden" },
      },
    });

    loadBlocksMock.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    saveBlocksMock.mockResolvedValueOnce();
    scheduleNotificationMock.mockResolvedValueOnce(createNotificationResult("T0", "only-t0"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.saveBlock(block);
    });

    expect(scheduleNotificationMock).toHaveBeenCalledTimes(1);
    expect(scheduleNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        step: "T0",
      }),
    );
    expect(saveBlocksMock).toHaveBeenCalledWith([
      expect.objectContaining({
        notificationIds: ["only-t0"],
      }),
    ]);
  });

  it("persists the block even when scheduling partially fails", async () => {
    const block = createBlock({ id: "block-failure" });

    loadBlocksMock.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    saveBlocksMock.mockResolvedValueOnce();
    scheduleNotificationMock
      .mockResolvedValueOnce(createNotificationResult("T15", "notif-t15"))
      .mockResolvedValueOnce(
        createNotificationResult("T5", "block-failure-T5", false, "SCHEDULE_FAILED"),
      )
      .mockResolvedValueOnce(createNotificationResult("T0", "notif-t0"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let saveResult: { schedulingError: boolean } | undefined;

    await act(async () => {
      saveResult = await result.current.saveBlock(block);
    });

    expect(saveBlocksMock).toHaveBeenCalledWith([
      expect.objectContaining({
        id: "block-failure",
        notificationIds: ["notif-t15", "notif-t0"],
      }),
    ]);
    expect(saveResult).toEqual({ schedulingError: true });
  });

  it("continues saving when notification cancellation fails", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const existingBlock = createBlock({
      notificationIds: ["old-1"],
    });
    const editedBlock = createBlock({
      title: "Edited after cancellation failure",
    });

    loadBlocksMock.mockResolvedValueOnce([existingBlock]).mockResolvedValueOnce([existingBlock]);
    saveBlocksMock.mockResolvedValueOnce();
    cancelNotificationsMock.mockRejectedValueOnce(new Error("cancel failed"));
    scheduleNotificationMock
      .mockResolvedValueOnce(createNotificationResult("T15", "notif-t15"))
      .mockResolvedValueOnce(createNotificationResult("T5", "notif-t5"))
      .mockResolvedValueOnce(createNotificationResult("T0", "notif-t0"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.saveBlock(editedBlock);
    });

    expect(warnSpy).toHaveBeenCalledWith(
      "Failed to cancel notifications for block",
      "block-1",
      expect.any(Error),
    );
    expect(saveBlocksMock).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("persists a block with no future recurrence window without scheduling notifications", async () => {
    const block = createBlock({
      id: "block-no-occurrence",
      recurrence: [],
    });

    loadBlocksMock.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    saveBlocksMock.mockResolvedValueOnce();

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let saveResult: { schedulingError: boolean } | undefined;

    await act(async () => {
      saveResult = await result.current.saveBlock(block);
    });

    expect(scheduleNotificationMock).not.toHaveBeenCalled();
    expect(saveBlocksMock).toHaveBeenCalledWith([
      expect.objectContaining({
        id: "block-no-occurrence",
        notificationIds: [],
      }),
    ]);
    expect(saveResult).toEqual({ schedulingError: false });
  });

  it("deletes a block and continues even if cancellation fails", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const existingBlock = createBlock({
      notificationIds: ["old-1", "old-2"],
    });

    loadBlocksMock.mockResolvedValueOnce([existingBlock]).mockResolvedValueOnce([existingBlock]);
    saveBlocksMock.mockResolvedValueOnce();
    cancelNotificationsMock.mockRejectedValueOnce(new Error("cancel failed"));

    const { result } = renderHook(() => useBlocks());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.deleteBlock(existingBlock.id);
    });

    expect(cancelNotificationsMock).toHaveBeenCalledWith(["old-1", "old-2"]);
    expect(saveBlocksMock).toHaveBeenCalledWith([]);
    expect(result.current.blocks).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith(
      "Failed to cancel notifications for block",
      "block-1",
      expect.any(Error),
    );
    warnSpy.mockRestore();
  });
});
