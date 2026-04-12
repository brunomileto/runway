import React from "react";
import { View } from "react-native";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import OnboardingScreen from "../../app/onboarding";
import * as useNotificationPermissionModule from "../../src/hooks/useNotificationPermission";
import * as useSettingsModule from "../../src/hooks/useSettings";

const mockRouterReplace = jest.fn();

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    replace: (...args: [string]) => mockRouterReplace(...args),
  },
}));

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: () => null,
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

function renderOnboarding(): void {
  render(<OnboardingScreen />);
}

function NarrowViewport({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <View style={{ width: 320, height: 568 }}>{children}</View>;
}

describe("OnboardingScreen", () => {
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
        defaultSoundProfileId: "sound-rain",
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      },
      saveSettings: mockSaveSettings,
    });
    mockRequestPermission.mockResolvedValue("granted");
    mockSaveSettings.mockResolvedValue();
  });

  it("requests permission, persists onboarding completion, and routes to tabs on grant", async () => {
    renderOnboarding();

    await act(async () => {
      fireEvent.press(screen.getByText("Allow & Begin"));
    });

    await waitFor(() => {
      expect(mockRequestPermission).toHaveBeenCalledTimes(1);
      expect(mockSaveSettings).toHaveBeenCalledWith({
        onboardingComplete: true,
        defaultSoundProfileId: "sound-rain",
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      });
      expect(mockRouterReplace).toHaveBeenCalledWith("/(tabs)");
    });
  });

  it("persists onboarding completion and routes to degraded mode on denial", async () => {
    mockRequestPermission.mockResolvedValueOnce("denied");

    renderOnboarding();

    await act(async () => {
      fireEvent.press(screen.getByText("Allow & Begin"));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith({
        onboardingComplete: true,
        defaultSoundProfileId: "sound-rain",
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      });
      expect(mockRouterReplace).toHaveBeenCalledWith("/notifications-disabled");
    });
  });

  it.each([
    {
      name: "permission status is loading",
      permissionStatus: "loading" as const,
      settingsLoading: false,
    },
    {
      name: "settings are still loading",
      permissionStatus: "undetermined" as const,
      settingsLoading: true,
    },
  ])("keeps the primary action inert while %s", async ({ permissionStatus, settingsLoading }) => {
    useNotificationPermissionMock.mockReturnValue({
      status: permissionStatus,
      requestPermission: mockRequestPermission,
    });
    useSettingsMock.mockReturnValue({
      loading: settingsLoading,
      error: null,
      settings: null,
      saveSettings: mockSaveSettings,
    });

    renderOnboarding();

    await act(async () => {
      fireEvent.press(screen.getByText("Allow & Begin"));
    });

    expect(mockRequestPermission).not.toHaveBeenCalled();
    expect(mockSaveSettings).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("preserves the onboarding messaging constraints", () => {
    renderOnboarding();

    expect(screen.getByText(/local notifications at T-15, T-5, and T-0/i)).toBeTruthy();
    expect(screen.getByText(/Silent Mode or your current Focus settings/i)).toBeTruthy();
    expect(screen.queryByText(/native alarm/i)).toBeNull();
    expect(screen.queryByText(/guaranteed/i)).toBeNull();
  });

  it("keeps the required content visible on a small viewport", () => {
    render(<OnboardingScreen />, {
      wrapper: NarrowViewport,
    });

    expect(screen.getByText("Welcome to Runway")).toBeTruthy();
    expect(screen.getByText(/staged cues during intentional transitions/i)).toBeTruthy();
    expect(screen.getByText("Allow & Begin")).toBeTruthy();
  });
});
