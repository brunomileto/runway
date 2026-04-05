import { LinearGradient } from "expo-linear-gradient";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, typography } from "~/designSystem/tokens";

export default function NowScreen(): React.JSX.Element {
  return (
    <View className="flex-1 bg-surface">
      <LinearGradient
        colors={["rgba(174, 198, 255, 0.08)", "transparent"]}
        className="absolute left-8 top-24 h-80 w-80 rounded-full"
      />
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <View className="flex-1 px-6 pt-6">
          <Text
            className="mb-3 text-on-surface-variant/60"
            style={{
              fontFamily: typography.sectionLabel.fontFamily,
              fontSize: typography.sectionLabel.fontSize,
              lineHeight: typography.sectionLabel.lineHeight,
              letterSpacing: typography.sectionLabel.letterSpacing,
              textTransform: "uppercase",
            }}
          >
            Runway
          </Text>
          <Text
            className="mb-4 text-on-surface"
            style={{
              fontFamily: "NotoSerif_700Bold",
              fontSize: 40,
              lineHeight: 44,
              letterSpacing: -0.8,
            }}
          >
            RUNWAY
          </Text>
          <Text
            className="max-w-sm text-on-surface-variant"
            style={{
              fontFamily: typography.body.fontFamily,
              fontSize: 16,
              lineHeight: 24,
              color: colors.onSurfaceVariant,
            }}
          >
            Shell ready for the live Now view.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
