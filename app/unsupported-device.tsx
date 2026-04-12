import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function UnsupportedDeviceScreen(): React.JSX.Element {
  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="absolute right-[-10%] top-20 h-[40%] w-[40%] rounded-full bg-primary/5 blur-[120px]" />
      <View className="absolute bottom-20 left-[-5%] h-[30%] w-[30%] rounded-full bg-warm-sand/5 blur-[100px]" />
      <LinearGradient
        className="absolute bottom-0 left-0 right-0 h-[265px]"
        colors={["rgba(17, 20, 24, 0.4)", "rgba(17, 20, 24, 0)"]}
        start={{ x: 0.5, y: 1 }}
        end={{ x: 0.5, y: 0 }}
      />

      <View className="absolute left-0 right-0 top-0 z-10">
        <BlurView intensity={30} tint="dark" className="px-10">
          <View className="h-20 flex-row items-center justify-between">
            <Pressable accessibilityRole="button" onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#A7ABB3" />
            </Pressable>
            <Text className="font-headline text-lg tracking-tight text-[#F3F5F7]">Runway</Text>
            <View className="w-6" />
          </View>
        </BlurView>
      </View>

      <View className="flex-1 items-center justify-center p-8">
        <View className="mt-16 w-full max-w-xl items-center gap-12">
          <View className="relative items-center justify-center">
            <View className="absolute inset-0 rounded-full bg-warm-sand/5 blur-[80px] scale-150" />
            <MaterialIcons name="error-outline" size={64} color="#E3C38A" />
          </View>

          <View className="items-center gap-6 px-4">
            <Text className="text-center font-headline text-4xl leading-[44px] tracking-tight text-on-surface">
              iOS Update Required
            </Text>
            <Text className="max-w-md text-center font-body text-lg leading-relaxed text-on-surface-variant">
              To provide the best creative experience, Runway now requires an iPhone running{" "}
              <Text className="font-medium text-on-surface">iOS 26 or later</Text>.
            </Text>
          </View>

          <View className="items-center gap-2">
            <Text className="font-label text-xs uppercase tracking-[3px] text-on-surface-variant/60">
              Device Details
            </Text>
            <Text className="font-headline text-xl text-[#B8C0C8]">
              iPhone • iOS {Platform.Version}
            </Text>
            <View className="mt-4 h-px w-12 bg-outline-variant/30" />
          </View>

          <View className="items-center gap-10 pt-4">
            <Pressable accessibilityRole="button" onPress={() => undefined}>
              <View className="flex-row items-center gap-3">
                <Text className="border-b border-warm-sand/20 font-headline text-lg tracking-wide text-warm-sand">
                  Learn More
                </Text>
                <MaterialIcons name="north-east" size={14} color="#E3C38A" />
              </View>
            </Pressable>
            <Text className="max-w-xs text-center font-body text-sm italic text-on-surface-variant/60">
              Our team is here to support your transition. If you have questions, please reach out.
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
