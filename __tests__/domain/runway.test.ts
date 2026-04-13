import type { Block } from "../../src/domain/types";
import {
  buildNotificationRequests,
  expandRecurrence,
  getActiveBlock,
  getNextBlock,
  getRunwayStepTimes,
} from "../../src/domain/runway";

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

describe("runway", () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  it("expands recurrence for valid ISO weekdays in chronological order", () => {
    const block = createBlock({
      recurrence: [1, 3, 5],
      startTime: "08:30",
    });

    expect(expandRecurrence(block, new Date(2026, 3, 13, 12, 0, 0, 0), 7)).toEqual([
      new Date(2026, 3, 13, 8, 30, 0, 0),
      new Date(2026, 3, 15, 8, 30, 0, 0),
      new Date(2026, 3, 17, 8, 30, 0, 0),
    ]);
  });

  it("derives runway step times from the occurrence end time", () => {
    const block = createBlock({
      startTime: "09:00",
      endTime: "10:30",
    });

    expect(getRunwayStepTimes(block, new Date(2026, 3, 13, 9, 0, 0, 0))).toEqual({
      T15: new Date(2026, 3, 13, 10, 15, 0, 0),
      T5: new Date(2026, 3, 13, 10, 25, 0, 0),
      T0: new Date(2026, 3, 13, 10, 30, 0, 0),
    });
  });

  it("ignores invalid recurrence weekdays and returns no occurrences for a non-positive window", () => {
    const block = createBlock({
      recurrence: [0, 1, 1, 8],
    });

    expect(expandRecurrence(block, new Date(2026, 3, 13, 12, 0, 0, 0), 7)).toEqual([
      new Date(2026, 3, 13, 9, 0, 0, 0),
    ]);
    expect(expandRecurrence(block, new Date(2026, 3, 13, 12, 0, 0, 0), 0)).toEqual([]);
    expect(expandRecurrence(block, new Date(2026, 3, 13, 12, 0, 0, 0), -3)).toEqual([]);
  });

  it("still derives runway step times correctly across midnight", () => {
    const block = createBlock({
      startTime: "23:30",
      endTime: "00:10",
    });

    expect(getRunwayStepTimes(block, new Date(2026, 3, 14, 23, 30, 0, 0))).toEqual({
      T15: new Date(2026, 3, 13, 23, 55, 0, 0),
      T5: new Date(2026, 3, 14, 0, 5, 0, 0),
      T0: new Date(2026, 3, 14, 0, 10, 0, 0),
    });
  });

  it("returns the earliest-starting active block and treats the end time as exclusive", () => {
    const earlyBlock = createBlock({
      id: "early",
      title: "Earlier Focus",
      startTime: "09:00",
      endTime: "10:00",
    });
    const lateBlock = createBlock({
      id: "late",
      title: "Later Focus",
      startTime: "09:30",
      endTime: "10:30",
    });

    expect(getActiveBlock([lateBlock, earlyBlock], new Date(2026, 3, 13, 9, 45, 0, 0))).toEqual({
      block: earlyBlock,
      occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
    });
    expect(getActiveBlock([earlyBlock], new Date(2026, 3, 13, 10, 0, 0, 0))).toBeNull();
  });

  it("treats the exact start time as active", () => {
    const block = createBlock({
      id: "start-boundary",
      title: "Start Boundary",
      startTime: "09:00",
      endTime: "10:00",
    });

    expect(getActiveBlock([block], new Date(2026, 3, 13, 9, 0, 0, 0))).toEqual({
      block,
      occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
    });
  });

  it("returns the earliest next block within the next 24 hours", () => {
    const imminentBlock = createBlock({
      id: "imminent",
      title: "Imminent Block",
      startTime: "10:20",
      endTime: "11:00",
    });
    const laterBlock = createBlock({
      id: "later",
      title: "Later Block",
      startTime: "15:00",
      endTime: "16:00",
    });

    expect(getNextBlock([laterBlock, imminentBlock], new Date(2026, 3, 13, 10, 0, 0, 0))).toEqual({
      block: imminentBlock,
      occurrenceDate: new Date(2026, 3, 13, 10, 20, 0, 0),
      minutesUntil: 20,
    });
  });

  it("includes only enabled future runway steps with authored copy", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 13, 8, 40, 0, 0));

    const block = createBlock({
      runwayConfig: {
        t15: { enabled: true, soundId: "sound-t15" },
        t5: { enabled: false, soundId: "sound-t5" },
        t0: { enabled: true, soundId: "sound-t0" },
      },
    });

    expect(buildNotificationRequests(block, new Date(2026, 3, 13, 9, 0, 0, 0))).toEqual([
      {
        blockId: "block-1",
        step: "T15",
        scheduledAt: new Date(2026, 3, 13, 9, 45, 0, 0).toISOString(),
        soundId: "sound-t15",
        title: "Transition in 15 minutes",
        body: "Deep Synthesis — time to start wrapping up.",
      },
      {
        blockId: "block-1",
        step: "T0",
        scheduledAt: new Date(2026, 3, 13, 10, 0, 0, 0).toISOString(),
        soundId: "sound-t0",
        title: "Time to shift",
        body: "Deep Synthesis — your runway is complete. Move now.",
      },
    ]);
  });

  it("builds requests only for enabled runway steps that are still in the future", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 13, 9, 50, 0, 0));

    const block = createBlock();

    expect(buildNotificationRequests(block, new Date(2026, 3, 13, 9, 0, 0, 0))).toEqual([
      {
        blockId: "block-1",
        step: "T5",
        scheduledAt: new Date(2026, 3, 13, 9, 55, 0, 0).toISOString(),
        soundId: "sound-t5",
        title: "5 minutes remaining",
        body: "Deep Synthesis — complete your current task.",
      },
      {
        blockId: "block-1",
        step: "T0",
        scheduledAt: new Date(2026, 3, 13, 10, 0, 0, 0).toISOString(),
        soundId: "sound-t0",
        title: "Time to shift",
        body: "Deep Synthesis — your runway is complete. Move now.",
      },
    ]);
  });
});
