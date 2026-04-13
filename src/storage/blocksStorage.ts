import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Block } from "../domain/types";

const BLOCKS_STORAGE_KEY = "runway:blocks";

type StorageReadError = Error & {
  code: "STORAGE_READ";
};

type StorageWriteError = Error & {
  code: "STORAGE_WRITE";
};

function createStorageReadError(cause: unknown): StorageReadError {
  const error = new Error("Failed to load blocks.") as StorageReadError;
  error.code = "STORAGE_READ";
  error.cause = cause;

  return error;
}

function createStorageWriteError(cause: unknown): StorageWriteError {
  const error = new Error("Failed to save blocks.") as StorageWriteError;
  error.code = "STORAGE_WRITE";
  error.cause = cause;

  return error;
}

export async function loadBlocks(): Promise<Block[]> {
  let rawBlocks: string | null;

  try {
    rawBlocks = await AsyncStorage.getItem(BLOCKS_STORAGE_KEY);
  } catch (error) {
    throw createStorageReadError(error);
  }

  if (rawBlocks === null) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawBlocks) as unknown;

    if (Array.isArray(parsed)) {
      return parsed as Block[];
    }
  } catch {
    return [];
  }

  return [];
}

export async function saveBlocks(blocks: Block[]): Promise<void> {
  try {
    await AsyncStorage.setItem(BLOCKS_STORAGE_KEY, JSON.stringify(blocks));
  } catch (error) {
    throw createStorageWriteError(error);
  }
}

export async function loadBlockById(id: string): Promise<Block | null> {
  const blocks = await loadBlocks();

  return blocks.find((block) => block.id === id) ?? null;
}
