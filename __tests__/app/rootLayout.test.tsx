import React from "react";
import { render, screen } from "@testing-library/react-native";

import RootLayout from "../../app/_layout";

const mockRegisteredScreens: Array<{ name: string; options: { headerShown?: boolean } }> = [];
let mockStackScreenOptions: { headerShown?: boolean } | undefined;

jest.mock("expo-font", () => ({
  __esModule: true,
  useFonts: jest.fn(),
}));

jest.mock("@expo-google-fonts/manrope", () => ({
  __esModule: true,
  Manrope_300Light: "Manrope_300Light",
  Manrope_400Regular: "Manrope_400Regular",
  Manrope_500Medium: "Manrope_500Medium",
  Manrope_600SemiBold: "Manrope_600SemiBold",
}));

jest.mock("@expo-google-fonts/noto-serif", () => ({
  __esModule: true,
  NotoSerif_400Regular: "NotoSerif_400Regular",
  NotoSerif_700Bold: "NotoSerif_700Bold",
}));

jest.mock("react-native-safe-area-context", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    __esModule: true,
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => (
      <View testID="safe-area-provider">{children}</View>
    ),
  };
});

jest.mock("expo-router", () => {
  const React = require("react");
  const { View } = require("react-native");

  function Stack({
    children,
    screenOptions,
  }: {
    children: React.ReactNode;
    screenOptions?: { headerShown?: boolean };
  }): React.JSX.Element {
    mockStackScreenOptions = screenOptions;

    return <View testID="root-stack">{children}</View>;
  }

  Stack.Screen = ({
    name,
    options,
  }: {
    name: string;
    options: { headerShown?: boolean };
  }): null => {
    mockRegisteredScreens.push({ name, options });

    return null;
  };

  return {
    __esModule: true,
    Stack,
  };
});

const useFontsMock = jest.requireMock("expo-font").useFonts as jest.Mock;

describe("RootLayout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRegisteredScreens.length = 0;
    mockStackScreenOptions = undefined;
  });

  it("returns null while fonts are still loading", () => {
    useFontsMock.mockReturnValueOnce([false]);

    const { toJSON } = render(<RootLayout />);

    expect(toJSON()).toBeNull();
  });

  it("registers the required task-2 routes inside the safe-area provider once fonts load", () => {
    useFontsMock.mockReturnValueOnce([true]);

    render(<RootLayout />);

    expect(screen.getByTestId("safe-area-provider")).toBeTruthy();
    expect(screen.getByTestId("root-stack")).toBeTruthy();
    expect(mockStackScreenOptions).toEqual({ headerShown: false });
    expect(mockRegisteredScreens).toEqual([
      { name: "index", options: { headerShown: false } },
      { name: "onboarding", options: { headerShown: false } },
      { name: "notifications-disabled", options: { headerShown: false } },
      { name: "unsupported-device", options: { headerShown: false } },
      { name: "(tabs)", options: { headerShown: false } },
      { name: "block/[id]", options: { headerShown: false } },
    ]);
  });
});
