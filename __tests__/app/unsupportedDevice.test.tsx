import React from "react";
import { Platform, View } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";

import UnsupportedDeviceScreen from "../../app/unsupported-device";

const mockRouterBack = jest.fn();

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    back: mockRouterBack,
  },
}));

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  Ionicons: () => null,
  MaterialIcons: () => null,
}));

jest.mock("expo-blur", () => ({
  __esModule: true,
  BlurView: ({ children }: { children?: React.ReactNode }) => {
    const React = require("react");
    const { View } = require("react-native");

    return <View>{children}</View>;
  },
}));

jest.mock("expo-linear-gradient", () => ({
  __esModule: true,
  LinearGradient: ({ children }: { children?: React.ReactNode }) => {
    const React = require("react");
    const { View } = require("react-native");

    return <View>{children}</View>;
  },
}));

jest.mock("react-native-safe-area-context", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    __esModule: true,
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

function setPlatformVersion(version: string | number): void {
  Object.defineProperty(Platform, "Version", {
    configurable: true,
    value: version,
  });
}

function NarrowViewport({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <View style={{ width: 320, height: 568 }}>{children}</View>;
}

describe("UnsupportedDeviceScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatformVersion("25.4.1");
  });

  it("shows the current iOS version and keeps Learn More inert in V1", () => {
    render(<UnsupportedDeviceScreen />);

    expect(screen.getByText("iPhone • iOS 25.4.1")).toBeTruthy();

    fireEvent.press(screen.getByText("Learn More"));

    expect(mockRouterBack).not.toHaveBeenCalled();
  });

  it("keeps the required headline, explanation, and primary action visible on a small viewport", () => {
    render(<UnsupportedDeviceScreen />, {
      wrapper: NarrowViewport,
    });

    expect(screen.getByText("iOS Update Required")).toBeTruthy();
    expect(screen.getByText(/iOS 26 or later/i)).toBeTruthy();
    expect(screen.getByText("Learn More")).toBeTruthy();
  });
});
