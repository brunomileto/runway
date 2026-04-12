import type React from "react";
import { Stack } from "expo-router";
import {
  renderRouter,
  screen,
  userEvent,
  waitFor,
  type MockContextConfig,
} from "expo-router/testing-library";

import NotificationsDisabledScreen from "../../app/notifications-disabled";
import TabsLayout, { unstable_settings as tabsUnstableSettings } from "../../app/(tabs)/_layout";
import BlocksScreen from "../../app/(tabs)/blocks";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";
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
    const { View } = require("react-native");

    return <View>{children}</View>;
  },
}));

jest.mock("expo-linear-gradient", () => ({
  __esModule: true,
  LinearGradient: ({ children }: { children?: React.ReactNode }) => {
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

function TestRootLayout(): React.JSX.Element {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function createTask2RouterContext(): MockContextConfig {
  return {
    _layout: TestRootLayout,
    "notifications-disabled": NotificationsDisabledScreen,
    "(tabs)/_layout": {
      default: TabsLayout,
      unstable_settings: tabsUnstableSettings,
    },
    "(tabs)/now": NowScreen,
    "(tabs)/blocks": BlocksScreen,
    "(tabs)/weekly": WeeklyScreen,
    "(tabs)/sounds": SoundsScreen,
  };
}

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

    renderRouter(createTask2RouterContext(), { initialUrl: "/notifications-disabled" });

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

    renderRouter(createTask2RouterContext(), { initialUrl: "/notifications-disabled" });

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
