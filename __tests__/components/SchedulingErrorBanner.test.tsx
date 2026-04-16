import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { SchedulingErrorBanner } from "../../src/components/SchedulingErrorBanner";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name }: { name: string }) => {
    const { Text } = require("react-native");

    return <Text>{name}</Text>;
  },
}));

describe("SchedulingErrorBanner", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders nothing when not visible", () => {
    render(<SchedulingErrorBanner visible={false} onDismiss={() => undefined} />);

    expect(
      screen.queryByText(
        "Block saved. Reminder scheduling didn't complete - we'll retry next time the app opens.",
      ),
    ).toBeNull();
  });

  it("is dismissible immediately and auto-dismisses after four seconds", () => {
    const onDismiss = jest.fn();

    render(<SchedulingErrorBanner visible onDismiss={onDismiss} />);

    expect(
      screen.getByText(
        "Block saved. Reminder scheduling didn't complete - we'll retry next time the app opens.",
      ),
    ).toBeTruthy();

    fireEvent.press(screen.getByText("close"));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(4000);
    });

    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});
