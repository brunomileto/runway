import { SOUNDS, getSoundById } from "../../src/domain/sounds";

describe("sounds", () => {
  it("exports the authored catalog entries and looks them up by id", () => {
    expect(SOUNDS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "gentle-rain", name: "Gentle Rain", group: "NATURE" }),
        expect.objectContaining({ id: "ocean-tide", name: "Ocean Tide", group: "NATURE" }),
        expect.objectContaining({
          id: "vibrating-hum",
          name: "Vibrating Hum",
          group: "RESONANCE",
        }),
        expect.objectContaining({ id: "soft-chime", name: "Soft Chime", group: "RESONANCE" }),
        expect.objectContaining({
          id: "aeolian-wind",
          name: "Aeolian Wind",
          group: "RESONANCE",
        }),
        expect.objectContaining({ id: "zen-garden", name: "Zen Garden", group: "FOCUS" }),
        expect.objectContaining({ id: "distant-cafe", name: "Distant Café", group: "FOCUS" }),
        expect.objectContaining({ id: "library-dust", name: "Library Dust", group: "FOCUS" }),
        expect.objectContaining({ id: "pink-noise", name: "Pink Noise", group: "FOCUS" }),
      ]),
    );
    expect(getSoundById("soft-chime")).toEqual(
      expect.objectContaining({ id: "soft-chime", name: "Soft Chime" }),
    );
    expect(getSoundById("missing-sound")).toBeUndefined();
  });
});
