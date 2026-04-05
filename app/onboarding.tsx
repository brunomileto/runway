import { LinearGradient } from "expo-linear-gradient";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { typography } from "~/designSystem/tokens";

export default function OnboardingScreen(): React.JSX.Element {
  return (
    <View className="flex-1 bg-surface">
      <LinearGradient
        colors={["rgba(30, 79, 161, 0.12)", "transparent"]}
        className="absolute left-0 top-[10%] h-96 w-96 rounded-full"
      />
      <LinearGradient
        colors={["rgba(64, 42, 133, 0.1)", "transparent"]}
        className="absolute bottom-[18%] right-[5%] h-[28rem] w-[28rem] rounded-full"
      />
      <SafeAreaView className="flex-1" edges={["top", "left", "right", "bottom"]}>
        <View className="flex-1 items-center justify-center px-10 pb-20 pt-20">
          <View className="max-w-2xl items-center">
            <View className="mb-16 items-center justify-center">
              <View className="absolute h-36 w-36 rounded-full bg-primary/20 blur-3xl" />
              <View className="h-32 w-32 items-center justify-center rounded-full border border-primary/10 bg-surface-container-low/30">
                <Text className="text-6xl text-primary-dim">↗</Text>
              </View>
            </View>
            <Text
              className="mb-6 text-center text-on-surface"
              style={{
                fontFamily: "NotoSerif_400Regular",
                fontSize: 48,
                lineHeight: 56,
                letterSpacing: -0.96,
              }}
            >
              Welcome to Runway
            </Text>
            <Text
              className="max-w-xl text-center text-on-surface-variant"
              style={{
                fontFamily: typography.body.fontFamily,
                fontSize: 18,
                lineHeight: 30,
              }}
            >
              Shell ready for the onboarding and permission education flow.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
