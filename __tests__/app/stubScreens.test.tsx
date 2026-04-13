import { render, screen } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import BlocksScreen from "../../app/(tabs)/blocks";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";
import * as todaySchedule from "../../src/hooks/useTodaySchedule";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name }: { name: string }) => name,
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

const useTodayScheduleMock = jest.mocked(todaySchedule.useTodaySchedule);

describe("tab surfaces", () => {
  it.each([
    ["Blocks", BlocksScreen],
    ["Weekly", WeeklyScreen],
    ["Sounds", SoundsScreen],
  ])("renders the %s placeholder label on the stub surface", (_label, ScreenComponent) => {
    render(<ScreenComponent />);

    expect(screen.getByText(_label)).toBeTruthy();
  });

  it("renders the authored Now tab surface instead of the old placeholder label", () => {
    useTodayScheduleMock.mockReturnValue({
      activeBlock: null,
      nextBlock: null,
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
