import { act, render, screen } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import type { Block } from "../../src/domain/types";
import NowScreen from "../../app/(tabs)/now";
import * as todaySchedule from "../../src/hooks/useTodaySchedule";

jest.mock("@expo/vector-icons", () => {
  const { Text } = require("react-native");

  return {
    __esModule: true,
    MaterialIcons: ({ name }: { name: string }) => <Text>{name}</Text>,
  };
});

jest.mock("react-native-svg", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    default: View,
    Circle: View,
  };
});

jest.mock("../../src/hooks/useTodaySchedule", () => ({
  __esModule: true,
  useTodaySchedule: jest.fn(),
}));

const useTodayScheduleMock = jest.mocked(todaySchedule.useTodaySchedule);

function createBlock(overrides: Partial<Block> = {}): Block {
  return {
    id: "block-1",
    title: "Deep Synthesis",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:30",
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

function renderNowScreen(): void {
  render(
    <SafeAreaInsetsContext.Provider value={{ top: 12, right: 0, bottom: 16, left: 0 }}>
      <NowScreen />
    </SafeAreaInsetsContext.Provider>,
  );
}

describe("NowScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 3, 13, 10, 5, 0, 0));
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("renders the active and next block content from schedule data", () => {
    useTodayScheduleMock.mockReturnValue({
      activeBlock: {
        block: createBlock(),
        occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
      },
      nextBlock: {
        block: createBlock({
          id: "block-2",
          title: "Sensory Calibration",
          startTime: "11:00",
          endTime: "11:15",
        }),
        occurrenceDate: new Date(2026, 3, 13, 11, 0, 0, 0),
        minutesUntil: 55,
      },
      currentTime: new Date(2026, 3, 13, 10, 5, 0, 0),
      loading: false,
      error: null,
    });

    renderNowScreen();

    expect(screen.getByText("RUNWAY")).toBeTruthy();
    expect(screen.getByText("Current Session Flow")).toBeTruthy();
    expect(screen.getByText("Deep Synthesis")).toBeTruthy();
    expect(screen.getByText("25:00")).toBeTruthy();
    expect(screen.getByText("Minutes Remaining")).toBeTruthy();
    expect(screen.getByText("T-15 Transition Cue")).toBeTruthy();
    expect(screen.getByText("T-5 Mindful Shift")).toBeTruthy();
    expect(screen.getByText("T-0 Flow State")).toBeTruthy();
    expect(screen.getByText("Coming Up Next")).toBeTruthy();
    expect(screen.getByText("Sensory Calibration")).toBeTruthy();
    expect(screen.getByText("15m")).toBeTruthy();
    expect(screen.getByText("Sensory Calibration. Starting at 11:00.")).toBeTruthy();
  });

  it("does not show the empty next-block copy while the schedule is still loading", () => {
    useTodayScheduleMock.mockReturnValue({
      activeBlock: null,
      nextBlock: null,
      currentTime: new Date(2026, 3, 13, 10, 5, 0, 0),
      loading: true,
      error: null,
    });

    renderNowScreen();

    expect(screen.queryByText("Nothing scheduled today.")).toBeNull();
    expect(screen.getByText("--:--")).toBeTruthy();
  });

  it("shows the authored empty-state copy once loading completes with no blocks", () => {
    useTodayScheduleMock.mockReturnValue({
      activeBlock: null,
      nextBlock: null,
      currentTime: new Date(2026, 3, 13, 10, 5, 0, 0),
      loading: false,
      error: null,
    });

    renderNowScreen();

    expect(screen.getByText("No active block")).toBeTruthy();
    expect(screen.getByText("Your next block starts soon.")).toBeTruthy();
    expect(screen.getByText("Nothing scheduled today.")).toBeTruthy();
  });

  it("uses the schedule clock for countdown rendering at a block-start boundary", () => {
    jest.setSystemTime(new Date(2026, 3, 13, 8, 59, 30, 0));
    useTodayScheduleMock.mockReturnValue({
      activeBlock: {
        block: createBlock({
          endTime: "10:00",
        }),
        occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
      },
      nextBlock: null,
      currentTime: new Date(2026, 3, 13, 9, 0, 0, 0),
      loading: false,
      error: null,
    });

    renderNowScreen();

    expect(screen.getByText("60:00")).toBeTruthy();
    expect(screen.getByText("T-15 Transition Cue")).toBeTruthy();
    expect(screen.getByText("T-5 Mindful Shift")).toBeTruthy();
    expect(screen.getByText("T-0 Flow State")).toBeTruthy();
  });

  it("catches the countdown up to wall-clock time after a delayed timer tick", () => {
    useTodayScheduleMock.mockReturnValue({
      activeBlock: {
        block: createBlock(),
        occurrenceDate: new Date(2026, 3, 13, 9, 0, 0, 0),
      },
      nextBlock: null,
      currentTime: new Date(2026, 3, 13, 10, 5, 0, 0),
      loading: false,
      error: null,
    });

    renderNowScreen();

    expect(screen.getByText("25:00")).toBeTruthy();

    act(() => {
      jest.setSystemTime(new Date(2026, 3, 13, 10, 10, 0, 0));
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText("19:59")).toBeTruthy();
  });
});
