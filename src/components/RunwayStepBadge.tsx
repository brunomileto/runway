import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import type { RunwayStep } from "../domain/types";

type RunwayStepBadgeProps = Readonly<{
  step: RunwayStep;
  status: "done" | "active" | "pending";
}>;

type RunwayStepPipProps = Readonly<{
  status: RunwayStepBadgeProps["status"];
}>;

const STEP_LABELS: Record<RunwayStep, string> = {
  T15: "T-15 Transition Cue",
  T5: "T-5 Mindful Shift",
  T0: "T-0 Flow State",
};

function RunwayStepPip({ status }: RunwayStepPipProps): React.JSX.Element {
  if (status === "done") {
    return (
      <View className="h-10 w-10 items-center justify-center rounded-full border border-sage-mint/30 bg-charcoal">
        <MaterialIcons name="check-circle" size={16} color="#7FD1B9" />
      </View>
    );
  }

  if (status === "active") {
    return (
      <View className="relative -mt-1 h-12 w-12 items-center justify-center rounded-full border-2 border-calm-blue bg-charcoal shadow-[0_0_20px_rgba(127,168,255,0.15)]">
        <View className="absolute inset-0 rounded-full bg-calm-blue/5 animate-pulse" />
        <MaterialIcons name="adjust" size={20} color="#7FA8FF" />
      </View>
    );
  }

  return (
    <View className="h-10 w-10 items-center justify-center rounded-full border border-outline-variant/30 bg-charcoal">
      <MaterialIcons name="radio-button-unchecked" size={16} color="rgba(225, 226, 230, 0.3)" />
    </View>
  );
}

export function RunwayStepBadge({ step, status }: RunwayStepBadgeProps): React.JSX.Element {
  const isActive = status === "active";
  const labelClassName = isActive
    ? "font-label text-[10px] font-bold uppercase tracking-widest text-calm-blue"
    : "font-label text-[10px] uppercase tracking-widest text-on-surface-variant/40";

  return (
    <View className="flex-1 items-center gap-4">
      <RunwayStepPip status={status} />
      <Text className={labelClassName}>{STEP_LABELS[step]}</Text>
    </View>
  );
}
