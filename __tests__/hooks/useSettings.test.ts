import { act, renderHook, waitFor } from "@testing-library/react-native";

import type { AppSettings } from "../../src/domain/types";
import { useSettings } from "../../src/hooks/useSettings";
import * as settingsStorage from "../../src/storage/settingsStorage";

jest.mock("../../src/storage/settingsStorage", () => ({
  __esModule: true,
  loadSettings: jest.fn(),
  saveSettings: jest.fn(),
}));

const loadSettingsMock = jest.mocked(settingsStorage.loadSettings);
const saveSettingsMock = jest.mocked(settingsStorage.saveSettings);

const DEFAULT_SETTINGS: AppSettings = {
  onboardingComplete: false,
  defaultSoundProfileId: null,
  volume: 0.64,
  hapticsEnabled: true,
  fadeInEnabled: false,
};

const SAVED_SETTINGS: AppSettings = {
  onboardingComplete: true,
  defaultSoundProfileId: "sound-rain",
  volume: 0.52,
  hapticsEnabled: false,
  fadeInEnabled: true,
};

describe("useSettings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads settings on mount and clears the loading state", async () => {
    loadSettingsMock.mockResolvedValueOnce(DEFAULT_SETTINGS);

    const { result } = renderHook(() => useSettings());

    expect(result.current.loading).toBe(true);
    expect(result.current.settings).toBeNull();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it("saves settings and updates local state immediately", async () => {
    loadSettingsMock.mockResolvedValueOnce(DEFAULT_SETTINGS);
    saveSettingsMock.mockResolvedValueOnce();

    const { result } = renderHook(() => useSettings());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.saveSettings(SAVED_SETTINGS);
    });

    expect(saveSettingsMock).toHaveBeenCalledWith(SAVED_SETTINGS);
    expect(result.current.settings).toEqual(SAVED_SETTINGS);
    expect(result.current.error).toBeNull();
  });

  it("exposes a load error and clears the loading state", async () => {
    const loadError = new Error("load failed");
    loadSettingsMock.mockRejectedValueOnce(loadError);

    const { result } = renderHook(() => useSettings());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.settings).toBeNull();
    expect(result.current.error).toBe(loadError);
  });
});
