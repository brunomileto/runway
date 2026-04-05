import {
  colors,
  ghostBorderColor,
  glassStyles,
  radii,
  spacing,
  tabAccents,
  typography,
} from "../src/designSystem/tokens";

describe("design tokens", () => {
  it("exposes the expected app shell accents", () => {
    expect(colors.surface).toBe("#0C0E11");
    expect(colors.warmSand).toBe("#E3C38A");
    expect(tabAccents.sounds).toBe(colors.warmSand);
    expect(tabAccents.now).toBe(colors.primary);
  });

  it("keeps layout and typography tokens stable", () => {
    expect(spacing[6]).toBe(24);
    expect(radii.full).toBe(9999);
    expect(typography.tabLabel.fontFamily).toBe("Manrope_600SemiBold");
    expect(glassStyles.tabBar.blurIntensity).toBe(20);
    expect(ghostBorderColor).toBe("rgba(68, 72, 79, 0.15)");
  });
});
