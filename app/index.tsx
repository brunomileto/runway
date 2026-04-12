import { useEffect } from "react";
import { Platform, View } from "react-native";

import { router } from "expo-router";
import type { Href } from "expo-router";

import type { AppSettings } from "../src/domain/types";
import { checkPermission } from "../src/notifications/notificationService";
import { loadSettings } from "../src/storage/settingsStorage";

const NOTIFICATIONS_DISABLED_ROUTE = "/notifications-disabled" as Href;
const TAB_SHELL_ROUTE = "/(tabs)" as Href;
const UNSUPPORTED_DEVICE_ROUTE = "/unsupported-device" as Href;

function parseIosMajorVersion(version: string | number): number {
  if (typeof version === "number") {
    return Math.trunc(version);
  }

  const parsedMajorVersion = Number.parseInt(version.split(".")[0] ?? "", 10);

  return Number.isNaN(parsedMajorVersion) ? 0 : parsedMajorVersion;
}

export default function IndexScreen(): React.JSX.Element {
  useEffect(() => {
    let isMounted = true;

    async function routeOnStartup(): Promise<void> {
      const majorVersion = parseIosMajorVersion(Platform.Version);

      if (majorVersion < 26) {
        if (isMounted) {
          router.replace(UNSUPPORTED_DEVICE_ROUTE);
        }

        return;
      }

      let settings: AppSettings;

      try {
        settings = await loadSettings();
      } catch {
        if (isMounted) {
          router.replace(UNSUPPORTED_DEVICE_ROUTE);
        }

        return;
      }

      if (!settings.onboardingComplete) {
        if (isMounted) {
          router.replace("/onboarding");
        }

        return;
      }

      const permissionStatus = await checkPermission();

      if (!isMounted) {
        return;
      }

      if (permissionStatus === "denied") {
        router.replace(NOTIFICATIONS_DISABLED_ROUTE);

        return;
      }

      router.replace(TAB_SHELL_ROUTE);
    }

    void routeOnStartup();

    return () => {
      isMounted = false;
    };
  }, []);

  return <View className="flex-1 bg-surface" />;
}
