import { fireEvent, render, screen } from "@testing-library/react-native";
import type React from "react";

import { BlockCard } from "../../src/components/BlockCard";
import type { Block } from "../../src/domain/types";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name, color }: { name: string; color?: string }) => {
    const { Text } = require("react-native");

    return <Text>{`${name}:${color ?? ""}`}</Text>;
  },
}));

function createBlock(overrides: Partial<Block> = {}): Block {
  return {
    id: "block-1",
    title: "Architectural Planning",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:30",
    recurrence: [1, 3, 5],
    runwayConfig: {
      t15: { enabled: true, soundId: "gentle-rain" },
      t5: { enabled: true, soundId: "soft-chime" },
      t0: { enabled: true, soundId: "zen-garden" },
    },
    notificationIds: [],
    ...overrides,
  };
}

describe("BlockCard", () => {
  it("renders the recurrence count and duration subtitle", () => {
    render(<BlockCard block={createBlock()} onPress={() => undefined} />);

    expect(screen.getByText("Architectural Planning")).toBeTruthy();
    expect(screen.getByText("3d/wk • 90m")).toBeTruthy();
    expect(screen.getByText("chevron-right:rgba(68, 72, 79, 0)")).toBeTruthy();
  });

  it("reveals the trailing chevron and calls onPress when pressed", () => {
    const onPress = jest.fn();
    const blockCardElement = BlockCard({ block: createBlock(), onPress }) as React.JSX.Element;
    const pressedStateView = render(
      (
        blockCardElement.props as {
          children: (state: { pressed: boolean }) => React.ReactNode;
        }
      ).children({
        pressed: true,
      }) as React.JSX.Element,
    );

    render(<BlockCard block={createBlock()} onPress={onPress} />);

    const card = screen.getByRole("button");

    expect(pressedStateView.getByText("chevron-right:#44484F")).toBeTruthy();

    fireEvent.press(card);

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
