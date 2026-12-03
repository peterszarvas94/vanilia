import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";

const read = (file: string) => readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");

const API = ["setup", "VaniliaEditorElement", "defaults", "names", "formatShortcut", "isSafeUrl"];

test("dist/vanilia-editor.js is one self-contained module with only a default export", () => {
  const js = read("vanilia-editor.js");
  expect(js).not.toMatch(/^import\s/m);
  expect(js).toMatch(/var Squire = class/);
  expect(js).toMatch(/customElements\.define\("vanilia-editor"/);
  expect(js).not.toMatch(/<form\b[^>]*class="ve-/);
  expect(js.match(/^export .*/gm)).toEqual(["export { vanilia as default };"]);
  const api = js.slice(js.indexOf("const vanilia = Object.freeze({"));
  for (const name of API) expect(api).toMatch(new RegExp(`\\b${name}\\b`));
});

test("dist ships types, the stylesheet and Squire's license", () => {
  const dts = read("vanilia-editor.d.ts");
  expect(dts).toMatch(/declare class VaniliaEditorElement/);
  for (const member of ["readOnly", "willValidate", "labels", "setCustomValidity", "setup"]) {
    expect(dts).toMatch(new RegExp(`\\b${member}\\b`));
  }
  expect(dts).toMatch(/interface VaniliaSetup/);
  expect(dts).toMatch(/vanilia as default/);
  expect(read("vanilia-editor.css")).toMatch(
    /@layer ve-tokens, ve-base, ve-chrome, ve-surface, ve-popovers;/,
  );
  expect(read("SQUIRE-LICENSE.txt")).toMatch(/MIT License/);
});

test("dist/custom-elements.json describes the element and the vanilia object", () => {
  const manifest = JSON.parse(read("custom-elements.json"));
  expect(manifest.modules).toHaveLength(1);
  const [element, ...rest] = manifest.modules[0].declarations;
  expect(element.tagName).toBe("vanilia-editor");
  expect(element.attributes.map((a: { name: string }) => a.name)).toContain("toolbar");
  expect(element.members.map((m: { name: string }) => m.name)).toContain("setup");
  expect(rest.map((d: { name: string }) => d.name)).toContain("vanilia.setup");
});

test("dist/vanilia-editor.iife.js is a classic script setting window.Vanilia to the API", () => {
  const iife = read("vanilia-editor.iife.js");
  expect(iife).not.toMatch(/^\s*(import|export)\s/m);
  expect(iife).toMatch(/^var Vanilia = \(function\(\) \{/m);
  expect(iife).toMatch(/customElements\.define\("vanilia-editor"/);
  const api = iife.slice(iife.lastIndexOf("return Object.freeze({"));
  for (const name of API) expect(api).toMatch(new RegExp(`\\b${name}\\b`));
});
