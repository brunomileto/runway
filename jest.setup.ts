import { cleanup } from "@testing-library/react-native";

const originalConsoleError = console.error;

console.error = (...args: unknown[]): void => {
  const [firstArg] = args;

  if (typeof firstArg === "string" && firstArg.includes("Failed to set polyfill.")) {
    return;
  }

  originalConsoleError(...args);
};

afterEach((): void => {
  cleanup();
});
