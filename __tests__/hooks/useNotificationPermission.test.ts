import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useNotificationPermission } from "../../src/hooks/useNotificationPermission";
import * as notificationService from "../../src/notifications/notificationService";

jest.mock("../../src/notifications/notificationService", () => ({
  __esModule: true,
  checkPermission: jest.fn(),
  requestPermission: jest.fn(),
}));

const checkPermissionMock = jest.mocked(notificationService.checkPermission);
const requestPermissionMock = jest.mocked(notificationService.requestPermission);

describe("useNotificationPermission", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads the current permission on mount", async () => {
    checkPermissionMock.mockResolvedValueOnce("undetermined");

    const { result } = renderHook(() => useNotificationPermission());

    expect(result.current.status).toBe("loading");

    await waitFor(() => {
      expect(result.current.status).toBe("undetermined");
    });
  });

  it("returns the request result and refreshes status from a follow-up check", async () => {
    checkPermissionMock.mockResolvedValueOnce("granted").mockResolvedValueOnce("granted");
    requestPermissionMock.mockResolvedValueOnce("granted");

    const { result } = renderHook(() => useNotificationPermission());

    await waitFor(() => {
      expect(result.current.status).toBe("granted");
    });

    let requestResult: "granted" | "denied" = "denied";

    await act(async () => {
      requestResult = await result.current.requestPermission();
    });

    expect(requestResult).toBe("granted");

    await waitFor(() => {
      expect(result.current.status).toBe("granted");
    });
  });

  it("uses the follow-up permission check as the source of truth after requesting", async () => {
    checkPermissionMock.mockResolvedValueOnce("undetermined").mockResolvedValueOnce("denied");
    requestPermissionMock.mockResolvedValueOnce("granted");

    const { result } = renderHook(() => useNotificationPermission());

    await waitFor(() => {
      expect(result.current.status).toBe("undetermined");
    });

    let requestResult: "granted" | "denied" = "denied";

    await act(async () => {
      requestResult = await result.current.requestPermission();
    });

    expect(requestResult).toBe("granted");

    await waitFor(() => {
      expect(result.current.status).toBe("denied");
    });
  });
});
