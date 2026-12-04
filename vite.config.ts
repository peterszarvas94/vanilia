import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: { "vanilia-editor": "src/index.ts" },
    // ES module for import maps and bundlers, plus a classic script that exposes window.Vanilia
    format: { esm: {}, iife: { dts: false } },
    globalName: "Vanilia",
    platform: "browser",
    banner: "/*! Vanilia | includes Squire (MIT) | see accompanying licenses */",
    copy: [
      { from: "src/styles/editor.css", rename: "vanilia-editor.css" },
      { from: "src/engine/upstream/LICENSE", rename: "SQUIRE-LICENSE.txt" },
    ],
  },
  lint: {
    ignorePatterns: ["dist/**", "static/vendor/**", "src/engine/upstream/**"],
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {
    // templates/ are Go templates, not plain HTML
    ignorePatterns: ["dist/**", "static/vendor/**", "templates/**", "src/engine/upstream/**"],
  },
});
