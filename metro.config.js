const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Ignore folders that Docker might create as root (prevents EACCES crashes in fallback watcher)
const exclusionRegExp = /(^|[/\\])\.scannerwork([/\\].*)?$/;
config.resolver.blockList = [exclusionRegExp, ...config.resolver.blockList];

module.exports = withNativeWind(config, {
  input: "./global.css",
});
