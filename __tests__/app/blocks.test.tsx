import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import BlocksScreen from "../../app/(tabs)/blocks";
import type { Block } from "../../src/domain/types";
import * as blocksHook from "../../src/hooks/useBlocks";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name }: { name: string }) => name,
}));

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");

  return {
    __esModule: true,
    LinearGradient: ({ children }: { children?: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    push: jest.fn(),
  },
  useRouter: () => jest.requireMock("expo-router").router,
}));

jest.mock("../../src/hooks/useBlocks", () => ({
  __esModule: true,
  useBlocks: jest.fn(),
}));

const useBlocksMock = jest.mocked(blocksHook.useBlocks);
const routerModule = jest.requireMock("expo-router") as {
  router: { push: jest.Mock };
};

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

function renderBlocksScreen(): ReturnType<typeof render> {
  return render(
    <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 16, left: 0 }}>
      <BlocksScreen />
    </SafeAreaInsetsContext.Provider>,
  );
}

describe("BlocksScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: null,
      saveBlock: jest.fn(),
      deleteBlock: jest.fn(),
      reload: jest.fn(),
    });
  });

  it("renders authored empty-state content with the floating add action", () => {
    renderBlocksScreen();

    expect(screen.getByText("Runway")).toBeTruthy();
    expect(screen.getByText("Blocks")).toBeTruthy();
    expect(
      screen.getByText(
        "Your curated mental environments for focused creation and gentle restoration.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("No blocks yet. Tap + to create your first block.")).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("groups blocks in editorial order and only renders populated categories", () => {
    useBlocksMock.mockReturnValue({
      blocks: [
        createBlock({ id: "block-social", title: "Social Sync", category: "SOCIAL" }),
        createBlock({ id: "block-anchor", title: "Morning Anchor", category: "ANCHOR" }),
        createBlock({ id: "block-focus", title: "Deep Work", category: "FOCUS" }),
      ],
      loading: false,
      error: null,
      saveBlock: jest.fn(),
      deleteBlock: jest.fn(),
      reload: jest.fn(),
    });

    const view = renderBlocksScreen();
    const renderedTree = JSON.stringify(view.toJSON());

    expect(screen.getByText("Deep Work")).toBeTruthy();
    expect(screen.getByText("Social Sync")).toBeTruthy();
    expect(screen.getByText("Morning Anchor")).toBeTruthy();
    expect(screen.queryByText("Recovery")).toBeNull();
    expect(renderedTree.indexOf("Focus")).toBeLessThan(renderedTree.indexOf("Social"));
    expect(renderedTree.indexOf("Social")).toBeLessThan(renderedTree.indexOf("Anchor"));
  });

  it("routes into existing and new block editors from the list surface", () => {
    useBlocksMock.mockReturnValue({
      blocks: [createBlock()],
      loading: false,
      error: null,
      saveBlock: jest.fn(),
      deleteBlock: jest.fn(),
      reload: jest.fn(),
    });

    renderBlocksScreen();

    const buttons = screen.getAllByRole("button");
    const addButton = buttons.at(-1);

    expect(addButton).toBeDefined();

    fireEvent.press(screen.getByText("Architectural Planning"));
    fireEvent.press(addButton);

    expect(routerModule.router.push).toHaveBeenNthCalledWith(1, "/block/block-1");
    expect(routerModule.router.push).toHaveBeenNthCalledWith(2, "/block/new");
  });

  it("shows the retryable load error state and retries on demand", () => {
    const reload = jest.fn();

    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: new Error("load failed"),
      saveBlock: jest.fn(),
      deleteBlock: jest.fn(),
      reload,
    });

    renderBlocksScreen();

    expect(screen.getByText("Something went quiet")).toBeTruthy();

    fireEvent.press(screen.getByText("Try Again"));

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
