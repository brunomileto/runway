import { MaterialIcons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryPill } from "../../src/components/CategoryPill";
import { DataLoadError } from "../../src/components/DataLoadError";
import { RunwayStepRow } from "../../src/components/RunwayStepRow";
import { SchedulingErrorBanner } from "../../src/components/SchedulingErrorBanner";
import { SOUNDS } from "../../src/domain/sounds";
import type {
  Block,
  BlockCategory,
  RunwayConfig,
  RunwayStep,
  RunwayStepConfig,
} from "../../src/domain/types";
import { useBlocks } from "../../src/hooks/useBlocks";

type RouteParams = {
  id?: string | string[];
};

type TimeFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

const CATEGORY_ORDER: BlockCategory[] = ["FOCUS", "RECOVERY", "SOCIAL", "ANCHOR"];
const WEEKDAY_OPTIONS = [
  { label: "S", value: 7 },
  { label: "M", value: 1 },
  { label: "T", value: 2 },
  { label: "W", value: 3 },
  { label: "T", value: 4 },
  { label: "F", value: 5 },
  { label: "S", value: 6 },
];

const WEEKDAY_SORT_ORDER = [1, 2, 3, 4, 5, 6, 7];

function createRunwayStepConfig(soundId: string): RunwayStepConfig {
  return {
    enabled: true,
    soundId,
  };
}

function createDraftRunwayConfig(): RunwayConfig {
  return {
    t15: createRunwayStepConfig("gentle-rain"),
    t5: createRunwayStepConfig("soft-chime"),
    t0: createRunwayStepConfig("zen-garden"),
  };
}

function cloneRunwayConfig(config: RunwayConfig): RunwayConfig {
  return {
    t15: { ...config.t15 },
    t5: { ...config.t5 },
    t0: { ...config.t0 },
  };
}

function sortRecurrence(days: number[]): number[] {
  return [...new Set(days)].sort((left, right) => {
    return WEEKDAY_SORT_ORDER.indexOf(left) - WEEKDAY_SORT_ORDER.indexOf(right);
  });
}

function createEmptyDraft(): Block {
  return {
    id: "new",
    title: "",
    category: "FOCUS",
    startTime: "09:00",
    endTime: "10:00",
    recurrence: [1, 2, 3, 4, 5],
    runwayConfig: createDraftRunwayConfig(),
    notificationIds: [],
  };
}

function cloneBlock(block: Block): Block {
  return {
    ...block,
    recurrence: [...block.recurrence],
    runwayConfig: cloneRunwayConfig(block.runwayConfig),
    notificationIds: [...block.notificationIds],
  };
}

function updateBlockDraft(current: Block | null, updater: (draft: Block) => Block): Block | null {
  if (current === null) {
    return current;
  }

  return updater(current);
}

function parseTimeValue(value: string): Date {
  const [hoursText, minutesText] = value.split(":");
  const hours = Number.parseInt(hoursText ?? "0", 10);
  const minutes = Number.parseInt(minutesText ?? "0", 10);

  return new Date(
    2000,
    0,
    1,
    Number.isFinite(hours) ? hours : 0,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0,
  );
}

function formatTimeValue(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

function normalizeParams(params: RouteParams): string | undefined {
  if (typeof params.id === "string") {
    return params.id;
  }

  if (Array.isArray(params.id)) {
    return params.id[0];
  }

  return undefined;
}

function createBlockId(): string {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36);
}

function getRunwayConfigKey(step: RunwayStep): keyof RunwayConfig {
  switch (step) {
    case "T15":
      return "t15";
    case "T5":
      return "t5";
    case "T0":
      return "t0";
  }
}

function getNextRecurrence(recurrence: number[], weekday: number): number[] {
  if (recurrence.includes(weekday)) {
    return recurrence.filter((day) => day !== weekday);
  }

  return [...recurrence, weekday];
}

