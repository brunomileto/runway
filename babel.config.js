/**
 * @param {{ cache(value: boolean): void }} api
 * @returns {{ presets: string[] }}
 */
module.exports = function (api) {
  api.cache(true);

  return {
    presets: ["babel-preset-expo"],
  };
};
