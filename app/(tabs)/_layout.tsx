import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const unstable_settings = {
  initialRouteName: "now",
};

function renderTabBarBackground(): React.JSX.Element {
  return <BlurView intensity={35} tint="dark" style={{ flex: 1 }} />;
}

function renderNowTabIcon({
  color,
  focused,
  size,
}: {
  color: string;
  focused: boolean;
  size: number;
}): React.JSX.Element {
  return <Ionicons name={focused ? "timer" : "timer-outline"} color={color} size={size} />;
}

function renderBlocksTabIcon({
  color,
  size,
}: {
  color: string;
  focused: boolean;
  size: number;
}): React.JSX.Element {
  return <MaterialIcons name="grid-view" color={color} size={size} />;
}

function renderWeeklyTabIcon({
  color,
  size,
}: {
  color: string;
  focused: boolean;
  size: number;
}): React.JSX.Element {
  return <MaterialIcons name="calendar-view-week" color={color} size={size} />;
}

function renderSoundsTabIcon({
  color,
  focused,
  size,
}: {
  color: string;
  focused: boolean;
  size: number;
}): React.JSX.Element {
  return (
    <Ionicons
      name={focused ? "musical-notes" : "musical-notes-outline"}
      color={color}
      size={size}
    />
  );
}

export default function TabsLayout(): React.JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#7FA8FF",
        tabBarInactiveTintColor: "rgba(167, 171, 179, 0.4)",
        tabBarLabelStyle: {
          fontFamily: "Manrope_500Medium",
          fontSize: 10,
          letterSpacing: 2,
          textTransform: "uppercase",
        },
        tabBarStyle: {
          backgroundColor: "rgba(11, 13, 16, 0.8)",
          borderTopColor: "rgba(68, 72, 79, 0.1)",
          height: 80 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 12),
          paddingHorizontal: 16,
          paddingTop: 12,
        },
        tabBarBackground: renderTabBarBackground,
      }}
    >
      <Tabs.Screen
        name="now"
        options={{
          title: "Now",
          tabBarIcon: renderNowTabIcon,
        }}
      />
      <Tabs.Screen
        name="blocks"
        options={{
          title: "Blocks",
          tabBarIcon: renderBlocksTabIcon,
        }}
      />
      <Tabs.Screen
        name="weekly"
        options={{
          title: "Weekly",
          tabBarIcon: renderWeeklyTabIcon,
        }}
      />
      <Tabs.Screen
        name="sounds"
        options={{
          title: "Sounds",
          tabBarIcon: renderSoundsTabIcon,
        }}
      />
    </Tabs>
  );
}
