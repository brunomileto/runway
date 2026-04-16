import type React from "react";
import { Stack } from "expo-router";
import {
  renderRouter,
  screen,
  userEvent,
  waitFor,
  type MockContextConfig,
} from "expo-router/testing-library";

import BlockEditorScreen from "../../app/block/[id]";
import BlocksScreen from "../../app/(tabs)/blocks";
import TabsLayout, { unstable_settings as tabsUnstableSettings } from "../../app/(tabs)/_layout";
import NowScreen from "../../app/(tabs)/now";
import SoundsScreen from "../../app/(tabs)/sounds";
import WeeklyScreen from "../../app/(tabs)/weekly";
import type { Block } from "../../src/domain/types";
import * as blocksHook from "../../src/hooks/useBlocks";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  Ionicons: ({ name }: { name: string }) => name,
  MaterialIcons: ({ name }: { name: string }) => name,
}));

jest.mock("@react-native-community/datetimepicker", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    LinearGradient: ({ children }: { children?: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock("expo-blur", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    BlurView: ({ children }: { children?: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock("../../src/hooks/useBlocks", () => ({
  __esModule: true,
  useBlocks: jest.fn(),
}));

const useBlocksMock = jest.mocked(blocksHook.useBlocks);

function TestRootLayout(): React.JSX.Element {
  return <Stack screenOptions={{ headerShown: false }} />;
}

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

function createRouterContext(): MockContextConfig {
  return {
    _layout: TestRootLayout,
    "(tabs)/_layout": {
      default: TabsLayout,
      unstable_settings: tabsUnstableSettings,
    },
    "(tabs)/now": NowScreen,
    "(tabs)/blocks": BlocksScreen,
    "(tabs)/weekly": WeeklyScreen,
    "(tabs)/sounds": SoundsScreen,
    "block/[id]": BlockEditorScreen,
  };
}

describe("blocks navigation integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useBlocksMock.mockReturnValue({
      blocks: [createBlock()],
      loading: false,
      error: null,
      saveBlock: jest.fn(),
      deleteBlock: jest.fn(),
      reload: jest.fn(),
    });
  });

  it("opens the block editor from the Blocks screen inside a real router context", async () => {
    renderRouter(createRouterContext(), { initialUrl: "/blocks" });

    await waitFor(() => {
      expect(screen.getByText("Architectural Planning")).toBeTruthy();
    });

    await userEvent.press(screen.getByText("Architectural Planning"));

    await waitFor(() => {
      expect(screen.getByText("Edit Sequence")).toBeTruthy();
    });
  });
});
