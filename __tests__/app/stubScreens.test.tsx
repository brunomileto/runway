import React from "react";
import { render, screen } from "@testing-library/react-native";

import BlocksScreen from "../../app/(tabs)/blocks";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";

describe("task-2 stub screens", () => {
  it.each([
    ["Now", NowScreen],
    ["Blocks", BlocksScreen],
    ["Weekly", WeeklyScreen],
    ["Sounds", SoundsScreen],
  ])("renders the %s placeholder label on the stub surface", (_label, ScreenComponent) => {
    render(<ScreenComponent />);

    expect(screen.getByText(_label)).toBeTruthy();
  });
});
