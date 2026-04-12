import AsyncStorage from "@react-native-async-storage/async-storage";

import type { AppSettings } from "../domain/types";

const SETTINGS_STORAGE_KEY = "runway:settings";

export const DEFAULT_SETTINGS: AppSettings = {
  onboardingComplete: false,
  defaultSoundProfileId: null,
  volume: 0.64,
  hapticsEnabled: true,
  fadeInEnabled: false,
};

type StorageWriteError = Error & {
  code: "STORAGE_WRITE";
};

function isAppSettings(value: unknown): value is AppSettings {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<AppSettings>;

  return (
    typeof candidate.onboardingComplete === "boolean" &&
    (typeof candidate.defaultSoundProfileId === "string" ||
      candidate.defaultSoundProfileId === null) &&
    typeof candidate.volume === "number" &&
    typeof candidate.hapticsEnabled === "boolean" &&
    typeof candidate.fadeInEnabled === "boolean"
  );
}

function createStorageWriteError(cause: unknown): StorageWriteError {
  const error = new Error("Failed to save settings.") as StorageWriteError;
  error.code = "STORAGE_WRITE";
  error.cause = cause;

  return error;
}

export async function loadSettings(): Promise<AppSettings> {
  const rawSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);

  if (rawSettings === null) {
    return DEFAULT_SETTINGS;
  }

  try {
    const parsed = JSON.parse(rawSettings) as unknown;

    if (isAppSettings(parsed)) {
      return parsed;
    }
  } catch {
    return DEFAULT_SETTINGS;
  }

  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    throw createStorageWriteError(error);
  }
}
