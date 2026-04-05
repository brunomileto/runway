import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { typography } from "~/designSystem/tokens";

export default function BlockEditorScreen(): React.JSX.Element {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "left", "right", "bottom"]}>
      <View className="flex-1 px-6 pt-8">
        <Text
          className="mb-3 text-primary"
          style={{
            fontFamily: typography.sectionLabel.fontFamily,
            fontSize: typography.sectionLabel.fontSize,
            lineHeight: typography.sectionLabel.lineHeight,
            letterSpacing: typography.sectionLabel.letterSpacing,
            textTransform: "uppercase",
          }}
        >
          New Sequence
        </Text>
        <Text
          className="mb-6 text-on-surface"
          style={{
            fontFamily: "NotoSerif_700Bold",
            fontSize: 48,
            lineHeight: 56,
            letterSpacing: -0.96,
          }}
        >
          Create Block
        </Text>
        <Text
          className="max-w-md text-on-surface-variant"
          style={{
            fontFamily: typography.body.fontFamily,
            fontSize: 16,
            lineHeight: 24,
          }}
        >
          Shell ready for the block editor.
        </Text>
      </View>
    </SafeAreaView>
  );
}
