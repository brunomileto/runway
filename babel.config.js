/**
 * @param {{ cache(value: boolean): void }} api
 * @returns {{ presets: string[]; plugins: string[] }}
 */
module.exports = function (api) {
  const env = api.env();
  api.cache.using(() => env);
  const isTest = env === "test";

  return {
    presets: isTest ? ["babel-preset-expo"] : ["babel-preset-expo", "nativewind/babel"],
    plugins: ["react-native-reanimated/plugin"],
  };
};
