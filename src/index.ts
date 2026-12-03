/**
 * Importing this module registers <vanilia-editor>. The only runtime export is the
 * `vanilia` object (`window.Vanilia` in the classic script); everything else is a type.
 *
 *   import vanilia from "vanilia-editor";
 *   vanilia.setup({ labels: { bold: "Fett" } }); // every editor on the page
 *   editor.setup({ labels: { bold: "Dick" } });  // one editor; wins over vanilia.setup()
 */
import { VaniliaEditorElement } from "./vanilia-editor.js";
import { setup } from "./setup.js";
import { icon, ICON_NAMES } from "./icons.js";
import { createTranslator, DEFAULT_LABELS, LABEL_NAMES } from "./labels.js";
import { BUTTON_NAMES, DEFAULT_BUBBLE_MENU, DEFAULT_TOOLBAR } from "./toolbar.js";
import { DEFAULT_SHORTCUTS, formatShortcut } from "./shortcuts.js";
import { THEME_TOKENS, tokenVar } from "./theme.js";
import { formatHTML, isSafeUrl, normalizeExportHTML, sanitizeToDOMFragment } from "./sanitizer.js";
import { definePlugin, getDefinedPlugins, undefinePlugin } from "./plugins.js";
import { createImageResizeExtension } from "./extensions/image-resize.js";
import { createBubbleMenuExtension } from "./extensions/bubble-menu.js";
import { createFindReplaceExtension } from "./extensions/find-replace.js";

const vanilia = Object.freeze({
  setup,
  /**
   * Register a plugin globally for every `<vanilia-editor>` on the page. Enable it with
   * `setup({ plugins })` or the `plugins` attribute. See [Plugins](/docs/plugins).
   */
  definePlugin,
  /** Unregister a globally defined plugin. */
  undefinePlugin,
  /** Names of all registered plugins (built-in and defined). */
  getDefinedPlugins,
  /** The element class, for `instanceof` checks and subclassing. */
  VaniliaEditorElement,
  /** The built-in defaults. */
  defaults: Object.freeze({
    labels: DEFAULT_LABELS,
    shortcuts: DEFAULT_SHORTCUTS,
    toolbar: DEFAULT_TOOLBAR,
    bubbleMenu: DEFAULT_BUBBLE_MENU,
  }),
  /** Names of the built-in labels, icons, toolbar buttons and theme tokens. */
  names: Object.freeze({
    labels: LABEL_NAMES,
    icons: ICON_NAMES,
    buttons: BUTTON_NAMES,
    themeTokens: THEME_TOKENS,
  }),
  icon,
  createTranslator,
  formatShortcut,
  tokenVar,
  formatHTML,
  isSafeUrl,
  sanitizeToDOMFragment,
  normalizeExportHTML,
  createImageResizeExtension,
  createBubbleMenuExtension,
  createFindReplaceExtension,
});

export default vanilia;

export type {
  VaniliaEditorElement,
  EditorActiveState,
  EditorCommand,
  ToolbarLayout,
  VaniliaEditorDetail,
} from "./vanilia-editor.js";
export type { VaniliaSetup } from "./setup.js";
export type { IconMap, IconName, IconRenderer } from "./icons.js";
export type { Label, LabelMap, LabelName, LabelVars, Translate } from "./labels.js";
export type { BuiltinButtonName, ButtonMap, ToolbarButton, ToolbarItem } from "./toolbar.js";
export type { Shortcut, ShortcutMap, ShortcutName } from "./shortcuts.js";
export type { ColorScheme, ThemeToken, ThemeTokens } from "./theme.js";
export type { SanitizeRules } from "./sanitizer.js";
export type {
  PluginCommand,
  PluginContext,
  PluginMap,
  PluginSetupResult,
  VaniliaPlugin,
  VaniliaPluginMap,
} from "./plugins.js";
export type { FormatName } from "./extensions/formatting.js";
export type { HeadingLevel } from "./extensions/headings.js";
export type { ImageAlign, UploadHandler } from "./extensions/image-resize.js";
