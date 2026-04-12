import { useEffect, useState } from "react";

import type { AppSettings } from "../domain/types";
import { loadSettings, saveSettings as persistSettings } from "../storage/settingsStorage";

export function useSettings(): {
  settings: AppSettings | null;
  loading: boolean;
  error: Error | null;
  saveSettings: (settings: AppSettings) => Promise<void>;
} {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialSettings(): Promise<void> {
      try {
        const nextSettings = await loadSettings();

        if (isMounted) {
          setSettings(nextSettings);
          setError(null);
          setLoading(false);
        }
      } catch (caughtError) {
        if (isMounted) {
          setError(
            caughtError instanceof Error ? caughtError : new Error("Failed to load settings."),
          );
          setLoading(false);
        }
      }
    }

    void loadInitialSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  async function saveSettings(settingsToSave: AppSettings): Promise<void> {
    await persistSettings(settingsToSave);
    setSettings(settingsToSave);
    setError(null);
  }

  return {
    settings,
    loading,
    error,
    saveSettings,
  };
}
