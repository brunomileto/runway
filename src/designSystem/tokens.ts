export const colors = {
  background: "#0C0E11",
  surface: "#0C0E11",
  surfaceDim: "#0C0E11",
  surfaceBright: "#282C33",
  surfaceContainerLowest: "#000000",
  surfaceContainerLow: "#111418",
  surfaceContainer: "#171A1E",
  surfaceContainerHigh: "#1C2025",
  surfaceContainerHighest: "#22262C",
  surfaceVariant: "#22262C",
  primary: "#AEC6FF",
  primaryDim: "#7EA7FE",
  primaryContainer: "#1E4FA1",
  secondary: "#CDBDFF",
  secondaryDim: "#B39DFF",
  secondaryContainer: "#402A85",
  tertiary: "#B8FFE8",
  tertiaryDim: "#92E4CB",
  tertiaryContainer: "#A0F3D9",
  warmSand: "#E3C38A",
  outline: "#72767D",
  outlineVariant: "#44484F",
  onBackground: "#E2E5EE",
  onSurface: "#E2E5EE",
  onSurfaceVariant: "#A7ABB3",
  onPrimary: "#003D8A",
  onPrimaryContainer: "#D9E3FF",
  onSecondary: "#452F8A",
  onSecondaryContainer: "#C6B5FF",
  onTertiary: "#006653",
  onTertiaryContainer: "#005D4C",
  error: "#FA746F",
  errorDim: "#C54D4A",
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 56,
  16: 88,
} as const;

export const radii = {
  sm: 4,
  lg: 8,
  xl: 24,
  full: 9999,
} as const;

export const typography = {
  display: {
    fontFamily: "NotoSerif_700Bold",
    fontSize: 56,
    lineHeight: 64,
    letterSpacing: -1.12,
  },
  headline: {
    fontFamily: "NotoSerif_700Bold",
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -0.8,
  },
  title: {
    fontFamily: "NotoSerif_400Regular",
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.48,
  },
  sectionLabel: {
    fontFamily: "Manrope_600SemiBold",
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 3.3,
  },
  body: {
    fontFamily: "Manrope_400Regular",
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMuted: {
    fontFamily: "Manrope_400Regular",
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: 0,
  },
  tabLabel: {
    fontFamily: "Manrope_600SemiBold",
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 2,
  },
} as const;

export const tabAccents = {
  now: colors.primary,
  blocks: colors.primary,
  weekly: colors.primary,
  sounds: colors.warmSand,
} as const;

export const glassStyles = {
  tabBar: {
    backgroundColor: "rgba(12, 14, 17, 0.8)",
    borderColor: "rgba(68, 72, 79, 0.1)",
    blurIntensity: 20,
  },
  topBar: {
    backgroundColor: "rgba(12, 14, 17, 0.6)",
    borderColor: "rgba(68, 72, 79, 0.1)",
    blurIntensity: 20,
  },
  floatingPanel: {
    backgroundColor: "rgba(40, 44, 51, 0.8)",
    borderColor: "rgba(68, 72, 79, 0.2)",
    blurIntensity: 24,
  },
  ambientShadow: {
    shadowColor: colors.onSurface,
    shadowOpacity: 0.05,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
} as const;

export const ghostBorderColor = "rgba(68, 72, 79, 0.15)";
