import type React from "react";
import { render } from "@testing-library/react-native";

import TabsLayout, { unstable_settings } from "../../app/(tabs)/_layout";

const mockTabScreens: Array<{ name: string; options: { title: string } }> = [];
let mockTabsScreenOptions:
  | {
      tabBarActiveTintColor?: string;
      tabBarInactiveTintColor?: string;
      tabBarLabelStyle?: Record<string, unknown>;
      tabBarStyle?: Record<string, unknown>;
      tabBarBackground?: () => React.JSX.Element;
      headerShown?: boolean;
    }
  | undefined;

jest.mock("expo-blur", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    BlurView: ({ children }: { children?: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  Ionicons: () => null,
  MaterialIcons: () => null,
}));

jest.mock("react-native-safe-area-context", () => ({
  __esModule: true,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 14, left: 0 }),
}));

jest.mock("expo-router", () => {
  const { View } = require("react-native");

  function Tabs({
    children,
    screenOptions,
  }: {
    children: React.ReactNode;
    screenOptions?: typeof mockTabsScreenOptions;
  }): React.JSX.Element {
    mockTabsScreenOptions = screenOptions;

    return <View testID="tabs-layout">{children}</View>;
  }

  Tabs.Screen = ({ name, options }: { name: string; options: { title: string } }): null => {
    mockTabScreens.push({ name, options });

    return null;
  };

  return {
    __esModule: true,
    Tabs,
  };
});

describe("TabsLayout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTabScreens.length = 0;
    mockTabsScreenOptions = undefined;
  });

  it("registers the four task-2 tabs in order with shell styling hooks", () => {
    render(<TabsLayout />);

    expect(unstable_settings).toEqual({
      initialRouteName: "now",
    });
    expect(mockTabScreens).toMatchObject([
      { name: "now", options: { title: "Now" } },
      { name: "blocks", options: { title: "Blocks" } },
      { name: "weekly", options: { title: "Weekly" } },
      { name: "sounds", options: { title: "Sounds" } },
    ]);
    expect(mockTabsScreenOptions).toMatchObject({
      headerShown: false,
      tabBarActiveTintColor: "#7FA8FF",
      tabBarInactiveTintColor: "rgba(167, 171, 179, 0.4)",
      tabBarLabelStyle: {
        fontFamily: "Manrope_500Medium",
        fontSize: 10,
        letterSpacing: 2,
        textTransform: "uppercase",
      },
    });
    expect(mockTabsScreenOptions?.tabBarBackground).toBeDefined();
    expect(mockTabsScreenOptions?.tabBarStyle).toMatchObject({
      height: 94,
      paddingBottom: 14,
      paddingHorizontal: 16,
      paddingTop: 12,
    });
  });
});
