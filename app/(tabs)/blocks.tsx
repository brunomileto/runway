import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BlockCard } from "../../src/components/BlockCard";
import { DataLoadError } from "../../src/components/DataLoadError";
import { useBlocks } from "../../src/hooks/useBlocks";
import type { BlockCategory } from "../../src/domain/types";

const CATEGORY_ORDER: BlockCategory[] = ["FOCUS", "RECOVERY", "SOCIAL", "ANCHOR"];

const CATEGORY_LABELS: Record<BlockCategory, string> = {
  FOCUS: "Focus",
  RECOVERY: "Recovery",
  SOCIAL: "Social",
  ANCHOR: "Anchor",
};

export default function BlocksScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { blocks, error, loading, reload } = useBlocks();

  if (error !== null) {
    return <DataLoadError onRetry={reload} />;
  }

  let content: React.JSX.Element | null = null;

  if (!loading && blocks.length === 0) {
    content = (
      <View className="items-center justify-center py-20">
        <Text className="text-center font-body text-base italic text-on-surface-variant">
          No blocks yet. Tap + to create your first block.
        </Text>
      </View>
    );
  }

  if (!loading && blocks.length > 0) {
    content = (
      <View className="space-y-16">
        {CATEGORY_ORDER.map((category) => {
          const categoryBlocks = blocks.filter((block) => block.category === category);

          if (categoryBlocks.length === 0) {
            return null;
          }

          return (
            <View key={category}>
              <Text className="mb-8 ml-1 font-label text-[11px] uppercase tracking-[0.2em] text-on-surface-variant/60">
                {CATEGORY_LABELS[category]}
              </Text>
              <View className="space-y-4">
                {categoryBlocks.map((block) => (
                  <BlockCard
                    key={block.id}
                    block={block}
                    onPress={() => {
                      router.push(`/block/${block.id}` as Href);
                    }}
                  />
                ))}
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <View className="absolute left-0 right-0 top-0 z-50 flex-row items-center justify-between bg-[#0C0E11]/60 px-10 py-6 backdrop-blur-xl">
        <View className="flex-row items-center gap-4">
          <View className="h-8 w-8 rounded-full border border-outline-variant/20 bg-surface-container-highest" />
          <Text className="font-headline text-2xl tracking-tight text-[#F3F5F7]">Runway</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => undefined}>
          <MaterialIcons name="settings" size={24} color="#7FA8FF" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingBottom: 128 + insets.bottom,
          paddingTop: 128,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-4xl px-10">
          <View className="mb-16">
            <Text className="font-headline text-5xl font-normal leading-tight text-on-surface">
              Blocks
            </Text>
            <Text className="mt-4 max-w-md font-body text-lg text-on-surface-variant">
              Your curated mental environments for focused creation and gentle restoration.
            </Text>
          </View>

          {content}
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        className="absolute bottom-24 right-10 z-50 h-16 w-16 items-center justify-center overflow-hidden rounded-full"
        onPress={() => {
          router.push("/block/new" as Href);
        }}
      >
        <LinearGradient
          className="absolute inset-0"
          colors={["#AEC6FF", "#1E4FA1"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <MaterialIcons name="add" size={28} color="#003D8A" />
      </Pressable>
    </View>
  );
}
