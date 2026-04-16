import { useCallback, useEffect, useRef, useState } from "react";

import type { Block } from "../domain/types";
import { getActiveBlock, getNextBlock } from "../domain/runway";
import { loadBlocks } from "../storage/blocksStorage";
import { subscribeToBlocksChanges } from "../storage/blocksChangeSignal";

type ActiveBlockSchedule = { block: Block; occurrenceDate: Date } | null;
type NextBlockSchedule = { block: Block; occurrenceDate: Date; minutesUntil: number } | null;

function createCurrentTimeSnapshot(): Date {
  const now = new Date();

  now.setMilliseconds(0);

  return now;
}

export function useTodaySchedule(): {
  activeBlock: ActiveBlockSchedule;
  nextBlock: NextBlockSchedule;
  currentTime: Date;
  loading: boolean;
  error: Error | null;
} {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [currentTime, setCurrentTime] = useState<Date>(() => createCurrentTimeSnapshot());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const loadRequestIdRef = useRef<number>(0);

  const loadSchedule = useCallback(async (): Promise<void> => {
    const requestId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = requestId;

    try {
      const nextBlocks = await loadBlocks();

      if (!isMountedRef.current || requestId !== loadRequestIdRef.current) {
        return;
      }

      setBlocks(nextBlocks);
      setCurrentTime(createCurrentTimeSnapshot());
      setError(null);
      setLoading(false);
    } catch (caughtError) {
      if (!isMountedRef.current || requestId !== loadRequestIdRef.current) {
        return;
      }

      setCurrentTime(createCurrentTimeSnapshot());
      setError(caughtError instanceof Error ? caughtError : new Error("Failed to load blocks."));
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    void loadSchedule();

    return () => {
      isMountedRef.current = false;
    };
  }, [loadSchedule]);

  useEffect(() => {
    return subscribeToBlocksChanges(() => {
      void loadSchedule();
    });
  }, [loadSchedule]);

  useEffect(() => {
    if (loading || error !== null) {
      return undefined;
    }

    const refreshTimer = setInterval(() => {
      setCurrentTime(createCurrentTimeSnapshot());
    }, 30000);

    return () => {
      clearInterval(refreshTimer);
    };
  }, [error, loading]);

  const activeBlock = getActiveBlock(blocks, currentTime);
  const nextBlock = getNextBlock(blocks, currentTime);

  return {
    activeBlock,
    nextBlock,
    currentTime,
    loading,
    error,
  };
}
