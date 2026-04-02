/** @jest-config-loader ts-node */
/** @jest-config-loader-options {"transpileOnly": true} */
import type { Config } from "jest";

const config: Config = {
  preset: "jest-expo",
  passWithNoTests: true,
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@react-native/js-polyfills/error-guard$":
      "<rootDir>/test-support/react-native-error-guard.js",
  },
  transformIgnorePatterns: [
    "node_modules/(?!(?:.pnpm/)?((jest-)?react-native|@react-native(?:\\+[^/]+)?|@react-native/.*|expo(nent)?(?:-[^/]+)?|@expo(nent)?(?:\\+[^/]+)?|@expo(nent)?/.*|@expo-google-fonts(?:\\+[^/]+)?|@expo-google-fonts/.*|react-navigation|@react-navigation(?:\\+[^/]+)?|@react-navigation/.*|@sentry(?:\\+react-native)?|@sentry/react-native|native-base|react-native-svg))",
    "node_modules/react-native-reanimated/plugin/",
  ],
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/scripts/"],
  coverageDirectory: "coverage",
  coverageReporters: ["lcov", "text"],
};

export default config;
