import { act, render, screen, waitFor } from "@testing-library/react-native";
import { View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import type { Block } from "../../src/domain/types";
import NowScreen from "../../app/(tabs)/now";
import * as blocksStorage from "../../src/storage/blocksStorage";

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

function renderNowScreen(width?: number): void {
  const content = (
    <SafeAreaInsetsContext.Provider value={{ top: 12, right: 0, bottom: 16, left: 0 }}>
      <NowScreen />
    </SafeAreaInsetsContext.Provider>
  );

  render(width === undefined ? content : <View style={{ width }}>{content}</View>);
}

describe("NowScreen integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("loads the current and next block from storage and renders the authored schedule sections", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 10, 5, 0, 0));
    loadBlocksMock.mockResolvedValueOnce([
      createBlock(),
      createBlock({
        id: "block-2",
        title: "Sensory Calibration",
        startTime: "11:00",
        endTime: "11:15",
      }),
    ]);

    renderNowScreen();

    await waitFor(() => {
      expect(screen.getByText("Deep Synthesis")).toBeTruthy();
    });

    expect(screen.getByText("RUNWAY")).toBeTruthy();
    expect(screen.getByText("Current Session Flow")).toBeTruthy();
    expect(screen.getByText("25:00")).toBeTruthy();
    expect(screen.getByText("Minutes Remaining")).toBeTruthy();
    expect(screen.getByText("T-15 Transition Cue")).toBeTruthy();
    expect(screen.getByText("T-5 Mindful Shift")).toBeTruthy();
    expect(screen.getByText("T-0 Flow State")).toBeTruthy();
    expect(screen.getByText("Coming Up Next")).toBeTruthy();
    expect(screen.getByText("15m")).toBeTruthy();
    expect(screen.getByText("Sensory Calibration. Starting at 11:00.")).toBeTruthy();
  });

  it("updates the countdown and runway badge state as time advances", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 10, 14, 30, 0));
    loadBlocksMock.mockResolvedValueOnce([
      createBlock({
        endTime: "10:30",
      }),
    ]);

    renderNowScreen();

    await waitFor(() => {
      expect(screen.getByText("15:30")).toBeTruthy();
    });

    expect(screen.getByText("adjust")).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(31000);
    });

    await waitFor(() => {
      expect(screen.getByText("14:59")).toBeTruthy();
    });

    expect(screen.getByText("check-circle")).toBeTruthy();
  });

  it("stays readable in a narrow viewport with active and upcoming data present", async () => {
    jest.setSystemTime(new Date(2026, 3, 13, 10, 5, 0, 0));
    loadBlocksMock.mockResolvedValueOnce([
      createBlock(),
      createBlock({
        id: "block-2",
        title: "Sensory Calibration",
        startTime: "11:00",
        endTime: "11:15",
      }),
    ]);

    renderNowScreen(320);

    await waitFor(() => {
      expect(screen.getByText("Coming Up Next")).toBeTruthy();
    });

    expect(screen.getByText("RUNWAY")).toBeTruthy();
    expect(screen.getByText("Current Session Flow")).toBeTruthy();
    expect(screen.getByText("Deep Synthesis")).toBeTruthy();
    expect(screen.getByText("Coming Up Next")).toBeTruthy();
    expect(screen.getByText("Sensory Calibration")).toBeTruthy();
  });
});
