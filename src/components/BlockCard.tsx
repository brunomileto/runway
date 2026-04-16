import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import type { Block, BlockCategory } from "../domain/types";

type BlockCardProps = {
  block: Block;
  onPress: () => void;
};

type BlockCardMeta = {
  icon: keyof typeof MaterialIcons.glyphMap;
  iconColor: string;
};

type BlockCardContentProps = Readonly<{
  block: Block;
  durationMinutes: number;
  pressed: boolean;
}>;

const CARD_META: Record<BlockCategory, BlockCardMeta> = {
  FOCUS: {
    icon: "psychology",
    iconColor: "#AEC6FF",
  },
  RECOVERY: {
    icon: "waves",
    iconColor: "#CDBDFF",
  },
  SOCIAL: {
    icon: "sync-alt",
    iconColor: "#E3C38A",
  },
  ANCHOR: {
    icon: "anchor",
    iconColor: "#E3C38A",
  },
};

function parseTimeToMinutes(time: string): number {
  const [hoursText, minutesText] = time.split(":");
  const hours = Number.parseInt(hoursText ?? "0", 10);
  const minutes = Number.parseInt(minutesText ?? "0", 10);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0;
  }

  return hours * 60 + minutes;
}

function getDurationMinutes(block: Block): number {
  const startMinutes = parseTimeToMinutes(block.startTime);
  const endMinutes = parseTimeToMinutes(block.endTime);
  const rawDuration = endMinutes - startMinutes;

  return rawDuration > 0 ? rawDuration : rawDuration + 24 * 60;
}

function BlockCardContent({
  block,
  durationMinutes,
  pressed,
}: BlockCardContentProps): React.JSX.Element {
  const meta = CARD_META[block.category];

  return (
    <View
      className={`flex-row items-center justify-between rounded-xl px-4 py-6 -mx-4 ${
        pressed ? "bg-surface-container-low scale-[0.98]" : ""
      }`}
    >
      <View className="flex-row items-center gap-6">
        <MaterialIcons name={meta.icon} size={24} color={meta.iconColor} />
        <View>
          <Text className="font-headline text-xl text-on-surface">{block.title}</Text>
          <Text className="font-body text-sm text-on-surface-variant">
            {`${block.recurrence.length}d/wk • ${durationMinutes}m`}
          </Text>
        </View>
      </View>
      <MaterialIcons
        name="chevron-right"
        size={24}
        color={pressed ? "#44484F" : "rgba(68, 72, 79, 0)"}
      />
    </View>
  );
}

export function BlockCard({ block, onPress }: Readonly<BlockCardProps>): React.JSX.Element {
  const durationMinutes = getDurationMinutes(block);

  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <BlockCardContent block={block} durationMinutes={durationMinutes} pressed={pressed} />
      )}
    </Pressable>
  );
}
