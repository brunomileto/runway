import { Platform } from "react-native";

function getPlatformVersionString(): string {
  if (typeof Platform.Version === "string") {
    return Platform.Version;
  }

  return String(Platform.Version);
}

function getMajorVersion(version: string): number {
  const [major] = version.split(".");
  const parsed = Number.parseInt(major ?? "", 10);

  return Number.isNaN(parsed) ? 0 : parsed;
}

export class PlatformUnsupportedError extends Error {
  public readonly platform: string;
  public readonly version: string;

  public constructor(platform: string, version: string) {
    super(`Runway requires iOS 26 or later. Detected ${platform} ${version}.`);
    this.name = "PlatformUnsupportedError";
    this.platform = platform;
    this.version = version;
  }
}

export function isPlatformSupported(): boolean {
  if (Platform.OS !== "ios") {
    return false;
  }

  return getMajorVersion(getPlatformVersionString()) >= 26;
}

export function getPlatformDetails(): { platform: string; version: string } {
  return {
    platform: Platform.OS,
    version: getPlatformVersionString(),
  };
}
