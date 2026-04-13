import type {
  Block,
  NotificationRequest,
  RunwayConfig,
  RunwayStep,
  RunwayStepConfig,
} from "./types";

type StepTimingMap = Record<RunwayStep, Date>;

const MINUTES_IN_DAY = 24 * 60;
const STEP_ORDER: RunwayStep[] = ["T15", "T5", "T0"];
const STEP_CONFIG_KEY_BY_STEP: Record<RunwayStep, keyof RunwayConfig> = {
  T15: "t15",
  T5: "t5",
  T0: "t0",
};

function parseTimeParts(time: string): { hours: number; minutes: number } {
  const [hoursText, minutesText] = time.split(":");
  const hours = Number.parseInt(hoursText ?? "0", 10);
  const minutes = Number.parseInt(minutesText ?? "0", 10);

  return {
    hours: Number.isFinite(hours) ? hours : 0,
    minutes: Number.isFinite(minutes) ? minutes : 0,
  };
}

function createLocalDate(baseDate: Date, time: string): Date {
  const { hours, minutes } = parseTimeParts(time);

  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    hours,
    minutes,
    0,
    0,
  );
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function getIsoWeekday(date: Date): number {
  return ((date.getDay() + 6) % 7) + 1;
}

function getStepConfig(block: Block, step: RunwayStep): RunwayStepConfig {
  return block.runwayConfig[STEP_CONFIG_KEY_BY_STEP[step]];
}

export function expandRecurrence(block: Block, fromDate: Date, days: number): Date[] {
  if (days <= 0) {
    return [];
  }

  const occurrences: Date[] = [];
  const recurrenceDays = [...new Set(block.recurrence)].filter((day) => day >= 1 && day <= 7);
  const dayStart = startOfDay(fromDate);

  for (let offset = 0; offset < days; offset += 1) {
    const occurrenceDay = new Date(dayStart);
    occurrenceDay.setDate(dayStart.getDate() + offset);

    if (!recurrenceDays.includes(getIsoWeekday(occurrenceDay))) {
      continue;
    }

    occurrences.push(createLocalDate(occurrenceDay, block.startTime));
  }

  return occurrences.sort((left, right) => left.getTime() - right.getTime());
}

export function getRunwayStepTimes(block: Block, occurrenceDate: Date): StepTimingMap {
  const endTime = createLocalDate(occurrenceDate, block.endTime);
  const t15 = new Date(endTime);
  t15.setMinutes(t15.getMinutes() - 15);

  const t5 = new Date(endTime);
  t5.setMinutes(t5.getMinutes() - 5);

  return {
    T15: t15,
    T5: t5,
    T0: endTime,
  };
}

export function getActiveBlock(
  blocks: Block[],
  now: Date,
): { block: Block; occurrenceDate: Date } | null {
  const activeOccurrences = blocks
    .map((block) => {
      const occurrences = expandRecurrence(block, now, 1);

      if (occurrences.length === 0) {
        return null;
      }

      const occurrenceDate = occurrences[0];
      const stepTimes = getRunwayStepTimes(block, occurrenceDate);
      const startTime = occurrenceDate.getTime();
      const endTime = stepTimes.T0.getTime();

      if (now.getTime() < startTime || now.getTime() >= endTime) {
        return null;
      }

      return { block, occurrenceDate };
    })
    .filter((candidate): candidate is { block: Block; occurrenceDate: Date } => candidate !== null)
    .sort((left, right) => left.occurrenceDate.getTime() - right.occurrenceDate.getTime());

  return activeOccurrences.length > 0 ? activeOccurrences[0] : null;
}

export function getNextBlock(
  blocks: Block[],
  now: Date,
): { block: Block; occurrenceDate: Date; minutesUntil: number } | null {
  const searchWindowEnd = new Date(now.getTime() + MINUTES_IN_DAY * 60 * 1000);
  const candidates = blocks
    .flatMap((block) =>
      expandRecurrence(block, now, 2).map((occurrenceDate) => ({
        block,
        occurrenceDate,
      })),
    )
    .filter(({ occurrenceDate }) => {
      const occurrenceTime = occurrenceDate.getTime();

      return occurrenceTime > now.getTime() && occurrenceTime <= searchWindowEnd.getTime();
    })
    .sort((left, right) => left.occurrenceDate.getTime() - right.occurrenceDate.getTime());

  if (candidates.length === 0) {
    return null;
  }

  const nextOccurrence = candidates[0];

  return {
    block: nextOccurrence.block,
    occurrenceDate: nextOccurrence.occurrenceDate,
    minutesUntil: Math.round((nextOccurrence.occurrenceDate.getTime() - now.getTime()) / 60000),
  };
}

export function buildNotificationRequests(
  block: Block,
  occurrenceDate: Date,
): NotificationRequest[] {
  const now = new Date();
  const stepTimes = getRunwayStepTimes(block, occurrenceDate);
  const requestConfig: Array<{
    step: RunwayStep;
    title: string;
    body: string;
  }> = [
    {
      step: "T15",
      title: "Transition in 15 minutes",
      body: `${block.title} — time to start wrapping up.`,
    },
    {
      step: "T5",
      title: "5 minutes remaining",
      body: `${block.title} — complete your current task.`,
    },
    {
      step: "T0",
      title: "Time to shift",
      body: `${block.title} — your runway is complete. Move now.`,
    },
  ];

  return STEP_ORDER.flatMap((step) => {
    const stepConfig = getStepConfig(block, step);
    const stepTime = stepTimes[step];
    const requestTemplate = requestConfig.find((request) => request.step === step);

    if (
      !stepConfig.enabled ||
      requestTemplate === undefined ||
      stepTime.getTime() <= now.getTime()
    ) {
      return [];
    }

    return [
      {
        blockId: block.id,
        step,
        scheduledAt: stepTime.toISOString(),
        soundId: stepConfig.soundId,
        title: requestTemplate.title,
        body: requestTemplate.body,
      },
    ];
  });
}
