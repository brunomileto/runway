import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { AppSettings } from "../src/domain/types";
import { useSettings } from "../src/hooks/useSettings";
import { DEFAULT_SETTINGS } from "../src/storage/settingsStorage";

const TAB_SHELL_ROUTE = "/(tabs)" as Href;

function buildCompletedSettings(settings: AppSettings | null): AppSettings {
  return {
    ...(settings ?? DEFAULT_SETTINGS),
    onboardingComplete: true,
  };
}

export default function NotificationsDisabledScreen(): React.JSX.Element {
  const { loading, saveSettings, settings } = useSettings();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  async function handleMaybeLater(): Promise<void> {
    if (loading || isSaving) {
      return;
    }

    setSaveError(null);

    if (settings?.onboardingComplete) {
      router.replace(TAB_SHELL_ROUTE);

      return;
    }

    setIsSaving(true);

    try {
      await saveSettings(buildCompletedSettings(settings));
      router.replace(TAB_SHELL_ROUTE);
    } catch {
      setSaveError("We couldn't save your setup. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="absolute inset-0 pointer-events-none">
        <View className="absolute right-[-5%] top-[-10%] h-[60%] w-[60%] rounded-full bg-primary/5 blur-[120px]" />
        <View className="absolute bottom-[-10%] left-[-5%] h-[50%] w-[50%] rounded-full bg-secondary/5 blur-[120px]" />
      </View>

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

      <View className="flex-1 items-center justify-center px-8">
        <View className="w-full max-w-lg items-center gap-12">
          <View className="relative items-center justify-center">
            <View className="absolute inset-0 rounded-full bg-tertiary/10 blur-[60px] scale-150" />
            <MaterialIcons name="notifications-off" size={72} color="#B8FFE8" />
          </View>

          <View className="items-center gap-6">
            <Text className="text-center font-headline text-4xl leading-tight tracking-tight text-on-surface">
              Reminders Paused
            </Text>
            <Text className="text-center font-body text-lg font-light leading-relaxed text-on-surface-variant">
              You can still create and manage your blocks, but Runway won&apos;t be able to send you
              staged transition reminders (T-15, T-5, T-0) without notification permissions.
            </Text>
          </View>

          <Text className="pt-4 text-center font-label text-sm uppercase tracking-[3px] text-on-surface-variant/60">
            To experience the full 3-step runway, please enable notifications in your iPhone
            Settings.
          </Text>

          <View className="w-full max-w-xs items-center gap-8">
            <Pressable
              accessibilityRole="button"
              className="w-full rounded-full border border-outline-variant/15 px-8 py-4"
              disabled={loading || isSaving}
              onPress={() => {
                void Linking.openURL("app-settings:");
              }}
            >
              <Text className="text-center font-label-semibold text-sm uppercase tracking-[4px] text-warm-sand">
                Go to Settings
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={loading || isSaving}
              onPress={() => {
                void handleMaybeLater();
              }}
            >
              <Text className="font-body text-sm font-medium tracking-wide text-on-surface-variant">
                Maybe Later
              </Text>
            </Pressable>
            {saveError ? (
              <Text className="text-center font-body text-sm leading-relaxed text-[#D7A9A1]">
                {saveError}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
