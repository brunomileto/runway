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
import OnboardingScreen from "../../app/onboarding";
import TabsLayout, { unstable_settings as tabsUnstableSettings } from "../../app/(tabs)/_layout";
import BlocksScreen from "../../app/(tabs)/blocks";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";
import * as useNotificationPermissionModule from "../../src/hooks/useNotificationPermission";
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

jest.mock("../../src/hooks/useNotificationPermission", () => ({
  __esModule: true,
  useNotificationPermission: jest.fn(),
}));

jest.mock("../../src/hooks/useSettings", () => ({
  __esModule: true,
  useSettings: jest.fn(),
}));

const useNotificationPermissionMock = jest.mocked(
  useNotificationPermissionModule.useNotificationPermission,
);
const useSettingsMock = jest.mocked(useSettingsModule.useSettings);

const mockRequestPermission = jest.fn<Promise<"granted" | "denied">, []>();
const mockSaveSettings = jest.fn<Promise<void>, [unknown]>();

function TestRootLayout(): React.JSX.Element {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function createTask2RouterContext(): MockContextConfig {
  return {
    _layout: TestRootLayout,
    onboarding: OnboardingScreen,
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

describe("onboarding integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useNotificationPermissionMock.mockReturnValue({
      status: "undetermined",
      requestPermission: mockRequestPermission,
    });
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
    mockSaveSettings.mockResolvedValue();
  });

  it("lands in the main app shell after a granted onboarding CTA", async () => {
    mockRequestPermission.mockResolvedValueOnce("granted");

    renderRouter(createTask2RouterContext(), { initialUrl: "/onboarding" });

    await userEvent.press(screen.getByText("Allow & Begin"));

    await waitFor(() => {
      expect(screen.getAllByText("Now").length).toBeGreaterThan(0);
      expect(screen.getByText("Blocks")).toBeTruthy();
      expect(screen.getByText("Weekly")).toBeTruthy();
      expect(screen.getByText("Sounds")).toBeTruthy();
    });
  });

  it("lands in degraded mode after a denied onboarding CTA", async () => {
    mockRequestPermission.mockResolvedValueOnce("denied");

    renderRouter(createTask2RouterContext(), { initialUrl: "/onboarding" });

    await userEvent.press(screen.getByText("Allow & Begin"));

    await waitFor(() => {
      expect(screen.getByText("Reminders Paused")).toBeTruthy();
    });
  });
});
