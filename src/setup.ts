/**
 * One configuration shape for the whole page (`vanilia.setup()`) and for one editor
 * (`editor.setup()`). Each value resolves from the editor's own setup, then the page
 * setup, then the built-in default. In every map, `null` restores the inherited value.
 */
import { globalIcons, mergeIcons, type IconMap } from "./icons.js";
import { globalLabels, mergeLabels, type Label, type LabelMap } from "./labels.js";
import {
  globalShortcuts,
  mergeShortcuts,
  parseShortcuts,
  type ShortcutEntries,
  type ShortcutMap,
} from "./shortcuts.js";
import { applyGlobalTokens, type ThemeTokens } from "./theme.js";
import {
  globalButtons,
  mergeButtons,
  parseButtons,
  type ButtonEntries,
  type ButtonMap,
  type NamedButton,
} from "./toolbar.js";
import { globalPluginStates, mergePluginStates, type PluginMap } from "./plugins.js";

/** Options for `vanilia.setup()` and `editor.setup()`. Every key is optional and merges. */
export interface VaniliaSetup {
  /** Label text by name. `null` restores the inherited label. */
  labels?: LabelMap;
  /** Icon markup by name; new names add icons for custom buttons. `null` restores one. */
  icons?: IconMap;
  /** `--ve-*` theme tokens, camelCased. `null` removes one. */
  theme?: ThemeTokens;
  /** Key combinations by command or button name. `[]` removes them, `null` restores them. */
  shortcuts?: ShortcutMap;
  /** Custom toolbar buttons by name. `null` removes one. */
  buttons?: ButtonMap;
  /** Plugins by name: `true` enables, `false` disables, `null` restores the inherited state. */
  plugins?: PluginMap;
}

/** One level of setup: the page's, or one editor's. */
export interface SetupLayer {
  labels: Map<string, Label>;
  icons: Map<string, string>;
  shortcuts: Map<string, string[]>;
  buttons: Map<string, NamedButton>;
  plugins: Map<string, boolean>;
}

/** Create an empty setup layer. */
export function createLayer(): SetupLayer {
  return {
    labels: new Map(),
    icons: new Map(),
    shortcuts: new Map(),
    buttons: new Map(),
    plugins: new Map(),
  };
}

/** The page's setup layer. */
export const globalLayer: SetupLayer = {
  labels: globalLabels,
  icons: globalIcons,
  shortcuts: globalShortcuts,
  buttons: globalButtons,
  plugins: globalPluginStates,
};

/**
 * Validate `options`, then write them into `layer`. Throws (writing nothing) when a
 * button or shortcut is invalid. Returns the theme tokens to apply.
 */
export function applySetup(layer: SetupLayer, options: VaniliaSetup = {}): ThemeTokens | undefined {
  if (!options || typeof options !== "object") {
    throw new TypeError("setup() takes an options object");
  }
  const shortcuts: ShortcutEntries = options.shortcuts ? parseShortcuts(options.shortcuts) : [];
  const buttons: ButtonEntries = options.buttons ? parseButtons(options.buttons) : [];
  for (const [name, value] of Object.entries(options.plugins ?? {})) {
    if (value != null && typeof value !== "boolean") {
      throw new TypeError(`Plugin "${name}" must be true, false or null`);
    }
  }
  if (options.labels) mergeLabels(layer.labels, options.labels);
  if (options.icons) mergeIcons(layer.icons, options.icons);
  mergeShortcuts(layer.shortcuts, shortcuts);
  mergeButtons(layer.buttons, buttons);
  if (options.plugins) mergePluginStates(layer.plugins, options.plugins);
  return options.theme;
}

const listeners = new Set<() => void>();

/** Subscribe to `vanilia.setup()` calls; returns an unsubscribe function. */
export function onSetupChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Labels, icons, theme tokens, shortcuts, custom buttons and plugins for every editor on the page,
 * including ones already mounted. An editor's own `editor.setup()` wins over it; each call
 * merges. See [Configuration](/docs/setup).
 */
export function setup(options: VaniliaSetup = {}): void {
  const theme = applySetup(globalLayer, options);
  if (theme) applyGlobalTokens(theme);
  for (const listener of listeners) listener();
}
