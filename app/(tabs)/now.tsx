import { useContext, useEffect, useState } from "react";

import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { getRunwayStepTimes } from "../../src/domain/runway";
import { RunwayStepBadge } from "../../src/components/RunwayStepBadge";
import { useTodaySchedule } from "../../src/hooks/useTodaySchedule";

const STEP_ORDER: Array<"T15" | "T5" | "T0"> = ["T15", "T5", "T0"];
const RING_SIZE = 256;
const RING_DASHARRAY = 1000;
const DISPLAY_TICK_MS = 1000;

function formatRemainingTime(milliseconds: number): string {
  const safeMilliseconds = Math.max(0, milliseconds);
  const totalSeconds = Math.floor(safeMilliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

function parseTimeOnDate(date: Date, time: string): Date {
  const [hoursText, minutesText] = time.split(":");
  const hours = Number.parseInt(hoursText ?? "0", 10);
  const minutes = Number.parseInt(minutesText ?? "0", 10);

  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    Number.isFinite(hours) ? hours : 0,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0,
  );
}

function formatDurationMinutes(startTime: Date, endTime: Date): string {
  const durationMinutes = Math.max(
    0,
    Math.round((endTime.getTime() - startTime.getTime()) / 60000),
  );

  return `${durationMinutes}m`;
}

function getCountdownDashOffset(
  activeBlockStart: Date | null,
  activeBlockEnd: Date | null,
  now: Date,
): number {
  if (activeBlockStart === null || activeBlockEnd === null) {
    return RING_DASHARRAY;
  }

  const durationMs = Math.max(1, activeBlockEnd.getTime() - activeBlockStart.getTime());
  const elapsedMs = Math.max(0, now.getTime() - activeBlockStart.getTime());
  const elapsedFraction = Math.min(1, elapsedMs / durationMs);

  return Math.max(0, Math.min(RING_DASHARRAY, elapsedFraction * RING_DASHARRAY));
}

function createDisplayTime(baseTime: Date, anchorTimestamp: number): Date {
  const elapsedMs = Math.max(0, Date.now() - anchorTimestamp);

  return new Date(baseTime.getTime() + elapsedMs);
}

function renderCountdownRing(offset: number): React.JSX.Element {
  return (
    <Svg
      height={RING_SIZE}
      style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-90deg" }] }]}
      viewBox="0 0 100 100"
      width={RING_SIZE}
    >
      <Circle
        cx={50}
        cy={50}
        fill="transparent"
        r={48}
        stroke="rgba(127, 168, 255, 0.4)"
        strokeDasharray={RING_DASHARRAY}
        strokeDashoffset={offset}
        strokeLinecap="round"
        strokeOpacity={offset >= RING_DASHARRAY ? 0 : 1}
        strokeWidth={2}
      />
    </Svg>
  );
}

export default function NowScreen(): React.JSX.Element {
  const { activeBlock, nextBlock, currentTime, loading, error } = useTodaySchedule();
  const insets =
    useContext(SafeAreaInsetsContext) ?? ({ top: 0, bottom: 0, left: 0, right: 0 } as const);
  const [displayAnchorTimestamp, setDisplayAnchorTimestamp] = useState<number>(() => Date.now());
  const [displayTime, setDisplayTime] = useState<Date>(() =>
    createDisplayTime(currentTime, Date.now()),
  );

  useEffect(() => {
    const nextAnchorTimestamp = Date.now();

    setDisplayAnchorTimestamp(nextAnchorTimestamp);
    setDisplayTime(createDisplayTime(currentTime, nextAnchorTimestamp));
  }, [currentTime]);

  useEffect(() => {
    if (loading || error !== null) {
      return undefined;
    }

    const timer = setInterval(() => {
      setDisplayTime(createDisplayTime(currentTime, displayAnchorTimestamp));
    }, DISPLAY_TICK_MS);

    return () => {
      clearInterval(timer);
    };
  }, [currentTime, displayAnchorTimestamp, error, loading]);

  const stepTimes =
    activeBlock === null ? null : getRunwayStepTimes(activeBlock.block, activeBlock.occurrenceDate);
  const activeStepStatuses = STEP_ORDER.map((step) => {
    if (stepTimes === null) {
      return { step, status: "pending" as const };
    }

    const stepTime = stepTimes[step];
    const activeWindowStart = stepTime.getTime() - 60000;

    if (displayTime.getTime() >= stepTime.getTime()) {
      return { step, status: "done" as const };
    }

    if (displayTime.getTime() >= activeWindowStart) {
      return { step, status: "active" as const };
    }

    return { step, status: "pending" as const };
  });

  const activeBlockStart = activeBlock?.occurrenceDate ?? null;
  const activeBlockEnd = stepTimes?.T0 ?? null;
  const countdownOffset = getCountdownDashOffset(activeBlockStart, activeBlockEnd, displayTime);
  const countdownRemainingMs =
    activeBlockStart === null || activeBlockEnd === null
      ? null
      : Math.max(0, activeBlockEnd.getTime() - displayTime.getTime());
  const showEmptyActiveState = !loading && error === null && activeBlock === null;
  const showEmptyNextState = !loading && error === null && nextBlock === null;
  const countdownDisplay =
    countdownRemainingMs === null ? "--:--" : formatRemainingTime(countdownRemainingMs);

  let activeTitle = "";
  if (!loading && error === null) {
    activeTitle = activeBlock === null ? "No active block" : activeBlock.block.title;
  }

  let nextBlockContent: React.JSX.Element | null = null;
  if (showEmptyNextState) {
    nextBlockContent = (
      <Text className="font-body text-sm italic text-on-surface-variant">
        Nothing scheduled today.
      </Text>
    );
  } else if (nextBlock !== null) {
    nextBlockContent = (
      <View className="gap-8">
        <View className="mb-8 flex-row items-start justify-between">
          <View className="flex-1 pr-8">
            <Text className="font-label text-[10px] uppercase tracking-[0.3em] text-on-surface-variant/60">
              Coming Up Next
            </Text>
            <Text className="mt-2 font-headline text-4xl font-bold italic text-on-surface">
              {nextBlock.block.title}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-right font-label text-[10px] uppercase tracking-[0.1em] text-on-surface-variant/60">
              Duration
            </Text>
            <Text className="text-right font-headline text-xl text-warm-sand">
              {formatDurationMinutes(
                nextBlock.occurrenceDate,
                parseTimeOnDate(nextBlock.occurrenceDate, nextBlock.block.endTime),
              )}
            </Text>
          </View>
        </View>
        <View className="flex-col items-start gap-8">
          <View className="h-20 w-full rounded-sm bg-surface-container opacity-40" />
          <Text className="max-w-sm font-body text-sm italic leading-relaxed text-on-surface-variant/80">
            {nextBlock.block.title}. Starting at {nextBlock.block.startTime}.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-charcoal">
      <View
        className="absolute left-0 right-0 top-0 z-50 flex-row items-center justify-between border-b border-outline-variant/10 bg-charcoal/80 px-6 backdrop-blur-xl"
        style={{ height: 64 + insets.top, paddingTop: insets.top }}
      >
        <View className="flex-row items-center gap-4">
          <Pressable hitSlop={12} onPress={() => undefined}>
            <MaterialIcons name="menu" size={24} color="rgba(225, 226, 230, 0.7)" />
          </Pressable>
          <Text className="font-headline text-2xl font-bold tracking-[-0.02em] text-on-surface">
            RUNWAY
          </Text>
        </View>
        <View className="h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-outline-variant/30 bg-surface-container">
          <Text className="font-label text-[12px] uppercase tracking-[0.2em] text-on-surface-variant/60">
            R
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingTop: 96 + insets.top,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-2xl items-center gap-12">
          <View className="items-center gap-2">
            <Text className="font-label text-[11px] uppercase tracking-[0.3em] text-on-surface-variant/60">
              Current Session Flow
            </Text>
            <Text className="text-center font-headline text-5xl font-bold tracking-tighter text-on-surface">
              {activeTitle}
            </Text>
            {showEmptyActiveState ? (
              <Text className="text-center font-body text-base italic text-on-surface-variant">
                Your next block starts soon.
              </Text>
            ) : null}
          </View>

          <View className="relative items-center justify-center py-8">
            <View className="absolute h-64 w-64 rounded-full bg-calm-blue/5 blur-[80px]" />
            <View className="relative h-64 w-64 items-center justify-center rounded-full border-[1.5px] border-outline-variant/30">
              <View className="absolute inset-0">{renderCountdownRing(countdownOffset)}</View>
              <View className="z-10 items-center">
                <Text className="font-headline text-6xl font-light text-warm-sand">
                  {countdownDisplay}
                </Text>
                <Text className="mt-2 font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/80">
                  Minutes Remaining
                </Text>
              </View>
            </View>
          </View>

          <View className="relative w-full max-w-lg px-4">
            <View className="absolute left-[15%] right-[15%] top-[20px] z-0 h-px bg-outline-variant/20" />
            <View className="flex-row">
              {activeStepStatuses.map(({ step, status }) => (
                <RunwayStepBadge key={step} step={step} status={status} />
              ))}
            </View>
          </View>
        </View>

        <View className="mt-32 w-full max-w-lg border-t border-outline-variant/10 pt-12">
          {nextBlockContent}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    alignItems: "center",
    paddingBottom: 128,
    paddingHorizontal: 24,
  },
});
