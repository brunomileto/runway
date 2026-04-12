import * as Notifications from "expo-notifications";

import type { NotificationRequest, NotificationResult } from "../domain/types";

type PermissionStatus = "granted" | "denied" | "undetermined";
type CancelAllFailedError = Error & {
  code: "CANCEL_ALL_FAILED";
};

function normalizePermissionStatus(status: Notifications.PermissionStatus): PermissionStatus {
  if (status === Notifications.PermissionStatus.GRANTED) {
    return "granted";
  }

  if (status === Notifications.PermissionStatus.DENIED) {
    return "denied";
  }

  return "undetermined";
}

function createCancelAllFailedError(): CancelAllFailedError {
  const error = new Error("Failed to cancel scheduled notifications.") as CancelAllFailedError;
  error.code = "CANCEL_ALL_FAILED";

  return error;
}

export async function checkPermission(): Promise<PermissionStatus> {
  try {
    const response = await Notifications.getPermissionsAsync();

    return normalizePermissionStatus(response.status);
  } catch {
    return "denied";
  }
}

export async function requestPermission(): Promise<"granted" | "denied"> {
  try {
    const response = await Notifications.requestPermissionsAsync();

    return response.status === Notifications.PermissionStatus.GRANTED ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

export async function scheduleNotification(
  request: NotificationRequest,
): Promise<NotificationResult> {
  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      identifier: `${request.blockId}-${request.step}`,
      content: {
        title: request.title,
        body: request.body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(request.scheduledAt),
      },
    });

    return {
      step: request.step,
      notificationId,
      success: true,
      errorCode: null,
    };
  } catch {
    return {
      step: request.step,
      notificationId: `${request.blockId}-${request.step}`,
      success: false,
      errorCode: "SCHEDULE_FAILED",
    };
  }
}

export async function cancelNotifications(ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  let cancelledCount = 0;

  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
      cancelledCount += 1;
    } catch {
      // Ignore individual cancellation failures and keep trying remaining IDs.
    }
  }

  if (cancelledCount === 0) {
    throw createCancelAllFailedError();
  }
}
