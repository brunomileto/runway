import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { useMemo } from "react";
import { Linking, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import "../global.css";

import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
} from "@expo-google-fonts/manrope";
import {
  NotoSerif_400Regular,
  NotoSerif_400Regular_Italic,
  NotoSerif_700Bold,
} from "@expo-google-fonts/noto-serif";

import { UnsupportedDeviceScreen } from "~/components/UnsupportedDeviceScreen";
import { colors, spacing } from "~/designSystem/tokens";
import {
  getPlatformDetails,
  isPlatformSupported,
  PlatformUnsupportedError,
} from "~/platform/platformGuard";

export default function RootLayout(): React.JSX.Element {
  const supported = useMemo(() => isPlatformSupported(), []);
  const platformDetails = useMemo(() => getPlatformDetails(), []);
  const unsupportedError = useMemo(() => {
    if (supported) {
      return null;
    }

    return new PlatformUnsupportedError(platformDetails.platform, platformDetails.version);
  }, [platformDetails.platform, platformDetails.version, supported]);

  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    NotoSerif_400Regular,
    NotoSerif_400Regular_Italic,
    NotoSerif_700Bold,
  });

  if (unsupportedError) {
    return (
      <SafeAreaProvider>
        <UnsupportedDeviceScreen
          platform={unsupportedError.platform}
          version={unsupportedError.version}
          onLearnMore={() => {
            void Linking.openURL("https://support.apple.com/ios");
          }}
        />
      </SafeAreaProvider>
    );
  }

  if (!fontsLoaded) {
    return <View className="flex-1 bg-surface" style={{ paddingHorizontal: spacing[4] }} />;
  }

  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.surface,
          },
          animation: "fade",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="block/[id]" />
      </Stack>
    </SafeAreaProvider>
  );
}
