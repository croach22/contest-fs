import { Config, WebpackOverrideFn } from "@remotion/cli/config";
import path from "path";

Config.setEntryPoint("./src/remotion/index.ts");

export const webpackOverride: WebpackOverrideFn = (config) => {
  return {
    ...config,
    resolve: {
      ...config.resolve,
      alias: {
        ...(config.resolve?.alias ?? {}),
        "@": path.resolve(__dirname, "src"),
      },
    },
  };
};

Config.overrideWebpackConfig(webpackOverride);
