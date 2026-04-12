import type React from "react";
import { Linking, View } from "react-native";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import NotificationsDisabledScreen from "../../app/notifications-disabled";
import type { AppSettings } from "../../src/domain/types";
import * as useSettingsModule from "../../src/hooks/useSettings";

const mockRouterBack = jest.fn();
const mockRouterReplace = jest.fn();

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    back: mockRouterBack,
    replace: (...args: [string]) => mockRouterReplace(...args),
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
    const { View } = require("react-native");

    return <View>{children}</View>;
  },
}));

jest.mock("react-native-safe-area-context", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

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

function NarrowViewport({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <View style={{ width: 320, height: 568 }}>{children}</View>;
}

describe("NotificationsDisabledScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Linking, "openURL").mockResolvedValue("app-settings:");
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
    mockSaveSettings.mockResolvedValue();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens iPhone settings when Go to Settings is pressed", async () => {
    render(<NotificationsDisabledScreen />);

    await act(async () => {
      fireEvent.press(screen.getByText("Go to Settings"));
    });

    expect(Linking.openURL).toHaveBeenCalledWith("app-settings:");
  });

  it("enters the main app shell immediately when onboarding is already complete", async () => {
    render(<NotificationsDisabledScreen />);

    await act(async () => {
      fireEvent.press(screen.getByText("Maybe Later"));
    });

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/now");
    });

    expect(mockSaveSettings).not.toHaveBeenCalled();
  });

  it("persists onboarding completion before entering the app shell when needed", async () => {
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

    render(<NotificationsDisabledScreen />);

    await act(async () => {
      fireEvent.press(screen.getByText("Maybe Later"));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith({
        onboardingComplete: true,
        defaultSoundProfileId: null,
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      });
      expect(mockRouterReplace).toHaveBeenCalledWith("/now");
    });
  });

  it("becomes safe to continue once settings finish loading from defaults", async () => {
    let currentState: {
      loading: boolean;
      error: Error | null;
      settings: AppSettings | null;
      saveSettings: typeof mockSaveSettings;
    } = {
      loading: true,
      error: null,
      settings: null,
      saveSettings: mockSaveSettings,
    };

    useSettingsMock.mockImplementation(() => currentState);

    const { rerender } = render(<NotificationsDisabledScreen />);

    fireEvent.press(screen.getByText("Maybe Later"));

    expect(mockSaveSettings).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();

    currentState = {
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
    };

    rerender(<NotificationsDisabledScreen />);

    await act(async () => {
      fireEvent.press(screen.getByText("Maybe Later"));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalled();
      expect(mockRouterReplace).toHaveBeenCalledWith("/now");
    });
  });

  it("blocks navigation and surfaces an explicit error when persistence fails", async () => {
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
    mockSaveSettings.mockRejectedValueOnce(new Error("save failed"));

    render(<NotificationsDisabledScreen />);

    await act(async () => {
      fireEvent.press(screen.getByText("Maybe Later"));
    });

    await waitFor(() => {
      expect(screen.getByText("We couldn't save your setup. Please try again.")).toBeTruthy();
    });

    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("preserves the degraded-mode messaging constraints", () => {
    render(<NotificationsDisabledScreen />);

    expect(screen.getByText(/staged transition reminders \(T-15, T-5, T-0\)/i)).toBeTruthy();
    expect(screen.getByText(/enable notifications in your iPhone Settings/i)).toBeTruthy();
    expect(screen.queryByText(/native alarm/i)).toBeNull();
    expect(screen.queryByText(/guaranteed/i)).toBeNull();
  });

  it("keeps the required headline, explanation, and actions visible on a small viewport", () => {
    render(<NotificationsDisabledScreen />, {
      wrapper: NarrowViewport,
    });

    expect(screen.getByText("Reminders Paused")).toBeTruthy();
    expect(screen.getByText("Go to Settings")).toBeTruthy();
    expect(screen.getByText("Maybe Later")).toBeTruthy();
  });
});
