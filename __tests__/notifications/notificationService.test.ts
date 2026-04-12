import * as Notifications from "expo-notifications";

import type { NotificationRequest } from "../../src/domain/types";
import {
  cancelNotifications,
  checkPermission,
  requestPermission,
  scheduleNotification,
} from "../../src/notifications/notificationService";

jest.mock("expo-notifications", () => ({
  __esModule: true,
  PermissionStatus: {
    GRANTED: "granted",
    DENIED: "denied",
    UNDETERMINED: "undetermined",
    PROVISIONAL: "provisional",
  },
  SchedulableTriggerInputTypes: {
    DATE: "date",
  },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
}));

const getPermissionsAsyncMock = jest.mocked(Notifications.getPermissionsAsync);
const requestPermissionsAsyncMock = jest.mocked(Notifications.requestPermissionsAsync);
const scheduleNotificationAsyncMock = jest.mocked(Notifications.scheduleNotificationAsync);
const cancelScheduledNotificationAsyncMock = jest.mocked(
  Notifications.cancelScheduledNotificationAsync,
);

const REQUEST: NotificationRequest = {
  blockId: "block-42",
  step: "T5",
  scheduledAt: "2026-04-12T14:25:00.000Z",
  soundId: "sound-1",
  title: "Wrap up",
  body: "Bring this block to a close.",
};

describe("notificationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("maps Expo granted permission checks to granted", async () => {
    getPermissionsAsyncMock.mockResolvedValueOnce({
      status: Notifications.PermissionStatus.GRANTED,
    } as Notifications.NotificationPermissionsStatus);

    await expect(checkPermission()).resolves.toBe("granted");
  });

  it("maps non-granted and non-denied permission checks to undetermined", async () => {
    getPermissionsAsyncMock.mockResolvedValueOnce({
      status: "provisional" as Notifications.PermissionStatus,
    } as Notifications.NotificationPermissionsStatus);

    await expect(checkPermission()).resolves.toBe("undetermined");
  });

  it("maps granted permission requests to granted", async () => {
    requestPermissionsAsyncMock.mockResolvedValueOnce({
      status: Notifications.PermissionStatus.GRANTED,
    } as Notifications.NotificationPermissionsStatus);

    await expect(requestPermission()).resolves.toBe("granted");
  });

  it("degrades permission requests to denied when Expo throws", async () => {
    requestPermissionsAsyncMock.mockRejectedValueOnce(new Error("permission request failed"));

    await expect(requestPermission()).resolves.toBe("denied");
  });

  it("builds the expected Expo payload when scheduling a notification", async () => {
    scheduleNotificationAsyncMock.mockResolvedValueOnce("expo-notification-id");

    await expect(scheduleNotification(REQUEST)).resolves.toEqual({
      step: "T5",
      notificationId: "expo-notification-id",
      success: true,
      errorCode: null,
    });

    expect(scheduleNotificationAsyncMock).toHaveBeenCalledWith({
      identifier: "block-42-T5",
      content: {
        title: "Wrap up",
        body: "Bring this block to a close.",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date("2026-04-12T14:25:00.000Z"),
      },
    });
  });

  it("returns a normalized failure result when scheduling throws", async () => {
    scheduleNotificationAsyncMock.mockRejectedValueOnce(new Error("schedule failed"));

    await expect(scheduleNotification(REQUEST)).resolves.toEqual({
      step: "T5",
      notificationId: "block-42-T5",
      success: false,
      errorCode: "SCHEDULE_FAILED",
    });
  });

  it("cancels each provided id in order and resolves when at least one succeeds", async () => {
    cancelScheduledNotificationAsyncMock
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error("missing"))
      .mockResolvedValueOnce();

    await expect(cancelNotifications(["id-1", "id-2", "id-3"])).resolves.toBeUndefined();

    expect(cancelScheduledNotificationAsyncMock).toHaveBeenNthCalledWith(1, "id-1");
    expect(cancelScheduledNotificationAsyncMock).toHaveBeenNthCalledWith(2, "id-2");
    expect(cancelScheduledNotificationAsyncMock).toHaveBeenNthCalledWith(3, "id-3");
  });

  it("treats cancellation with no ids as a no-op", async () => {
    await expect(cancelNotifications([])).resolves.toBeUndefined();

    expect(cancelScheduledNotificationAsyncMock).not.toHaveBeenCalled();
  });

  it("throws CANCEL_ALL_FAILED when every cancellation fails", async () => {
    cancelScheduledNotificationAsyncMock
      .mockRejectedValueOnce(new Error("missing"))
      .mockRejectedValueOnce(new Error("gone"));

    await expect(cancelNotifications(["id-1", "id-2"])).rejects.toMatchObject({
      code: "CANCEL_ALL_FAILED",
    });
  });
});
