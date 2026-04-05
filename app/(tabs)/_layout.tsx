import { Tabs } from "expo-router";

import { RunwayTabBar } from "~/components/RunwayTabBar";
import { colors } from "~/designSystem/tokens";

export default function TabsLayout(): React.JSX.Element {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: colors.surface,
        },
      }}
      tabBar={(props) => <RunwayTabBar {...props} />}
    >
      <Tabs.Screen name="now" />
      <Tabs.Screen name="blocks" />
      <Tabs.Screen name="weekly" />
      <Tabs.Screen name="sounds" />
    </Tabs>
  );
}
