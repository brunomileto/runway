import { useCallback, useEffect, useRef, useState } from "react";

import { buildNotificationRequests, expandRecurrence } from "../domain/runway";
import type { Block, NotificationResult } from "../domain/types";
import * as notificationService from "../notifications/notificationService";
import { loadBlocks, saveBlocks as persistBlocks } from "../storage/blocksStorage";
import { notifyBlocksChanged, subscribeToBlocksChanges } from "../storage/blocksChangeSignal";

type UseBlocksResult = {
  blocks: Block[];
  loading: boolean;
  error: Error | null;
  saveBlock: (block: Block) => Promise<{ schedulingError: boolean }>;
  deleteBlock: (id: string) => Promise<void>;
  reload: () => void;
};

function createNextBlocksState(currentBlocks: Block[], blockToUpsert: Block): Block[] {
  const nextBlocks = [...currentBlocks];
  const blockIndex = nextBlocks.findIndex((block) => block.id === blockToUpsert.id);

  if (blockIndex >= 0) {
    nextBlocks[blockIndex] = blockToUpsert;
  } else {
    nextBlocks.push(blockToUpsert);
  }

  return nextBlocks;
}

async function cancelStoredNotifications(block: Block | undefined): Promise<void> {
  if (block === undefined) {
    return;
  }

  try {
    await notificationService.cancelNotifications(block.notificationIds);
  } catch (error) {
    console.warn("Failed to cancel notifications for block", block.id, error);
  }
}

async function loadBlocksSafely(): Promise<Block[]> {
  return loadBlocks();
}

export function useBlocks(): UseBlocksResult {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const blocksChangeSourceRef = useRef<symbol>(Symbol("useBlocks"));
  const loadRequestIdRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  const loadBlocksFromStorage = useCallback(async (): Promise<void> => {
    const requestId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = requestId;

    if (!isMountedRef.current) {
      return;
    }

    setLoading(true);

    try {
      const nextBlocks = await loadBlocksSafely();

      if (!isMountedRef.current || requestId !== loadRequestIdRef.current) {
        return;
      }

      setBlocks(nextBlocks);
      setError(null);
    } catch (caughtError) {
      if (!isMountedRef.current || requestId !== loadRequestIdRef.current) {
        return;
      }

      setError(caughtError instanceof Error ? caughtError : new Error("Failed to load blocks."));
    } finally {
      if (isMountedRef.current && requestId === loadRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void loadBlocksFromStorage();

    return () => {
      isMountedRef.current = false;
    };
  }, [loadBlocksFromStorage]);

  useEffect(() => {
    const unsubscribe = subscribeToBlocksChanges((source) => {
      if (source !== blocksChangeSourceRef.current) {
        void loadBlocksFromStorage();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [loadBlocksFromStorage]);

  const reload = useCallback((): void => {
    void loadBlocksFromStorage();
  }, [loadBlocksFromStorage]);

  async function saveBlock(block: Block): Promise<{ schedulingError: boolean }> {
    const currentBlocks = await loadBlocksSafely();
    const nextOccurrenceDates = expandRecurrence(block, new Date(), 7);
    const notificationResults: NotificationResult[] = [];

    const existingBlock = currentBlocks.find((current) => current.id === block.id);

    await cancelStoredNotifications(existingBlock);

    for (const occurrenceDate of nextOccurrenceDates) {
      const notificationRequests = buildNotificationRequests(block, occurrenceDate);

      for (const request of notificationRequests) {
        notificationResults.push(await notificationService.scheduleNotification(request));
      }
    }

    const notificationIds = notificationResults
      .filter((result) => result.success)
      .map((result) => result.notificationId);
    const updatedBlock: Block = {
      ...block,
      notificationIds,
    };
    const nextBlocks = createNextBlocksState(currentBlocks, updatedBlock);

    await persistBlocks(nextBlocks);
    setBlocks(nextBlocks);
    setError(null);
    notifyBlocksChanged(blocksChangeSourceRef.current);

    return {
      schedulingError: notificationResults.some((result) => !result.success),
    };
  }

  async function deleteBlock(id: string): Promise<void> {
    const currentBlocks = await loadBlocksSafely();
    const blockToDelete = currentBlocks.find((block) => block.id === id);

    await cancelStoredNotifications(blockToDelete);

    const nextBlocks = currentBlocks.filter((block) => block.id !== id);

    await persistBlocks(nextBlocks);
    setBlocks(nextBlocks);
    setError(null);
    notifyBlocksChanged(blocksChangeSourceRef.current);
  }

  return {
    blocks,
    loading,
    error,
    saveBlock,
    deleteBlock,
    reload,
  };
}
