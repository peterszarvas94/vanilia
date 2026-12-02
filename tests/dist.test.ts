import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";

const read = (file: string) => readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");

test("dist/vanilia-editor.js is one self-contained, readable module", () => {
  const js = read("vanilia-editor.js");
  expect(js).not.toMatch(/^import\s/m);
  expect(js).toMatch(/var Squire = class/);
  expect(js).toMatch(/customElements\.define\("vanilia-editor"/);
  expect(js).not.toMatch(/<form\b[^>]*class="ve-/);
  for (const name of [
    "VaniliaEditorElement",
    "definePlugin",
    "undefinePlugin",
    "getDefinedPlugins",
    "imagePlugin",
    "linkPlugin",
    "findPlugin",
    "bubbleMenuPlugin",
    "mobileFullscreenPlugin",
    "setIcons",
    "unsetIcons",
    "getIcons",
    "ICON_NAMES",
    "createSanitizer",
    "formatHTML",
    "isSafeUrl",
    "setLabels",
    "unsetLabels",
    "getLabels",
    "defineButton",
    "undefineButton",
    "getDefinedButtons",
    "setTheme",
    "unsetTheme",
    "getTheme",
    "THEME_TOKENS",
    "DEFAULT_TOOLBAR",
    "setShortcuts",
    "disableShortcuts",
    "unsetShortcuts",
    "getShortcuts",
    "DEFAULT_SHORTCUTS",
  ]) {
    expect(js).toMatch(new RegExp(`export \\{[^}]*\\b${name}\\b`));
  }
});

test("dist ships types, the stylesheet and Squire's license", () => {
  const dts = read("vanilia-editor.d.ts");
  expect(dts).toMatch(/declare class VaniliaEditorElement/);
  for (const member of [
    "readOnly",
    "willValidate",
    "labels",
    "setCustomValidity",
    "addPlugin",
    "enablePlugin",
    "disablePlugin",
    "setPlugins",
    "unsetPlugins",
    "getPlugins",
    "getPlugin",
    "setToolbar",
    "unsetToolbar",
    "getToolbar",
    "setColorScheme",
    "unsetColorScheme",
    "getColorScheme",
    "setPlaceholder",
    "unsetPlaceholder",
    "getPlaceholder",
    "getSquire",
  ]) {
    expect(dts).toMatch(new RegExp(`\\b${member}\\b`));
  }
  expect(read("vanilia-editor.css")).toMatch(
    /@layer ve-tokens, ve-base, ve-chrome, ve-surface, ve-popovers;/,
  );
  expect(read("SQUIRE-LICENSE.txt")).toMatch(/MIT License/);
});

test("dist/vanilia-editor.iife.js is a classic script exposing window.Vanilia", () => {
  const iife = read("vanilia-editor.iife.js");
  expect(iife).not.toMatch(/^\s*(import|export)\s/m);
  expect(iife).toMatch(/^var Vanilia = \(function\(exports\) \{/m);
  expect(iife).toMatch(/customElements\.define\("vanilia-editor"/);
  for (const name of [
    "VaniliaEditorElement",
    "definePlugin",
    "undefinePlugin",
    "imagePlugin",
    "linkPlugin",
    "findPlugin",
    "bubbleMenuPlugin",
    "mobileFullscreenPlugin",
    "setLabels",
    "unsetLabels",
    "defineButton",
    "setShortcuts",
    "disableShortcuts",
    "unsetShortcuts",
    "setTheme",
    "unsetTheme",
  ]) {
    expect(iife).toMatch(new RegExp(`exports\\.${name} = `));
  }
});
