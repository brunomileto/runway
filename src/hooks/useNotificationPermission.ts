import { useEffect, useState } from "react";

import {
  checkPermission,
  requestPermission as requestNotificationPermission,
} from "../notifications/notificationService";

type NotificationPermissionStatus = "granted" | "denied" | "undetermined" | "loading";

export function useNotificationPermission(): {
  status: NotificationPermissionStatus;
  requestPermission: () => Promise<"granted" | "denied">;
} {
  const [status, setStatus] = useState<NotificationPermissionStatus>("loading");

  useEffect(() => {
    let isMounted = true;

    async function syncPermissionStatus(): Promise<void> {
      let nextStatus: NotificationPermissionStatus;

      try {
        nextStatus = await checkPermission();
      } catch {
        nextStatus = "denied";
      }

      if (isMounted) {
        setStatus(nextStatus);
      }
    }

    void syncPermissionStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  async function requestPermission(): Promise<"granted" | "denied"> {
    const result = await requestNotificationPermission();
    let nextStatus: NotificationPermissionStatus;

    try {
      nextStatus = await checkPermission();
    } catch {
      nextStatus = "denied";
    }

    setStatus(nextStatus);

    return result;
  }

  return {
    status,
    requestPermission,
  };
}
