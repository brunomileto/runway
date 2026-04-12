import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { Href } from "expo-router";
import { Pressable, Text, View } from "react-native";

import type { AppSettings } from "../src/domain/types";
import { useNotificationPermission } from "../src/hooks/useNotificationPermission";
import { useSettings } from "../src/hooks/useSettings";
import { DEFAULT_SETTINGS } from "../src/storage/settingsStorage";

const NOTIFICATIONS_DISABLED_ROUTE = "/notifications-disabled" as Href;
const TAB_SHELL_ROUTE = "/(tabs)" as Href;

function createOnboardingCompleteSettings(settings: AppSettings | null): AppSettings {
  return {
    ...(settings ?? DEFAULT_SETTINGS),
    onboardingComplete: true,
  };
}

export default function OnboardingScreen(): React.JSX.Element {
  const { requestPermission, status } = useNotificationPermission();
  const { loading, saveSettings, settings } = useSettings();

  async function handleBegin(): Promise<void> {
    if (loading || status === "loading") {
      return;
    }

    const permissionStatus = await requestPermission();
    await saveSettings(createOnboardingCompleteSettings(settings));

    if (permissionStatus === "granted") {
      router.replace(TAB_SHELL_ROUTE);

      return;
    }

    router.replace(NOTIFICATIONS_DISABLED_ROUTE);
  }

  return (
    <View className="flex-1 bg-surface">
      <View className="absolute inset-0 pointer-events-none">
        <View className="absolute left-[5%] top-[10%] h-96 w-96 rounded-full bg-primary-container/5 blur-[120px]" />
        <View className="absolute bottom-[20%] right-[10%] h-[500px] w-[500px] rounded-full bg-secondary-container/5 blur-[150px]" />
      </View>

      <View className="flex-1 items-center justify-center px-10 py-20">
        <View className="w-full max-w-lg items-center">
          <View className="relative items-center">
            <View className="absolute inset-0 rounded-full bg-primary/20 blur-[80px] scale-150" />
            <View className="h-32 w-32 items-center justify-center rounded-full border border-primary/10 bg-surface-container-low/30">
              <MaterialIcons name="moving" size={56} color="#7EA7FE" />
            </View>
            <View className="absolute -bottom-4 flex-row items-center gap-1">
              <View className="h-1 w-1 rounded-full bg-tertiary/40" />
              <View className="h-2 w-2 rounded-full bg-tertiary/60" />
              <View className="h-1 w-1 rounded-full bg-tertiary/40" />
            </View>
          </View>

          <View className="mt-16 items-center gap-6">
            <Text className="text-center font-headline text-5xl tracking-tight text-on-surface">
              Welcome to Runway
            </Text>
            <Text className="text-center font-body text-lg font-light leading-relaxed text-on-surface-variant">
              A sensory-aware companion to help you navigate your day with calm, clear, and staged
              cues during intentional transitions.
            </Text>
          </View>

          <View className="mt-16 w-full max-w-md items-center gap-4">
            <View className="flex-row items-center gap-3">
              <MaterialIcons name="verified-user" size={20} color="#B39DFF" />
              <Text className="font-label-semibold text-xs uppercase tracking-[3px] text-secondary-dim">
                Transition Reminders
              </Text>
            </View>
            <Text className="text-center font-body text-sm leading-relaxed text-on-surface-variant opacity-80">
              To guide your transitions accurately, Runway sends staged cues as local notifications
              at T-15, T-5, and T-0. We use sensory-safe sounds to keep you anchored without the jar
              of a typical alarm.
            </Text>
            <Text className="mt-4 text-center font-body text-[11px] italic leading-relaxed text-on-surface-variant/60">
              Note: For the best experience, please ensure notification permissions are enabled.
              Delivery and audibility may be affected by Silent Mode or your current Focus settings.
            </Text>
          </View>
        </View>
      </View>

      <View className="w-full items-center px-10 pb-20">
        <Pressable
          accessibilityRole="button"
          className="relative w-full max-w-sm overflow-hidden rounded-full"
          disabled={loading || status === "loading"}
          onPress={() => {
            void handleBegin();
          }}
        >
          <LinearGradient
            className="absolute inset-0"
            colors={["#AEC6FF", "#1E4FA1"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
          />
          <View className="flex-row items-center justify-center gap-3 px-8 py-5">
            <Text className="font-label-semibold text-sm uppercase tracking-[4px] text-on-primary">
              Allow & Begin
            </Text>
            <MaterialIcons name="east" size={18} color="#003D8A" />
          </View>
        </Pressable>
        <Text className="mt-8 font-label text-[10px] uppercase tracking-[4px] text-on-surface-variant/40">
          Nocturne Encryption Enabled
        </Text>
      </View>
    </View>
  );
}
