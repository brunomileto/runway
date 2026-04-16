import { MaterialIcons } from "@expo/vector-icons";
import { ActionSheetIOS, Modal, Platform, Pressable, Text, View } from "react-native";
import { useMemo, useState } from "react";

import { getSoundById } from "../domain/sounds";
import type { RunwayStep, RunwayStepConfig, Sound } from "../domain/types";

type RunwayStepRowProps = {
  step: RunwayStep;
  config: RunwayStepConfig;
  sounds: Sound[];
  onToggle: (enabled: boolean) => void;
  onSoundChange: (soundId: string) => void;
};

type StepMeta = {
  badgeClassName: string;
  badgeTextClassName: string;
  title: string;
  subtitle: string;
  toggleEnabledClassName: string;
};

const STEP_META: Record<RunwayStep, StepMeta> = {
  T15: {
    badgeClassName: "border-secondary/30 text-secondary",
    badgeTextClassName: "text-secondary",
    title: "Soft Entry",
    subtitle: "Haptic Pulsing",
    toggleEnabledClassName: "bg-secondary",
  },
  T5: {
    badgeClassName: "border-tertiary/30 text-tertiary",
    badgeTextClassName: "text-tertiary",
    title: "Final Wrap",
    subtitle: "Visual Fade",
    toggleEnabledClassName: "bg-tertiary",
  },
  T0: {
    badgeClassName: "border-accent-warm/30 text-accent-warm",
    badgeTextClassName: "text-accent-warm",
    title: "The Shift",
    subtitle: "Audio Transition",
    toggleEnabledClassName: "bg-accent-warm",
  },
};

function getStepLabel(step: RunwayStep): string {
  switch (step) {
    case "T15":
      return "T-15";
    case "T5":
      return "T-5";
    case "T0":
      return "T-0";
  }
}

function getSelectedSound(sounds: Sound[], soundId: string): Sound | undefined {
  return sounds.find((sound) => sound.id === soundId) ?? getSoundById(soundId);
}

export function RunwayStepRow({
  step,
  config,
  sounds,
  onToggle,
  onSoundChange,
}: Readonly<RunwayStepRowProps>): React.JSX.Element {
  const [soundMenuVisible, setSoundMenuVisible] = useState<boolean>(false);
  const meta = STEP_META[step];
  const selectedSound = useMemo(
    () => getSelectedSound(sounds, config.soundId) ?? sounds[0] ?? null,
    [config.soundId, sounds],
  );

  function openSoundPicker(): void {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...sounds.map((sound) => sound.name), "Cancel"],
          cancelButtonIndex: sounds.length,
          title: meta.title,
        },
        (buttonIndex) => {
          if (buttonIndex >= 0 && buttonIndex < sounds.length) {
            onSoundChange(sounds[buttonIndex]?.id ?? config.soundId);
          }
        },
      );

      return;
    }

    setSoundMenuVisible(true);
  }

  return (
    <>
      <View className="flex-row items-center justify-between border-b border-outline-variant/20 py-6">
        <View className="flex-row items-center gap-6">
          <View
            className={`h-10 w-10 items-center justify-center rounded-full border ${meta.badgeClassName}`}
          >
            <Text className={`font-headline text-sm ${meta.badgeTextClassName}`}>
              {getStepLabel(step)}
            </Text>
          </View>
          <View>
            <Text className="font-semibold text-on-surface">{meta.title}</Text>
            <Text className="font-label text-[10px] uppercase tracking-[0.15em] text-on-surface-variant/60">
              {meta.subtitle}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-4">
          <Pressable
            accessibilityRole="button"
            className="flex-row items-center gap-2 rounded-full border border-outline-variant/30 px-4 py-1.5"
            onPress={openSoundPicker}
          >
            <Text className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant/80">
              {selectedSound?.name ?? "Select Sound"}
            </Text>
            <MaterialIcons name="expand-more" size={14} color="rgba(167, 171, 179, 0.7)" />
          </Pressable>

          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: config.enabled }}
            className={`relative h-5 w-10 rounded-full ${
              config.enabled
                ? meta.toggleEnabledClassName
                : "border border-outline-variant/50 bg-transparent"
            }`}
            onPress={() => {
              onToggle(!config.enabled);
            }}
          >
            <View
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-background ${
                config.enabled ? "right-0.5" : "left-0.5 bg-outline-variant/50"
              }`}
            />
          </Pressable>
        </View>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={soundMenuVisible}
        onRequestClose={() => {
          setSoundMenuVisible(false);
        }}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/60 px-6"
          onPress={() => {
            setSoundMenuVisible(false);
          }}
        >
          <Pressable
            className="w-full max-w-sm rounded-3xl border border-outline-variant/20 bg-surface-container-high p-4"
            onPress={() => undefined}
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="font-headline text-xl text-on-surface">{meta.title}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setSoundMenuVisible(false);
                }}
              >
                <MaterialIcons name="close" size={20} color="#B8C0C8" />
              </Pressable>
            </View>
            <View className="gap-2">
              {sounds.map((sound) => {
                const isSelected = sound.id === config.soundId;

                return (
                  <Pressable
                    key={sound.id}
                    accessibilityRole="button"
                    className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                      isSelected
                        ? "border-primary bg-primary/10"
                        : "border-outline-variant/20 bg-surface-container-low"
                    }`}
                    onPress={() => {
                      onSoundChange(sound.id);
                      setSoundMenuVisible(false);
                    }}
                  >
                    <Text
                      className={`font-body ${isSelected ? "text-primary" : "text-on-surface"}`}
                    >
                      {sound.name}
                    </Text>
                    {isSelected ? (
                      <MaterialIcons name="check" size={18} color="#7FA8FF" />
                    ) : (
                      <View />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
