import type {
  AppSettings,
  Block,
  BlockCategory,
  NotificationRequest,
  NotificationResult,
  RunwayConfig,
  RunwayStep,
  RunwayStepConfig,
  Sound,
  SoundGroup,
} from "../../src/domain/types";

describe("domain types", () => {
  it("provide the canonical task-2 contracts for storage, notifications, hooks, and UI", () => {
    const categories: BlockCategory[] = ["FOCUS", "RECOVERY", "SOCIAL", "ANCHOR"];
    const steps: RunwayStep[] = ["T15", "T5", "T0"];
    const soundGroups: SoundGroup[] = ["NATURE", "RESONANCE", "FOCUS"];

    const stepConfig: RunwayStepConfig = {
      enabled: true,
      soundId: "sound-rain",
    };

    const runwayConfig: RunwayConfig = {
      t15: stepConfig,
      t5: {
        enabled: true,
        soundId: "sound-bowl",
      },
      t0: {
        enabled: false,
        soundId: "sound-bell",
      },
    };

    const block: Block = {
      id: "block-1",
      title: "Deep Work",
      category: "FOCUS",
      startTime: "09:00",
      endTime: "10:30",
      recurrence: [1, 3, 5],
      runwayConfig,
      notificationIds: ["block-1-T15", "block-1-T5"],
    };

    const sound: Sound = {
      id: "sound-rain",
      name: "Rain",
      group: "NATURE",
      assetPath: "sounds/rain.mp3",
    };

    const settings: AppSettings = {
      onboardingComplete: false,
      defaultSoundProfileId: null,
      volume: 0.64,
      hapticsEnabled: true,
      fadeInEnabled: false,
    };

    const request: NotificationRequest = {
      blockId: block.id,
      step: "T15",
      scheduledAt: "2026-04-12T13:45:00.000Z",
      soundId: sound.id,
      title: "Prepare",
      body: "Start wrapping up.",
    };

    const result: NotificationResult = {
      step: "T15",
      notificationId: "expo-1",
      success: true,
      errorCode: null,
    };

    expect(categories).toEqual(["FOCUS", "RECOVERY", "SOCIAL", "ANCHOR"]);
    expect(steps).toEqual(["T15", "T5", "T0"]);
    expect(soundGroups).toEqual(["NATURE", "RESONANCE", "FOCUS"]);
    expect(block.runwayConfig).toBe(runwayConfig);
    expect(settings.volume).toBe(0.64);
    expect(request.blockId).toBe(block.id);
    expect(result).toEqual({
      step: "T15",
      notificationId: "expo-1",
      success: true,
      errorCode: null,
    });
  });
});
