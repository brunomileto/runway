import { fireEvent, render, screen } from "@testing-library/react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

const mockNavigate = jest.fn();

jest.mock("expo-blur", () => {
  return {
    BlurView: "BlurView",
  };
});

jest.mock("expo-router", () => ({
  router: {
    navigate: mockNavigate,
  },
}));

jest.mock("@expo/vector-icons", () => {
  return {
    MaterialIcons: "MaterialIcons",
  };
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({
    bottom: 8,
  }),
}));

// Import after mocks so the component receives the mocked Expo runtime.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { RunwayTabBar } =
  require("../src/components/RunwayTabBar") as typeof import("../src/components/RunwayTabBar");

function createProps(index: number): BottomTabBarProps {
  return {
    state: {
      index,
      key: "tab-state",
      routeNames: ["now", "blocks", "weekly", "sounds"],
      routes: [
        { key: "now-key", name: "now" },
        { key: "blocks-key", name: "blocks" },
        { key: "weekly-key", name: "weekly" },
        { key: "sounds-key", name: "sounds" },
      ],
      stale: false,
      type: "tab",
      history: [],
      preloadedRouteKeys: [],
    },
    descriptors: {} as BottomTabBarProps["descriptors"],
    navigation: {} as BottomTabBarProps["navigation"],
    insets: {
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
  };
}

describe("RunwayTabBar", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it("renders all tabs and navigates when pressed", () => {
    render(<RunwayTabBar {...createProps(1)} />);

    expect(screen.getByText("Now")).toBeTruthy();
    expect(screen.getByText("Blocks")).toBeTruthy();
    expect(screen.getByText("Weekly")).toBeTruthy();
    expect(screen.getByText("Sounds")).toBeTruthy();

    fireEvent.press(screen.getByText("Sounds"));

    expect(mockNavigate).toHaveBeenCalledWith("/(tabs)/sounds");
  });
});
