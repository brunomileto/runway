import React from "react";
import { render, waitFor } from "@testing-library/react-native";
import { Platform } from "react-native";

import IndexScreen from "../../app/index";
import * as notificationService from "../../src/notifications/notificationService";
import * as settingsStorage from "../../src/storage/settingsStorage";

const mockRouterReplace = jest.fn();

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    replace: (...args: [string]) => mockRouterReplace(...args),
  },
}));

jest.mock("../../src/storage/settingsStorage", () => ({
  __esModule: true,
  loadSettings: jest.fn(),
}));

jest.mock("../../src/notifications/notificationService", () => ({
  __esModule: true,
  checkPermission: jest.fn(),
}));

const loadSettingsMock = jest.mocked(settingsStorage.loadSettings);
const checkPermissionMock = jest.mocked(notificationService.checkPermission);

function setPlatformVersion(version: string | number): void {
  Object.defineProperty(Platform, "Version", {
    configurable: true,
    value: version,
  });
}

function createDeferredPromise<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolvePromise!: (value: T) => void;

  return {
    promise: new Promise<T>((resolve) => {
      resolvePromise = resolve;
    }),
    resolve: resolvePromise,
  };
}

describe("IndexScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatformVersion(26);
  });

  it("shows only the blank startup surface while work is in flight, then routes first-time users to onboarding", async () => {
    const deferred = createDeferredPromise<{
      onboardingComplete: boolean;
      defaultSoundProfileId: string | null;
      volume: number;
      hapticsEnabled: boolean;
      fadeInEnabled: boolean;
    }>();

    loadSettingsMock.mockReturnValueOnce(deferred.promise);

    const { toJSON } = render(<IndexScreen />);

    expect(toJSON()).toMatchObject({
      type: "View",
      children: null,
    });
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(checkPermissionMock).not.toHaveBeenCalled();

    deferred.resolve({
      onboardingComplete: false,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/onboarding");
    });
  });

  it("routes onboarded users with denied permission to notifications-disabled", async () => {
    loadSettingsMock.mockResolvedValueOnce({
      onboardingComplete: true,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });
    checkPermissionMock.mockResolvedValueOnce("denied");

    render(<IndexScreen />);

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/notifications-disabled");
    });
  });

  it.each(["granted", "undetermined"] as const)(
    "routes onboarded users with %s permission into the tab shell",
    async (permissionStatus) => {
      loadSettingsMock.mockResolvedValueOnce({
        onboardingComplete: true,
        defaultSoundProfileId: null,
        volume: 0.64,
        hapticsEnabled: true,
        fadeInEnabled: false,
      });
      checkPermissionMock.mockResolvedValueOnce(permissionStatus);

      render(<IndexScreen />);

      await waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalledWith("/(tabs)");
      });
    },
  );

  it("routes unsupported numeric iOS versions to the unsupported-device screen", async () => {
    setPlatformVersion(25);

    render(<IndexScreen />);

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/unsupported-device");
    });
  });

  it("accepts string iOS versions with patch components", async () => {
    setPlatformVersion("26.1.2");
    loadSettingsMock.mockResolvedValueOnce({
      onboardingComplete: true,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });
    checkPermissionMock.mockResolvedValueOnce("granted");

    render(<IndexScreen />);

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/(tabs)");
    });
  });

  it("routes unparsable version strings safely to unsupported-device", async () => {
    setPlatformVersion("future");

    render(<IndexScreen />);

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/unsupported-device");
    });
  });

  it("routes to unsupported-device when settings loading fails", async () => {
    loadSettingsMock.mockRejectedValueOnce(new Error("load failed"));

    render(<IndexScreen />);

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith("/unsupported-device");
    });
  });
});
