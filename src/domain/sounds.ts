import type { Sound } from "./types";

export const SOUNDS: Sound[] = [
  {
    id: "gentle-rain",
    name: "Gentle Rain",
    group: "NATURE",
    assetPath: "assets/sounds/gentle-rain.mp3",
  },
  {
    id: "ocean-tide",
    name: "Ocean Tide",
    group: "NATURE",
    assetPath: "assets/sounds/ocean-tide.mp3",
  },
  {
    id: "vibrating-hum",
    name: "Vibrating Hum",
    group: "RESONANCE",
    assetPath: "assets/sounds/vibrating-hum.mp3",
  },
  {
    id: "soft-chime",
    name: "Soft Chime",
    group: "RESONANCE",
    assetPath: "assets/sounds/soft-chime.mp3",
  },
  {
    id: "aeolian-wind",
    name: "Aeolian Wind",
    group: "RESONANCE",
    assetPath: "assets/sounds/aeolian-wind.mp3",
  },
  {
    id: "zen-garden",
    name: "Zen Garden",
    group: "FOCUS",
    assetPath: "assets/sounds/zen-garden.mp3",
  },
  {
    id: "distant-cafe",
    name: "Distant Café",
    group: "FOCUS",
    assetPath: "assets/sounds/distant-cafe.mp3",
  },
  {
    id: "library-dust",
    name: "Library Dust",
    group: "FOCUS",
    assetPath: "assets/sounds/library-dust.mp3",
  },
  {
    id: "pink-noise",
    name: "Pink Noise",
    group: "FOCUS",
    assetPath: "assets/sounds/pink-noise.mp3",
  },
];

export function getSoundById(id: string): Sound | undefined {
  return SOUNDS.find((sound) => sound.id === id);
}
