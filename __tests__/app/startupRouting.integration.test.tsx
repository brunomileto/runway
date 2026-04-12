import type React from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { renderRouter, screen, waitFor, type MockContextConfig } from "expo-router/testing-library";

import NotificationsDisabledScreen from "../../app/notifications-disabled";
import OnboardingScreen from "../../app/onboarding";
import TabsLayout, { unstable_settings as tabsUnstableSettings } from "../../app/(tabs)/_layout";
import BlocksScreen from "../../app/(tabs)/blocks";
import IndexScreen from "../../app/index";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";
import * as notificationService from "../../src/notifications/notificationService";
import * as settingsStorage from "../../src/storage/settingsStorage";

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

jest.mock("../../src/storage/settingsStorage", () => {
  const actual = jest.requireActual("../../src/storage/settingsStorage");

  return {
    __esModule: true,
    ...actual,
    loadSettings: jest.fn(),
    saveSettings: jest.fn(),
  };
});

jest.mock("../../src/notifications/notificationService", () => ({
  __esModule: true,
  checkPermission: jest.fn(),
  requestPermission: jest.fn(),
  scheduleNotification: jest.fn(),
  cancelNotifications: jest.fn(),
}));

const loadSettingsMock = jest.mocked(settingsStorage.loadSettings);
const checkPermissionMock = jest.mocked(notificationService.checkPermission);

function TestRootLayout(): React.JSX.Element {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function createTask2RouterContext(): MockContextConfig {
  return {
    _layout: TestRootLayout,
    index: IndexScreen,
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

function setPlatformVersion(version: string | number): void {
  Object.defineProperty(Platform, "Version", {
    configurable: true,
    value: version,
  });
}

describe("startup routing integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatformVersion(26);
  });

  it("routes first launch to onboarding before entering any permission-based post-onboarding state", async () => {
    loadSettingsMock.mockResolvedValue({
      onboardingComplete: false,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });
    checkPermissionMock.mockResolvedValue("granted");

    renderRouter(createTask2RouterContext(), { initialUrl: "/" });

    await waitFor(() => {
      expect(screen.getByText("Welcome to Runway")).toBeTruthy();
    });
  });

  it("routes returning denied users into the degraded mode screen", async () => {
    loadSettingsMock.mockResolvedValue({
      onboardingComplete: true,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });
    checkPermissionMock.mockResolvedValue("denied");

    renderRouter(createTask2RouterContext(), { initialUrl: "/" });

    await waitFor(() => {
      expect(screen.getByText("Reminders Paused")).toBeTruthy();
    });
  });

  it("routes returning allowed users into the tab shell with the four task-2 tabs", async () => {
    loadSettingsMock.mockResolvedValue({
      onboardingComplete: true,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });
    checkPermissionMock.mockResolvedValue("granted");

    renderRouter(createTask2RouterContext(), { initialUrl: "/" });

    await waitFor(() => {
      expect(screen.getAllByText("Now").length).toBeGreaterThan(0);
      expect(screen.getByText("Blocks")).toBeTruthy();
      expect(screen.getByText("Weekly")).toBeTruthy();
      expect(screen.getByText("Sounds")).toBeTruthy();
    });
  });
});
