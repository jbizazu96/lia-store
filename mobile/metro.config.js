const path = require("node:path");
const {getDefaultConfig} = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

/* Code used by both the website and this app lives next to this folder. */
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, "../shared")];

module.exports = config;
