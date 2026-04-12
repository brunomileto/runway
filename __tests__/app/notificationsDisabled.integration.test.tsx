import React from "react";
import { renderRouter, screen, userEvent, waitFor } from "expo-router/testing-library";

import * as useSettingsModule from "../../src/hooks/useSettings";

jest.mock("expo-font", () => ({
  __esModule: true,
  useFonts: () => [true],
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

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("../../src/hooks/useSettings", () => ({
  __esModule: true,
  useSettings: jest.fn(),
}));

const useSettingsMock = jest.mocked(useSettingsModule.useSettings);
const mockSaveSettings = jest.fn<Promise<void>, [unknown]>();

describe("notifications-disabled integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSaveSettings.mockResolvedValue();
  });

  it("lands in the tab shell when Maybe Later is pressed after onboarding is already complete", async () => {
    useSettingsMock.mockReturnValue({
      loading: false,
      error: null,
      settings: {
        onboardingComplete: true,
        defaultSoundProfileId: null,
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      },
      saveSettings: mockSaveSettings,
    });

    renderRouter("./app", { initialUrl: "/notifications-disabled" });

    await userEvent.press(screen.getByText("Maybe Later"));

    await waitFor(() => {
      expect(screen.getAllByText("Now").length).toBeGreaterThan(0);
      expect(screen.getByText("Blocks")).toBeTruthy();
      expect(screen.getByText("Weekly")).toBeTruthy();
      expect(screen.getByText("Sounds")).toBeTruthy();
    });
  });

  it("persists completion and lands in the tab shell when Maybe Later is pressed before onboarding is complete", async () => {
    useSettingsMock.mockReturnValue({
      loading: false,
      error: null,
      settings: {
        onboardingComplete: false,
        defaultSoundProfileId: null,
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      },
      saveSettings: mockSaveSettings,
    });

    renderRouter("./app", { initialUrl: "/notifications-disabled" });

    await userEvent.press(screen.getByText("Maybe Later"));

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith({
        onboardingComplete: true,
        defaultSoundProfileId: null,
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      });
      expect(screen.getAllByText("Now").length).toBeGreaterThan(0);
    });
  });
});
