import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
} from "../../src/storage/settingsStorage";

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

const getItemMock = jest.mocked(AsyncStorage.getItem);
const setItemMock = jest.mocked(AsyncStorage.setItem);

const SAVED_SETTINGS = {
  onboardingComplete: true,
  defaultSoundProfileId: "sound-rain",
  volume: 0.42,
  hapticsEnabled: false,
  fadeInEnabled: true,
};

describe("settingsStorage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns default settings when nothing is stored", async () => {
    getItemMock.mockResolvedValueOnce(null);

    await expect(loadSettings()).resolves.toEqual({
      onboardingComplete: false,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    });
  });

  it("returns persisted settings when valid JSON exists", async () => {
    getItemMock.mockResolvedValueOnce(JSON.stringify(SAVED_SETTINGS));

    await expect(loadSettings()).resolves.toEqual(SAVED_SETTINGS);
  });

  it("persists a complete settings object under the runway settings key", async () => {
    setItemMock.mockResolvedValueOnce();

    await expect(saveSettings(SAVED_SETTINGS)).resolves.toBeUndefined();

    expect(setItemMock).toHaveBeenCalledWith(
      "runway:settings",
      JSON.stringify(SAVED_SETTINGS),
    );
  });

  it("returns defaults when stored JSON is malformed", async () => {
    getItemMock.mockResolvedValueOnce("{invalid");

    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it.each([
    JSON.stringify({ onboardingComplete: true }),
    JSON.stringify({ ...SAVED_SETTINGS, volume: "loud" }),
    JSON.stringify({ ...SAVED_SETTINGS, defaultSoundProfileId: 123 }),
  ])("returns defaults when stored JSON is structurally invalid: %s", async (rawValue) => {
    getItemMock.mockResolvedValueOnce(rawValue);

    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it("surfaces storage write failures with the STORAGE_WRITE code", async () => {
    const writeError = new Error("disk full");
    setItemMock.mockRejectedValueOnce(writeError);

    await expect(saveSettings(SAVED_SETTINGS)).rejects.toMatchObject({
      code: "STORAGE_WRITE",
      cause: writeError,
    });
  });
});
