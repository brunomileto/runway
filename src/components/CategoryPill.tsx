import { Pressable, Text } from "react-native";

import type { BlockCategory } from "../domain/types";

type CategoryPillProps = {
  category: BlockCategory;
  selected: boolean;
  onPress: () => void;
};

const CATEGORY_LABELS: Record<BlockCategory, string> = {
  FOCUS: "Focus",
  RECOVERY: "Recovery",
  SOCIAL: "Social",
  ANCHOR: "Anchor",
};

const CATEGORY_HOVER_STYLES: Record<BlockCategory, string> = {
  FOCUS: "hover:text-primary hover:border-primary/40",
  RECOVERY: "hover:text-tertiary hover:border-tertiary/40",
  SOCIAL: "hover:text-secondary hover:border-secondary/40",
  ANCHOR: "hover:text-warm-sand hover:border-warm-sand/40",
};

export function CategoryPill({
  category,
  selected,
  onPress,
}: Readonly<CategoryPillProps>): React.JSX.Element {
  const baseClassName = selected
    ? "px-6 py-2.5 rounded-full border border-primary text-primary bg-primary/5 font-label text-[11px] uppercase tracking-widest flex-none"
    : `px-6 py-2.5 rounded-full border border-outline-variant/30 text-on-surface-variant font-label text-[11px] uppercase tracking-widest flex-none ${CATEGORY_HOVER_STYLES[category]}`;
  const textClassName = selected
    ? "font-semibold text-primary"
    : `font-normal text-on-surface-variant ${CATEGORY_HOVER_STYLES[category]}`;

  return (
    <Pressable accessibilityRole="button" className={baseClassName} onPress={onPress}>
      <Text className={textClassName}>{CATEGORY_LABELS[category]}</Text>
    </Pressable>
  );
}
