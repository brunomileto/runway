import { render, screen } from "@testing-library/react-native";

import { RunwayStepBadge } from "../../src/components/RunwayStepBadge";

jest.mock("@expo/vector-icons", () => {
  const { Text } = require("react-native");

  return {
    __esModule: true,
    MaterialIcons: ({ name }: { name: string }) => <Text>{name}</Text>,
  };
});

describe("RunwayStepBadge", () => {
  it.each([
    ["T15", "done", "T-15 Transition Cue", "check-circle"],
    ["T5", "active", "T-5 Mindful Shift", "adjust"],
    ["T0", "pending", "T-0 Flow State", "radio-button-unchecked"],
  ] as const)("renders the %s badge label and icon for the %s state", (step, status, label, iconName) => {
    render(<RunwayStepBadge step={step} status={status} />);

    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText(iconName)).toBeTruthy();
    expect(screen.getByText(label).props.className).toContain(
      status === "active" ? "text-calm-blue" : "text-on-surface-variant/40",
    );
  });
});
