import { expect, test } from "vite-plus/test";
import {
  definePlugin,
  getDefinedPlugins,
  parsePluginTokens,
  registerBuiltinPlugins,
  undefinePlugin,
} from "../src/plugins.js";
import { imagePlugin } from "../src/plugins/image.js";
import { linkPlugin } from "../src/plugins/link.js";
import { findPlugin } from "../src/plugins/find.js";
import { bubbleMenuPlugin } from "../src/plugins/bubble-menu.js";
import { mobileFullscreenPlugin } from "../src/plugins/mobile-fullscreen.js";
import { getIcons, setIcons, unsetIcons } from "../src/icons.js";
import { getLabels, setLabels, unsetLabels } from "../src/labels.js";
import { disableShortcuts, getShortcuts, setShortcuts, unsetShortcuts } from "../src/shortcuts.js";

registerBuiltinPlugins([
  imagePlugin(),
  linkPlugin(),
  bubbleMenuPlugin(),
  findPlugin(),
  mobileFullscreenPlugin(),
]);

test("parsePluginTokens parses removals, additions, and none", () => {
  expect(parsePluginTokens(null)).toEqual([]);
  expect(parsePluginTokens("")).toEqual([]);
  expect(parsePluginTokens("-image")).toEqual(["-image"]);
  expect(parsePluginTokens("-image -find, mentions")).toEqual(["-image", "-find", "mentions"]);
  expect(parsePluginTokens("none link")).toEqual(["none", "link"]);
});

test("built-in plugins are registered and expose expected contributions", () => {
  const names = getDefinedPlugins();
  expect(names).toContain("image");
  expect(names).toContain("link");
  expect(names).toContain("find");
  expect(names).toContain("bubbleMenu");
  expect(names).toContain("mobileFullscreen");

  const img = imagePlugin();
  expect(img.name).toBe("image");
  expect(img.sanitize?.tags).toContain("IMG");
  expect(img.buttons?.map((b) => b.name)).toEqual(["image"]);
  expect(img.commands?.insertImage).toBeDefined();

  const link = linkPlugin();
  expect(link.name).toBe("link");
  expect(link.sanitize?.tags).toContain("A");
  expect(link.shortcuts?.link).toEqual(["Mod+K"]);

  const find = findPlugin();
  expect(find.name).toBe("find");
  expect(find.buttons?.[0].allowReadOnly).toBe(true);
  expect(find.shortcuts?.find).toEqual(["Mod+F"]);

  expect(bubbleMenuPlugin().name).toBe("bubbleMenu");
  expect(mobileFullscreenPlugin().defaultEnabled).toBe(false);
});

test("definePlugin and undefinePlugin register, override, and restore plugins", () => {
  definePlugin({ name: "custom-test" });
  expect(getDefinedPlugins()).toContain("custom-test");

  undefinePlugin("custom-test");
  expect(getDefinedPlugins()).not.toContain("custom-test");

  // Overriding a built-in and undefining restores it
  definePlugin(imagePlugin({ widthPresets: ["50%", "100%"] }));
  expect(getDefinedPlugins()).toContain("image");
  undefinePlugin("image");
  expect(getDefinedPlugins()).toContain("image");

  expect(() => definePlugin({ name: "none" })).toThrow(TypeError);
  expect(() => definePlugin({ name: "bad name!" })).toThrow(TypeError);
});

test("global set/unset/get helpers are explicit and reject null overloads", () => {
  setIcons({ sparkle: "<svg></svg>" });
  expect(getIcons().sparkle).toBe("<svg></svg>");
  unsetIcons("sparkle");
  expect(getIcons().sparkle).toBeUndefined();
  expect(() => setIcons({ sparkle: null as unknown as string })).toThrow(TypeError);

  setLabels({ bold: "Fett" });
  expect(getLabels().bold).toBe("Fett");
  unsetLabels("bold");
  expect(getLabels().bold).toBe("Bold");
  expect(() => setLabels({ bold: null as unknown as string })).toThrow(TypeError);

  setShortcuts({ bold: "Mod+Shift+B" });
  expect(getShortcuts().bold).toEqual(["Mod+Shift+B"]);
  disableShortcuts("find");
  expect(getShortcuts().find).toBeUndefined();
  unsetShortcuts("bold", "find");
  expect(getShortcuts().bold).toEqual(["Mod+B"]);
  expect(getShortcuts().find).toEqual(["Mod+F"]);

  disableShortcuts();
  expect(getShortcuts()).toEqual({});
  unsetShortcuts();
  expect(getShortcuts().bold).toEqual(["Mod+B"]);
});
