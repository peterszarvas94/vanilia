import { readFileSync } from "node:fs";
import { defineConfig } from "vite-plus";

// A standalone script can be the only file a CDN user downloads.
const licenses = [
  { name: "Vanilia", from: "LICENSE" },
  { name: "Squire", from: "src/engine/upstream/LICENSE" },
  { name: "Lucide", from: "src/LUCIDE-LICENSE.txt" },
];

export default defineConfig({
  pack: {
    entry: { "vanilia-editor": "src/index.ts" },
    // ES module for import maps and bundlers, plus a classic script that exposes window.Vanilia
    format: { esm: {}, iife: { dts: false } },
    globalName: "Vanilia",
    platform: "browser",
    banner: {
      js: licenses
        .map(({ name, from }) => `/*! ${name}\n${readFileSync(from, "utf8")}\n*/`)
        .join("\n"),
    },
    copy: [
      { from: "src/styles/editor.css", rename: "vanilia-editor.css" },
      ...licenses.map(({ name, from }) => ({ from, rename: `${name.toUpperCase()}-LICENSE.txt` })),
    ],
  },
  lint: {
    // The standalone npm build has no Astro dependencies. `make docs-check`
    // checks the site with its own dependencies and generated types.
    ignorePatterns: ["dist/**", "docs/**", "static/vendor/**", "src/engine/upstream/**"],
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {
    // templates/ are Go templates, not plain HTML
    ignorePatterns: ["dist/**", "static/vendor/**", "templates/**", "src/engine/upstream/**"],
  },
});
