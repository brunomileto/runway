import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { typography } from "~/designSystem/tokens";

export default function BlocksScreen(): React.JSX.Element {
  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "left", "right"]}>
      <View className="flex-1 px-6 pt-8">
        <Text
          className="mb-4 text-on-surface"
          style={{
            fontFamily: "NotoSerif_400Regular",
            fontSize: 48,
            lineHeight: 56,
            letterSpacing: -0.96,
          }}
        >
          Blocks
        </Text>
        <Text
          className="max-w-md text-on-surface-variant"
          style={{
            fontFamily: typography.body.fontFamily,
            fontSize: 18,
            lineHeight: 28,
          }}
        >
          Shell ready for the editorial blocks list.
        </Text>
      </View>
    </SafeAreaView>
  );
}
