import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Block } from "../../src/domain/types";
import { loadBlockById, loadBlocks, saveBlocks } from "../../src/storage/blocksStorage";

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

const getItemMock = jest.mocked(AsyncStorage.getItem);
const setItemMock = jest.mocked(AsyncStorage.setItem);

const SAVED_BLOCKS: Block[] = [
  {
    id: "block-1",
    title: "Deep Synthesis",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:00",
    recurrence: [1, 3, 5],
    runwayConfig: {
      t15: { enabled: true, soundId: "sound-t15" },
      t5: { enabled: true, soundId: "sound-t5" },
      t0: { enabled: true, soundId: "sound-t0" },
    },
    notificationIds: ["notification-1"],
  },
];

describe("blocksStorage", () => {
  let storedValue: string | null;

  beforeEach(() => {
    jest.clearAllMocks();
    storedValue = null;

    getItemMock.mockImplementation(async () => storedValue);
    setItemMock.mockImplementation(async (_key, value) => {
      storedValue = value;
    });
  });

  it("returns an empty array when no blocks are stored", async () => {
    getItemMock.mockResolvedValueOnce(null);

    await expect(loadBlocks()).resolves.toEqual([]);
  });

  it("returns persisted blocks when valid JSON exists", async () => {
    getItemMock.mockResolvedValueOnce(JSON.stringify(SAVED_BLOCKS));

    await expect(loadBlocks()).resolves.toEqual(SAVED_BLOCKS);
  });

  it("returns an empty array when stored JSON is malformed", async () => {
    getItemMock.mockResolvedValueOnce("{invalid");

    await expect(loadBlocks()).resolves.toEqual([]);
  });

  it("surfaces storage read failures with the STORAGE_READ code", async () => {
    const readError = new Error("disk error");
    getItemMock.mockRejectedValueOnce(readError);

    await expect(loadBlocks()).rejects.toMatchObject({
      code: "STORAGE_READ",
      cause: readError,
    });
  });

  it("persists blocks under the runway blocks key", async () => {
    setItemMock.mockResolvedValueOnce();

    await expect(saveBlocks(SAVED_BLOCKS)).resolves.toBeUndefined();

    expect(setItemMock).toHaveBeenCalledWith("runway:blocks", JSON.stringify(SAVED_BLOCKS));
  });

  it("surfaces storage write failures with the STORAGE_WRITE code", async () => {
    const writeError = new Error("disk full");
    setItemMock.mockRejectedValueOnce(writeError);

    await expect(saveBlocks(SAVED_BLOCKS)).rejects.toMatchObject({
      code: "STORAGE_WRITE",
      cause: writeError,
    });
  });

  it("round-trips canonical blocks through storage and returns null for missing ids", async () => {
    await expect(saveBlocks(SAVED_BLOCKS)).resolves.toBeUndefined();
    await expect(loadBlocks()).resolves.toEqual(SAVED_BLOCKS);
    await expect(loadBlockById("block-1")).resolves.toEqual(SAVED_BLOCKS[0]);
    await expect(loadBlockById("missing-block")).resolves.toBeNull();
  });
});
