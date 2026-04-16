import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import BlockEditorScreen from "../../app/block/[id]";
import type { Block } from "../../src/domain/types";
import * as blocksHook from "../../src/hooks/useBlocks";

let mockRouteId = "new";

jest.mock("@expo/vector-icons", () => ({
  __esModule: true,
  MaterialIcons: ({ name }: { name: string }) => name,
}));

jest.mock("@react-native-community/datetimepicker", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("expo-router", () => ({
  __esModule: true,
  router: {
    back: jest.fn(),
    replace: jest.fn(),
  },
  useRouter: () => jest.requireMock("expo-router").router,
  useLocalSearchParams: () => ({ id: mockRouteId }),
}));

jest.mock("../../src/hooks/useBlocks", () => ({
  __esModule: true,
  useBlocks: jest.fn(),
}));

const useBlocksMock = jest.mocked(blocksHook.useBlocks);
const routerModule = jest.requireMock("expo-router") as {
  router: { back: jest.Mock; replace: jest.Mock };
};

function createBlock(overrides: Partial<Block> = {}): Block {
  return {
    id: "block-1",
    title: "Architectural Planning",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:30",
    recurrence: [1, 2, 3, 4, 5],
    runwayConfig: {
      t15: { enabled: true, soundId: "gentle-rain" },
      t5: { enabled: true, soundId: "soft-chime" },
      t0: { enabled: true, soundId: "zen-garden" },
    },
    notificationIds: ["old-1"],
    ...overrides,
  };
}

function createDeferredPromise<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolvePromise!: (value: T) => void;

  const promise = new Promise<T>((resolve) => {
    resolvePromise = resolve;
  });

  return {
    promise,
    resolve: resolvePromise,
  };
}

function renderBlockEditor(): ReturnType<typeof render> {
  return render(
    <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 16, left: 0 }}>
      <BlockEditorScreen />
    </SafeAreaInsetsContext.Provider>,
  );
}

