/** @jest-config-loader ts-node */
/** @jest-config-loader-options {"transpileOnly": true} */
import type { Config } from "jest";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const expoPreset = require("jest-expo/jest-preset") as Config;

const config: Config = {
  ...expoPreset,
  passWithNoTests: true,
  setupFiles: [
    "<rootDir>/test-support/expo-import-meta-registry.js",
    ...(expoPreset.setupFiles ?? []),
  ],
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    ...(expoPreset.moduleNameMapper ?? {}),
    "^@react-native/js-polyfills/error-guard$":
      "<rootDir>/test-support/react-native-error-guard.js",
  },
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/scripts/"],
  coverageDirectory: "coverage",
  coverageReporters: ["lcov", "text"],
};

export default config;
