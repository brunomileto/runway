import { fireEvent, render, screen } from "@testing-library/react-native";

import { UnsupportedDeviceScreen } from "../src/components/UnsupportedDeviceScreen";

jest.mock("expo-linear-gradient", () => {
  return {
    LinearGradient: "LinearGradient",
  };
});

jest.mock("react-native-safe-area-context", () => {
  return {
    SafeAreaView: "SafeAreaView",
  };
});

describe("UnsupportedDeviceScreen", () => {
  it("renders the unsupported-device content and handles the CTA", () => {
    const onLearnMore = jest.fn();

    render(<UnsupportedDeviceScreen onLearnMore={onLearnMore} platform="web" version="modern" />);

    expect(screen.getByText("System Update Needed")).toBeTruthy();
    expect(screen.getByText("Detected: web, modern")).toBeTruthy();

    fireEvent.press(screen.getByRole("button"));

    expect(onLearnMore).toHaveBeenCalledTimes(1);
  });
});
