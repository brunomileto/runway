import { LinearGradient } from "expo-linear-gradient";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ghostBorderColor, glassStyles, radii, spacing, typography } from "~/designSystem/tokens";

type UnsupportedDeviceScreenProps = Readonly<{
  platform: string;
  version: string;
  onLearnMore: () => void;
}>;

export function UnsupportedDeviceScreen({
  platform,
  version,
  onLearnMore,
}: UnsupportedDeviceScreenProps): React.JSX.Element {
  return (
    <View className="flex-1 bg-surface">
      <LinearGradient
        colors={["rgba(174, 198, 255, 0.08)", "transparent"]}
        className="absolute right-[-8%] top-24 h-72 w-72 rounded-full"
      />
      <LinearGradient
        colors={["rgba(227, 195, 138, 0.08)", "transparent"]}
        className="absolute bottom-12 left-[-8%] h-64 w-64 rounded-full"
      />
      <LinearGradient
        colors={["rgba(17, 20, 24, 0)", "rgba(17, 20, 24, 0.55)"]}
        className="absolute bottom-0 left-0 right-0 h-72"
      />

      <SafeAreaView className="flex-1">
        <View
          className="h-16 flex-row items-center"
          style={{
            paddingHorizontal: spacing[6],
            backgroundColor: glassStyles.topBar.backgroundColor,
            borderBottomColor: ghostBorderColor,
            borderBottomWidth: 1,
          }}
        >
          <Text
            style={{
              color: "#F3F5F7",
              fontFamily: typography.title.fontFamily,
              fontSize: 20,
              lineHeight: 24,
            }}
          >
            Status
          </Text>
        </View>

        <View className="flex-1 items-center justify-center px-8 pb-12 pt-8">
          <View className="w-full max-w-xl items-center">
            <View className="mb-12 items-center justify-center">
              <View
                className="absolute h-32 w-32 bg-warm-sand/5 blur-3xl"
                style={{ borderRadius: radii.full }}
              />
              <Text className="text-[64px] leading-none text-warm-sand">!</Text>
            </View>

            <View className="mb-14 items-center px-4">
              <Text
                className="mb-6 text-center text-on-surface"
                style={{
                  fontFamily: typography.headline.fontFamily,
                  fontSize: 40,
                  lineHeight: 44,
                  letterSpacing: -0.8,
                }}
              >
                System Update Needed
              </Text>
              <Text
                className="max-w-md text-center text-on-surface-variant"
                style={{
                  fontFamily: typography.body.fontFamily,
                  fontSize: 18,
                  lineHeight: 30,
                }}
              >
                To maintain the integrity of your creative experience, Runway requires an iPhone
                running iOS 26 or later.
              </Text>
            </View>

            <View className="mb-14 items-center pt-8">
              <Text
                className="mb-2 text-center text-on-surface-variant/60"
                style={{
                  fontFamily: typography.sectionLabel.fontFamily,
                  fontSize: typography.sectionLabel.fontSize,
                  lineHeight: typography.sectionLabel.lineHeight,
                  letterSpacing: typography.sectionLabel.letterSpacing,
                  textTransform: "uppercase",
                }}
              >
                Current Configuration
              </Text>
              <Text
                className="text-center italic text-[#B8C0C8]"
                style={{
                  fontFamily: "NotoSerif_400Regular_Italic",
                  fontSize: 20,
                  lineHeight: 28,
                }}
              >
                Detected: {platform}, {version}
              </Text>
              <View className="mt-4 h-px w-12 bg-outline-variant/30" />
            </View>

            <View className="items-center">
              <Pressable
                accessibilityRole="button"
                className="mb-10 flex-row items-center"
                onPress={onLearnMore}
              >
                <Text
                  className="border-b border-warm-sand/20 text-warm-sand"
                  style={{
                    fontFamily: typography.title.fontFamily,
                    fontSize: 18,
                    lineHeight: 24,
                    letterSpacing: 0.25,
                  }}
                >
                  Learn More
                </Text>
                <Text className="ml-3 text-sm text-warm-sand">↗</Text>
              </Pressable>

              <Text
                className="max-w-xs text-center italic"
                style={{
                  color: "rgba(167, 171, 179, 0.4)",
                  fontFamily: typography.body.fontFamily,
                  fontSize: 14,
                  lineHeight: 22,
                }}
              >
                Our team is here to support your transition. If you believe this is an error, please
                reach out.
              </Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