function TimeField({ label, value, onChange }: Readonly<TimeFieldProps>): React.JSX.Element {
  const [visible, setVisible] = useState<boolean>(false);
  const [pendingValue, setPendingValue] = useState<Date>(() => parseTimeValue(value));

  useEffect(() => {
    if (visible) {
      setPendingValue(parseTimeValue(value));
    }
  }, [value, visible]);

  return (
    <>
      <View className="space-y-3">
        <Text className="font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/50">
          {label}
        </Text>
        <Pressable onPress={() => setVisible(true)}>
          <TextInput
            className="border-b border-outline-variant/30 bg-transparent pb-4 font-headline text-4xl text-primary"
            editable={false}
            onPressIn={() => setVisible(true)}
            value={value}
          />
        </Pressable>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={visible}
        onRequestClose={() => setVisible(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/65 px-4 pb-8"
          onPress={() => setVisible(false)}
        >
          <Pressable
            className="rounded-3xl border border-outline-variant/20 bg-surface-container-high p-4"
            onPress={() => undefined}
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="font-headline text-xl text-on-surface">{label}</Text>
              <Pressable accessibilityRole="button" onPress={() => setVisible(false)}>
                <MaterialIcons name="close" size={20} color="#B8C0C8" />
              </Pressable>
            </View>
            <DateTimePicker
              display="spinner"
              mode="time"
              onChange={(_, selectedDate) => {
                if (selectedDate !== undefined) {
                  setPendingValue(selectedDate);
                }
              }}
              value={pendingValue}
            />
            <View className="mt-4 flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                className="flex-1 rounded-full border border-outline-variant/20 px-5 py-3"
                onPress={() => setVisible(false)}
              >
                <Text className="text-center font-label text-xs uppercase tracking-widest text-on-surface-variant">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                className="flex-1 rounded-full bg-primary px-5 py-3"
                onPress={() => {
                  onChange(formatTimeValue(pendingValue));
                  setVisible(false);
                }}
              >
                <Text className="text-center font-label text-xs uppercase tracking-widest text-background">
                  Done
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function getRouteButtonClassName(active: boolean): string {
  return active ? "text-primary font-bold" : "text-on-surface-variant/40";
}

export default function BlockEditorScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<RouteParams>();
  const blockId = useMemo(() => normalizeParams(params), [params]);
  const { blocks, deleteBlock, loading, reload, saveBlock } = useBlocks();
  const [draft, setDraft] = useState<Block | null>(null);
  const [schedulingErrorVisible, setSchedulingErrorVisible] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const initializedIdRef = useRef<string | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const activeBlockId = draft?.id ?? blockId;
  const isNewDraft = activeBlockId === "new";

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (loading || blockId === undefined || initializedIdRef.current === blockId) {
      return;
    }

    if (blockId === "new") {
      setDraft(createEmptyDraft());
      initializedIdRef.current = blockId;

      return;
    }

    const existingBlock = blocks.find((block) => block.id === blockId);

    if (existingBlock === undefined) {
      setDraft(null);
      initializedIdRef.current = blockId;

      return;
    }

    setDraft(cloneBlock(existingBlock));
    initializedIdRef.current = blockId;
  }, [blockId, blocks, loading]);

  const isEditingExistingBlock =
    activeBlockId !== undefined && activeBlockId !== "new" && draft !== null;

  function updateStepConfig(step: RunwayStep, nextConfig: Partial<RunwayStepConfig>): void {
    const stepKey = getRunwayConfigKey(step);

    setDraft((currentDraft) =>
      updateBlockDraft(currentDraft, (draftBlock) => ({
        ...draftBlock,
        runwayConfig: {
          ...draftBlock.runwayConfig,
          [stepKey]: {
            ...draftBlock.runwayConfig[stepKey],
            ...nextConfig,
          },
        },
      })),
    );
  }

  function updateRecurrence(weekday: number): void {
    setDraft((currentDraft) =>
      updateBlockDraft(currentDraft, (draftBlock) => {
        return {
          ...draftBlock,
          recurrence: sortRecurrence(getNextRecurrence(draftBlock.recurrence, weekday)),
        };
      }),
    );
  }

  function updateCategory(category: BlockCategory): void {
    setDraft((currentDraft) =>
      updateBlockDraft(currentDraft, (draftBlock) => ({
        ...draftBlock,
        category,
      })),
    );
  }

  async function handleSave(): Promise<void> {
    if (draft === null) {
      return;
    }

    setSaving(true);
    setSchedulingErrorVisible(false);

    const blockToSave: Block =
      draft.id === "new"
        ? {
            ...draft,
            id: createBlockId(),
          }
        : draft;

    try {
      const result = await saveBlock(blockToSave);

      if (!isMountedRef.current) {
        return;
      }

      setDraft(blockToSave);

      if (result.schedulingError) {
        setSchedulingErrorVisible(true);

        return;
      }

      router.back();
    } catch (caughtError) {
      console.error("Failed to save block", caughtError);
    } finally {
      if (isMountedRef.current) {
        setSaving(false);
      }
    }
  }

  async function handleDelete(): Promise<void> {
    if (draft === null || draft.id === "new") {
      return;
    }

    await deleteBlock(draft.id);

    if (!isMountedRef.current) {
      return;
    }

    router.back();
  }

  if (!loading && draft === null) {
    return <DataLoadError onRetry={reload} />;
  }

  if (draft === null) {
    return <View className="flex-1 bg-background" />;
  }

  return (
    <View className="flex-1 bg-background">
      <SchedulingErrorBanner
        onDismiss={() => {
          setSchedulingErrorVisible(false);
        }}
        visible={schedulingErrorVisible}
      />

      <View
        className="absolute left-0 right-0 top-0 z-50 flex-row items-center justify-between border-b border-outline-variant/20 bg-[#0B0D10]/80 px-6 backdrop-blur-xl"
        style={{ height: 64 + insets.top }}
      >
        <Pressable accessibilityRole="button" onPress={() => undefined}>
          <MaterialIcons name="menu" size={24} color="#7FA8FF" />
        </Pressable>
        <Text className="ml-4 font-headline text-xl font-bold tracking-[0.1em] text-on-surface">
          RUNWAY
        </Text>
        <View className="h-8 w-8 rounded-full bg-surface-container-high ring-1 ring-outline-variant/30" />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingBottom: 128 + insets.bottom,
          paddingTop: 96 + insets.top,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-2xl px-6 pb-12">
          <View className="mb-12">
            <Text className="mb-3 font-label text-[11px] uppercase tracking-[0.2em] text-primary">
              {isNewDraft ? "New Sequence" : "Edit Sequence"}
            </Text>
            <Text className="mb-6 font-headline text-5xl font-bold tracking-tighter text-on-surface">
              {isNewDraft ? "Create Block" : "Edit Block"}
            </Text>
            <Text className="max-w-md font-body leading-relaxed text-on-surface-variant/80">
              Define your intentional window of focus. Set the duration and your sensory cues for a
              smooth transition.
            </Text>
          </View>

          <View className="space-y-12">
            <View className="border-b border-outline-variant/30 pb-4">
              <Text className="ml-1 font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/50">
                Title
              </Text>
              <TextInput
                className="bg-transparent text-3xl font-headline text-on-surface placeholder:text-on-surface-variant/10"
                onChangeText={(text) => {
                  setDraft((currentDraft) =>
                    updateBlockDraft(currentDraft, (draftBlock) => ({
                      ...draftBlock,
                      title: text,
                    })),
                  );
                }}
                placeholder="Focus: Editorial Research"
                value={draft.title}
              />
            </View>

            <View className="space-y-4">
              <Text className="ml-1 font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/50">
                Category
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-3">
                  {CATEGORY_ORDER.map((category) => (
                    <CategoryPill
                      key={category}
                      category={category}
                      onPress={() => {
                        updateCategory(category);
                      }}
                      selected={draft.category === category}
                    />
                  ))}
                </View>
              </ScrollView>
            </View>

            <View className="flex-row gap-8 py-2">
              <View className="flex-1">
                <TimeField
                  label="Start Time"
                  onChange={(value) => {
                    setDraft((currentDraft) =>
                      updateBlockDraft(currentDraft, (draftBlock) => ({
                        ...draftBlock,
                        startTime: value,
                      })),
                    );
                  }}
                  value={draft.startTime}
                />
              </View>
              <View className="flex-1">
                <TimeField
                  label="End Time"
                  onChange={(value) => {
                    setDraft((currentDraft) =>
                      updateBlockDraft(currentDraft, (draftBlock) => ({
                        ...draftBlock,
                        endTime: value,
                      })),
                    );
                  }}
                  value={draft.endTime}
                />
              </View>
            </View>

            <View className="space-y-4">
              <Text className="ml-1 font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/50">
                Recurrence
              </Text>
              <View className="flex-row items-center justify-between max-w-sm">
                {WEEKDAY_OPTIONS.map((weekday) => {
                  const selected = draft.recurrence.includes(weekday.value);
                  const weekdayClassName = selected
                    ? "border-primary bg-primary/10"
                    : "border-outline-variant/30";
                  const weekdayTextClassName = selected
                    ? "text-primary font-bold"
                    : "text-on-surface-variant/60";

                  return (
                    <Pressable
                      key={`${weekday.label}-${weekday.value}`}
                      accessibilityRole="button"
                      className={`h-9 w-9 items-center justify-center rounded-full border text-[11px] font-label ${weekdayClassName}`}
                      onPress={() => {
                        updateRecurrence(weekday.value);
                      }}
                    >
                      <Text className={weekdayTextClassName}>{weekday.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="space-y-8 pt-4">
              <View className="mb-2 flex-row items-end justify-between border-b border-outline-variant/30 pb-4">
                <Text className="font-headline text-2xl">Runway Cues</Text>
                <Text className="font-label text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/40">
                  Sensory Triggers
                </Text>
              </View>
              <RunwayStepRow
                config={draft.runwayConfig.t15}
                onSoundChange={(soundId) => {
                  updateStepConfig("T15", { soundId });
                }}
                onToggle={(enabled) => {
                  updateStepConfig("T15", { enabled });
                }}
                sounds={SOUNDS}
                step="T15"
              />
              <RunwayStepRow
                config={draft.runwayConfig.t5}
                onSoundChange={(soundId) => {
                  updateStepConfig("T5", { soundId });
                }}
                onToggle={(enabled) => {
                  updateStepConfig("T5", { enabled });
                }}
                sounds={SOUNDS}
                step="T5"
              />
              <RunwayStepRow
                config={draft.runwayConfig.t0}
                onSoundChange={(soundId) => {
                  updateStepConfig("T0", { soundId });
                }}
                onToggle={(enabled) => {
                  updateStepConfig("T0", { enabled });
                }}
                sounds={SOUNDS}
                step="T0"
              />
            </View>

            <View className="pt-12">
              <Pressable
                accessibilityRole="button"
                className="h-16 w-full items-center justify-center rounded-full bg-primary active:scale-[0.98]"
                disabled={saving}
                onPress={() => {
                  void handleSave();
                }}
              >
                <Text className="font-bold text-lg tracking-tight text-background">
                  {isNewDraft ? "Initialize Block" : "Save Changes"}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                className="mt-4 h-8 items-center justify-center"
                onPress={() => {
                  router.back();
                }}
              >
                <Text className="font-label text-[10px] uppercase tracking-[0.3em] text-on-surface-variant/40">
                  Discard Draft
                </Text>
              </Pressable>

              {isEditingExistingBlock ? (
                <Pressable
                  accessibilityRole="button"
                  className="mt-4 items-center justify-center"
                  onPress={() => {
                    void handleDelete();
                  }}
                >
                  <Text className="font-label text-[10px] uppercase tracking-widest text-error-dim">
                    Delete Block
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        className="absolute bottom-0 left-0 right-0 z-50 flex-row items-center justify-around border-t border-outline-variant/20 bg-background/80 px-4 backdrop-blur-xl"
        style={{ height: 80 + insets.bottom, paddingBottom: Math.max(insets.bottom, 12) }}
      >
        {[
          { label: "Now", route: "/now" as Href, icon: "timer" as const, active: false },
          { label: "Blocks", route: "/blocks" as Href, icon: "grid-view" as const, active: true },
          {
            label: "Weekly",
            route: "/weekly" as Href,
            icon: "calendar-view-week" as const,
            active: false,
          },
          { label: "Sounds", route: "/sounds" as Href, icon: "audiotrack" as const, active: false },
        ].map((tab) => (
          <Pressable
            key={tab.label}
            className="items-center justify-center"
            onPress={() => {
              router.replace(tab.route);
            }}
          >
            <MaterialIcons
              name={tab.icon}
              size={24}
              color={tab.active ? "#7FA8FF" : "rgba(167, 171, 179, 0.4)"}
            />
            <Text
              className={`mt-1 font-label text-[10px] uppercase tracking-[0.15em] ${getRouteButtonClassName(tab.active)}`}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
