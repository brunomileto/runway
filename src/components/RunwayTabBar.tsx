import { MaterialIcons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";
import { type Href, router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, glassStyles, tabAccents, typography } from "~/designSystem/tokens";

type TabConfig = {
  key: "now" | "blocks" | "weekly" | "sounds";
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
};

const TABS: readonly TabConfig[] = [
  { key: "now", label: "Now", icon: "timer" },
  { key: "blocks", label: "Blocks", icon: "grid-view" },
  { key: "weekly", label: "Weekly", icon: "calendar-view-week" },
  { key: "sounds", label: "Sounds", icon: "audiotrack" },
] as const;

function getFocusedRouteName(props: BottomTabBarProps): string {
  return props.state.routes[props.state.index]?.name ?? "now";
}

export function RunwayTabBar(props: Readonly<BottomTabBarProps>): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const focusedRoute = getFocusedRouteName(props);

  return (
    <View
      className="absolute bottom-0 left-0 right-0 overflow-hidden border-t"
      style={{
        borderTopColor: glassStyles.tabBar.borderColor,
        paddingBottom: Math.max(insets.bottom, 12),
      }}
    >
      <BlurView
        intensity={glassStyles.tabBar.blurIntensity}
        tint="dark"
        style={{
          backgroundColor: glassStyles.tabBar.backgroundColor,
        }}
      >
        <View className="flex-row items-center justify-around px-4 pt-3">
          {TABS.map((tab) => {
            const isFocused = focusedRoute === tab.key;
            const accent = tabAccents[tab.key];
            const iconBackground = isFocused ? `${accent}26` : "transparent";

            return (
              <Pressable
                key={tab.key}
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                className="items-center justify-center px-3 py-2"
                onPress={() => {
                  router.navigate(`/(tabs)/${tab.key}` as Href);
                }}
              >
                <View
                  className="mb-1.5 items-center justify-center rounded-full"
                  style={{
                    minWidth: isFocused ? 56 : 40,
                    minHeight: isFocused ? 34 : 24,
                    paddingHorizontal: isFocused ? 14 : 0,
                    backgroundColor: iconBackground,
                  }}
                >
                  <MaterialIcons
                    color={isFocused ? accent : colors.onSurfaceVariant}
                    name={tab.icon}
                    size={isFocused ? 20 : 18}
                    style={{ opacity: isFocused ? 1 : 0.55 }}
                  />
                </View>
                <Text
                  style={{
                    color: isFocused ? accent : "rgba(167, 171, 179, 0.55)",
                    fontFamily: typography.tabLabel.fontFamily,
                    fontSize: typography.tabLabel.fontSize,
                    lineHeight: typography.tabLabel.lineHeight,
                    letterSpacing: typography.tabLabel.letterSpacing,
                    textTransform: "uppercase",
                  }}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BlurView>
    </View>
  );
}