describe("BlockEditorScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockRouteId = "new";
    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: null,
      saveBlock: jest.fn().mockResolvedValue({ schedulingError: false }),
      deleteBlock: jest.fn().mockResolvedValue(undefined),
      reload: jest.fn(),
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders the new-block editor with all required controls including Anchor", () => {
    renderBlockEditor();

    expect(screen.getByText("New Sequence")).toBeTruthy();
    expect(screen.getByText("Create Block")).toBeTruthy();
    expect(screen.getByPlaceholderText("Focus: Editorial Research")).toBeTruthy();
    expect(screen.getByText("Anchor")).toBeTruthy();
    expect(screen.getByText("Start Time")).toBeTruthy();
    expect(screen.getByText("End Time")).toBeTruthy();
    expect(screen.getByText("Recurrence")).toBeTruthy();
    expect(screen.getByText("Runway Cues")).toBeTruthy();
    expect(screen.getByText("Sensory Triggers")).toBeTruthy();
    expect(screen.getByText("Soft Entry")).toBeTruthy();
    expect(screen.getByText("Final Wrap")).toBeTruthy();
    expect(screen.getByText("The Shift")).toBeTruthy();
  });

  it("renders an existing block in edit mode with prefilled values and delete action", async () => {
    mockRouteId = "block-1";
    useBlocksMock.mockReturnValue({
      blocks: [createBlock()],
      loading: false,
      error: null,
      saveBlock: jest.fn().mockResolvedValue({ schedulingError: false }),
      deleteBlock: jest.fn().mockResolvedValue(undefined),
      reload: jest.fn(),
    });

    renderBlockEditor();

    await waitFor(() => {
      expect(screen.getByText("Edit Sequence")).toBeTruthy();
    });

    expect(screen.getByText("Edit Block")).toBeTruthy();
    expect(screen.getByDisplayValue("Architectural Planning")).toBeTruthy();
    expect(screen.getByDisplayValue("09:00")).toBeTruthy();
    expect(screen.getByDisplayValue("10:30")).toBeTruthy();
    expect(screen.getByText("Delete Block")).toBeTruthy();
  });

  it("saves a new block with updated category and sorted recurrence, then returns to the previous screen", async () => {
    const saveBlock = jest.fn().mockResolvedValue({ schedulingError: false });

    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: null,
      saveBlock,
      deleteBlock: jest.fn().mockResolvedValue(undefined),
      reload: jest.fn(),
    });

    renderBlockEditor();

    fireEvent.changeText(screen.getByPlaceholderText("Focus: Editorial Research"), "Anchor Block");
    fireEvent.press(screen.getByText("Anchor"));

    const sundayButton = screen.getAllByText("S")[0];
    const saturdayButton = screen.getAllByText("S")[1];

    fireEvent.press(sundayButton);
    fireEvent.press(saturdayButton);
    fireEvent.press(screen.getByText("Initialize Block"));

    await waitFor(() => {
      expect(saveBlock).toHaveBeenCalledTimes(1);
    });

    expect(saveBlock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expect.not.stringMatching(/^new$/),
        title: "Anchor Block",
        category: "ANCHOR",
        recurrence: [1, 2, 3, 4, 5, 6, 7],
      }),
    );
    expect(routerModule.router.back).toHaveBeenCalledTimes(1);
  });

  it("keeps the editor open and shows a dismissible scheduling banner when save scheduling fails", async () => {
    const saveBlock = jest.fn().mockResolvedValue({ schedulingError: true });

    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: null,
      saveBlock,
      deleteBlock: jest.fn().mockResolvedValue(undefined),
      reload: jest.fn(),
    });

    renderBlockEditor();

    fireEvent.press(screen.getByText("Initialize Block"));

    await waitFor(() => {
      expect(
        screen.getByText(
          "Block saved. Reminder scheduling didn't complete - we'll retry next time the app opens.",
        ),
      ).toBeTruthy();
    });

    expect(routerModule.router.back).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(4000);
    });

    await waitFor(() => {
      expect(
        screen.queryByText(
          "Block saved. Reminder scheduling didn't complete - we'll retry next time the app opens.",
        ),
      ).toBeNull();
    });
  });

  it("does not navigate back when a save resolves after the editor unmounts", async () => {
    const saveResult = createDeferredPromise<{ schedulingError: boolean }>();
    const saveBlock = jest.fn().mockReturnValue(saveResult.promise);

    useBlocksMock.mockReturnValue({
      blocks: [],
      loading: false,
      error: null,
      saveBlock,
      deleteBlock: jest.fn().mockResolvedValue(undefined),
      reload: jest.fn(),
    });

    const { unmount } = renderBlockEditor();

    fireEvent.press(screen.getByText("Initialize Block"));

    await waitFor(() => {
      expect(saveBlock).toHaveBeenCalledTimes(1);
    });

    unmount();

    await act(async () => {
      saveResult.resolve({ schedulingError: false });
      await saveResult.promise;
    });

    expect(routerModule.router.back).not.toHaveBeenCalled();
  });

  it("deletes an existing block and returns to the previous screen", async () => {
    const deleteBlock = jest.fn().mockResolvedValue(undefined);

    mockRouteId = "block-1";
    useBlocksMock.mockReturnValue({
      blocks: [createBlock()],
      loading: false,
      error: null,
      saveBlock: jest.fn().mockResolvedValue({ schedulingError: false }),
      deleteBlock,
      reload: jest.fn(),
    });

    renderBlockEditor();

    await waitFor(() => {
      expect(screen.getByText("Delete Block")).toBeTruthy();
    });

    fireEvent.press(screen.getByText("Delete Block"));

    await waitFor(() => {
      expect(deleteBlock).toHaveBeenCalledWith("block-1");
    });

    expect(routerModule.router.back).toHaveBeenCalledTimes(1);
  });

  it("does not navigate back when a delete resolves after the editor unmounts", async () => {
    const deleteResult = createDeferredPromise<void>();
    const deleteBlock = jest.fn().mockReturnValue(deleteResult.promise);

    mockRouteId = "block-1";
    useBlocksMock.mockReturnValue({
      blocks: [createBlock()],
      loading: false,
      error: null,
      saveBlock: jest.fn().mockResolvedValue({ schedulingError: false }),
      deleteBlock,
      reload: jest.fn(),
    });

    const { unmount } = renderBlockEditor();

    await waitFor(() => {
      expect(screen.getByText("Delete Block")).toBeTruthy();
    });

    fireEvent.press(screen.getByText("Delete Block"));

    await waitFor(() => {
      expect(deleteBlock).toHaveBeenCalledWith("block-1");
    });

    unmount();

    await act(async () => {
      deleteResult.resolve(undefined);
      await deleteResult.promise;
    });

    expect(routerModule.router.back).not.toHaveBeenCalled();
  });
});
