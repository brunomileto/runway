export type BlockCategory = "FOCUS" | "RECOVERY" | "SOCIAL" | "ANCHOR";

export type RunwayStep = "T15" | "T5" | "T0";

export interface RunwayStepConfig {
  enabled: boolean;
  soundId: string;
}

export interface RunwayConfig {
  t15: RunwayStepConfig;
  t5: RunwayStepConfig;
  t0: RunwayStepConfig;
}

export interface Block {
  id: string;
  title: string;
  category: BlockCategory;
  startTime: string;
  endTime: string;
  recurrence: number[];
  runwayConfig: RunwayConfig;
  notificationIds: string[];
}

export type SoundGroup = "NATURE" | "RESONANCE" | "FOCUS";

export interface Sound {
  id: string;
  name: string;
  group: SoundGroup;
  assetPath: string;
}

export interface AppSettings {
  onboardingComplete: boolean;
  defaultSoundProfileId: string | null;
  volume: number;
  hapticsEnabled: boolean;
  fadeInEnabled: boolean;
}

export interface NotificationRequest {
  blockId: string;
  step: RunwayStep;
  scheduledAt: string;
  soundId: string;
  title: string;
  body: string;
}

export interface NotificationResult {
  step: RunwayStep;
  notificationId: string;
  success: boolean;
  errorCode: string | null;
}
