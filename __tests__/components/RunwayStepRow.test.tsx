import { fireEvent, render, screen } from "@testing-library/react-native";
import { ActionSheetIOS } from "react-native";

import { RunwayStepRow } from "../../src/components/RunwayStepRow";
import { SOUNDS } from "../../src/domain/sounds";
import type { RunwayStepConfig } from "../../src/domain/types";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name }: { name: string }) => {
    const { Text } = require("react-native");

    return <Text>{name}</Text>;
  },
}));

const ENABLED_CONFIG: RunwayStepConfig = {
  enabled: true,
  soundId: "gentle-rain",
};

describe("RunwayStepRow", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation(() => undefined);
  });

  it.each([
    ["T15", "T-15", "Soft Entry", "Haptic Pulsing"],
    ["T5", "T-5", "Final Wrap", "Visual Fade"],
    ["T0", "T-0", "The Shift", "Audio Transition"],
  ] as const)("renders the authored metadata for %s", (step, badgeLabel, title, subtitle) => {
    render(
      <RunwayStepRow
        config={ENABLED_CONFIG}
        onSoundChange={() => undefined}
        onToggle={() => undefined}
        sounds={SOUNDS}
        step={step}
      />,
    );

    expect(screen.getByText(badgeLabel)).toBeTruthy();
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getByText(subtitle)).toBeTruthy();
  });

  it("falls back to the first authored sound, opens the picker, and notifies sound/toggle changes", () => {
    const onToggle = jest.fn();
    const onSoundChange = jest.fn();
    const showActionSheetWithOptionsMock = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions");

    showActionSheetWithOptionsMock.mockImplementation((_options, callback) => {
      callback(1);
    });

    render(
      <RunwayStepRow
        config={{ enabled: true, soundId: "unknown-sound" }}
        onSoundChange={onSoundChange}
        onToggle={onToggle}
        sounds={SOUNDS.slice(0, 2)}
        step="T15"
      />,
    );

    fireEvent.press(screen.getByText("Gentle Rain"));
    fireEvent.press(screen.getByRole("switch"));

    expect(showActionSheetWithOptionsMock).toHaveBeenCalledTimes(1);
    expect(onSoundChange).toHaveBeenCalledWith("ocean-tide");
    expect(onToggle).toHaveBeenCalledWith(false);
  });
});
