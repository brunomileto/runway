import { MaterialIcons } from "@expo/vector-icons";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";

type SchedulingErrorBannerProps = {
  visible: boolean;
  onDismiss: () => void;
};

export function SchedulingErrorBanner({
  visible,
  onDismiss,
}: Readonly<SchedulingErrorBannerProps>): React.JSX.Element | null {
  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const timeoutId = setTimeout(() => {
      onDismiss();
    }, 4000);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [onDismiss, visible]);

  if (!visible) {
    return null;
  }

  return (
    <View className="absolute left-4 right-4 top-4 z-50 rounded-3xl border border-outline-variant/15 bg-surface-container-high px-4 py-3">
      <View className="flex-row items-center gap-3">
        <MaterialIcons name="notifications-paused" size={18} color="#C54D4A" />
        <Text className="flex-1 font-body text-xs leading-relaxed text-on-surface-variant">
          Block saved. Reminder scheduling didn't complete - we'll retry next time the app opens.
        </Text>
        <Pressable accessibilityRole="button" onPress={onDismiss}>
          <MaterialIcons name="close" size={18} color="#B8C0C8" />
        </Pressable>
      </View>
    </View>
  );
}
