describe("platformGuard", () => {
  afterEach(() => {
    jest.resetModules();
    jest.unmock("react-native");
  });

  it("reports supported iOS 26+ platforms", () => {
    jest.doMock("react-native", () => ({
      Platform: {
        OS: "ios",
        Version: "26.1",
      },
    }));

    jest.isolateModules(() => {
      const { getPlatformDetails, isPlatformSupported } = require("../src/platform/platformGuard");

      expect(isPlatformSupported()).toBe(true);
      expect(getPlatformDetails()).toEqual({
        platform: "ios",
        version: "26.1",
      });
    });
  });

  it("rejects unsupported platforms and preserves error metadata", () => {
    jest.doMock("react-native", () => ({
      Platform: {
        OS: "android",
        Version: 15,
      },
    }));

    jest.isolateModules(() => {
      const {
        PlatformUnsupportedError,
        getPlatformDetails,
        isPlatformSupported,
      } = require("../src/platform/platformGuard");

      expect(isPlatformSupported()).toBe(false);
      expect(getPlatformDetails()).toEqual({
        platform: "android",
        version: "15",
      });

      const error = new PlatformUnsupportedError("android", "15");
      expect(error.message).toContain("Runway requires iOS 26 or later.");
      expect(error.platform).toBe("android");
      expect(error.version).toBe("15");
    });
  });
});
