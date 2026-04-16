import { render, screen } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import BlocksScreen from "../../app/(tabs)/blocks";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";
import * as blocksHook from "../../src/hooks/useBlocks";
import * as todaySchedule from "../../src/hooks/useTodaySchedule";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name }: { name: string }) => name,
}));

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    LinearGradient: ({ children }: { children?: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    push: jest.fn(),
  },
  useRouter: () => jest.requireMock("expo-router").router,
}));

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

jest.mock("../../src/hooks/useBlocks", () => ({
  __esModule: true,
  useBlocks: jest.fn(),
}));

const useBlocksMock = jest.mocked(blocksHook.useBlocks);
const useTodayScheduleMock = jest.mocked(todaySchedule.useTodaySchedule);

describe("tab surfaces", () => {
  beforeEach(() => {
    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: null,
      saveBlock: jest.fn(),
      deleteBlock: jest.fn(),
      reload: jest.fn(),
    });
  });

  it.each([
    ["Weekly", WeeklyScreen],
    ["Sounds", SoundsScreen],
  ])("renders the %s placeholder label on the stub surface", (_label, ScreenComponent) => {
    render(<ScreenComponent />);

    expect(screen.getByText(_label)).toBeTruthy();
  });

  it("renders the authored Blocks tab surface instead of the old placeholder label", () => {
    render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 16, left: 0 }}>
        <BlocksScreen />
      </SafeAreaInsetsContext.Provider>,
    );

    expect(screen.getByText("Runway")).toBeTruthy();
    expect(screen.getByText("Blocks")).toBeTruthy();
    expect(
      screen.getByText(
        "Your curated mental environments for focused creation and gentle restoration.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("No blocks yet. Tap + to create your first block.")).toBeTruthy();
  });

  it("renders the authored Now tab surface instead of the old placeholder label", () => {
    useTodayScheduleMock.mockReturnValue({
      activeBlock: null,
      nextBlock: null,
      currentTime: new Date(2026, 3, 13, 10, 5, 0, 0),
      loading: false,
      error: null,
    });

    render(
      <SafeAreaInsetsContext.Provider value={{ top: 12, right: 0, bottom: 16, left: 0 }}>
        <NowScreen />
      </SafeAreaInsetsContext.Provider>,
    );

    expect(screen.getByText("RUNWAY")).toBeTruthy();
    expect(screen.getByText("Current Session Flow")).toBeTruthy();
    expect(screen.getByText("No active block")).toBeTruthy();
    expect(screen.getByText("Your next block starts soon.")).toBeTruthy();
    expect(screen.getByText("Nothing scheduled today.")).toBeTruthy();
    expect(screen.getByText("--:--")).toBeTruthy();
  });
});
