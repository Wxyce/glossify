import { build } from "vite";

await build({
  configFile: "./vite.config.mjs",
  base: "./",
});
console.log("Build completed.");
