import { useEffect, useState } from "react";

import type { Block } from "../domain/types";
import { getActiveBlock, getNextBlock } from "../domain/runway";
import { loadBlocks } from "../storage/blocksStorage";

type ActiveBlockSchedule = { block: Block; occurrenceDate: Date } | null;
type NextBlockSchedule = { block: Block; occurrenceDate: Date; minutesUntil: number } | null;

export function useTodaySchedule(): {
  activeBlock: ActiveBlockSchedule;
  nextBlock: NextBlockSchedule;
  loading: boolean;
  error: Error | null;
} {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadSchedule(): Promise<void> {
      try {
        const nextBlocks = await loadBlocks();

        if (!isMounted) {
          return;
        }

        setBlocks(nextBlocks);
        setCurrentTime(new Date());
        setError(null);
        setLoading(false);
      } catch (caughtError) {
        if (!isMounted) {
          return;
        }

        setError(caughtError instanceof Error ? caughtError : new Error("Failed to load blocks."));
        setLoading(false);
      }
    }

    void loadSchedule();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (loading || error !== null) {
      return undefined;
    }

    const refreshTimer = setInterval(() => {
      setCurrentTime(new Date());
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
    loading,
    error,
  };
}
