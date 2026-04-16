import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

type DataLoadErrorProps = {
  onRetry: () => void;
};

export function DataLoadError({ onRetry }: Readonly<DataLoadErrorProps>): React.JSX.Element {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-8">
      <View className="absolute inset-0 items-center justify-center pointer-events-none">
        <View className="absolute h-40 w-40 rounded-full bg-error-dim/5 blur-[80px] scale-150" />
      </View>

      <View className="items-center">
        <MaterialIcons name="cloud-off" size={56} color="#C54D4A" />
        <Text className="mt-6 font-headline text-3xl tracking-tight text-on-surface">
          Something went quiet
        </Text>
        <Text className="mt-4 max-w-xs text-center font-body text-base leading-relaxed text-on-surface-variant">
          We couldn't load your blocks. Your data is safe - tap to try again.
        </Text>
        <Pressable
          accessibilityRole="button"
          className="mt-8 rounded-full border border-outline-variant/15 px-8 py-4"
          onPress={onRetry}
        >
          <Text className="font-label text-sm font-semibold uppercase tracking-widest text-primary">
            Try Again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
