/**
 * Plugin system for <vanilia-editor>: built-in features and user plugins share the exact
 * same `VaniliaPlugin` contract, global registry (`definePlugin` / `undefinePlugin`),
 * and per-editor methods (`addPlugin` / `enablePlugin` / `disablePlugin` / `getPlugin`).
 */
import type Squire from "squire-rte";
import type { IconMap, IconRenderer } from "./icons.js";
import type { LabelMap, Translate } from "./labels.js";
import type { SanitizeRules } from "./sanitizer.js";
import type { ShortcutMap } from "./shortcuts.js";
import type { ToolbarButton, ToolbarItem } from "./toolbar.js";
import type { EditorActiveState, VaniliaEditorElement } from "./vanilia-editor.js";
import type { ImagePluginApi } from "./plugins/image.js";
import type { LinkPluginApi } from "./plugins/link.js";
import type { FindPluginApi } from "./plugins/find.js";
import type { BubbleMenuPluginApi } from "./plugins/bubble-menu.js";
import type { MobileFullscreenPluginApi } from "./plugins/mobile-fullscreen.js";

/**
 * Maps plugin names to their public API returned by `editor.getPlugin(name)`.
 * Third-party plugins can augment this interface via TypeScript declaration merging.
 */
export interface VaniliaPluginMap {
  image: ImagePluginApi;
  link: LinkPluginApi;
  find: FindPluginApi;
  bubbleMenu: BubbleMenuPluginApi;
  mobileFullscreen: MobileFullscreenPluginApi;
}

/** Command handler registered by a plugin. */
export interface PluginCommand {
  allowReadOnly?: boolean;
  run(editor: VaniliaEditorElement, arg?: unknown): void;
  isActive?(editor: VaniliaEditorElement): boolean;
  isEnabled?(editor: VaniliaEditorElement): boolean;
}

/** Context passed to a plugin's `setup(ctx)` when mounted on an editor. */
export interface PluginContext {
  /** The host `<vanilia-editor>` element. */
  readonly editor: VaniliaEditorElement;
  /** The underlying Squire instance. */
  readonly squire: Squire;
  /** The `.ve-root` container inside the editor. */
  readonly root: HTMLElement;
  /** The editable `.ve-surface` element. */
  readonly surface: HTMLElement;
  /** The `.ve-stage` overlay host (outside `contenteditable`). */
  readonly overlayHost: HTMLElement;
  /** The `.ve-toolbar` element. */
  readonly toolbar: HTMLElement;
  /** The `.ve-find-slot` bar slot between toolbar and editing surface. */
  readonly barSlot: HTMLElement;

  /** Render an icon with this editor's overrides. */
  icon: IconRenderer;
  /** Translate a label key with this editor's overrides. */
  t: Translate;

  /** Whether the editor can be edited (neither disabled nor readonly). */
  isEditable(): boolean;
  /** Whether the editor is disabled (attribute or fieldset). */
  isDisabled(): boolean;
  /** Whether the editor is readonly. */
  isReadOnly(): boolean;

  /** Run an internal focus/DOM move without firing an external `change` event. */
  withInternalFocus<T>(fn: () => T): T;
  /** Sync form state, toolbar, metrics, and emit `input` / `ve:update` after a content edit. */
  notifyChange(): void;
  /** Sync toolbar buttons, metrics, and emit `ve:update` after a selection or UI change. */
  syncUI(): void;
  /** Dispatch `change` if content changed since focus entered the editor. */
  commitChangeIfDirty(): void;
  /** Set or clear the status message in the footer. */
  setStatus(message: string): void;
  /** Set or clear a named metric segment in the footer (pass `""` to remove). */
  setMetric(key: string, text: string): void;
  /** Render a list of toolbar items using this editor's buttons, icons and labels. */
  renderToolbarItems(items: readonly ToolbarItem[], iconSize?: number): string;
  /** Sync active/disabled states on `<button data-cmd="...">` inside `container`. */
  syncButtons(container: HTMLElement): void;

  /** Position and open a top-layer popover near `anchor` (or the selection). */
  showPopover(popover: HTMLElement, anchor?: Element | null): void;
  /** Close a popover opened with `showPopover()`. */
  hidePopover(popover: HTMLElement): void;
  /** Clone the current Squire selection range for restoration after a popover closes. */
  saveSelection(): Range | null;
  /** Restore a range saved with `saveSelection()` and focus the editor. */
  restoreSelection(range: Range | null): void;

  /**
   * Intercept a command before the core editor runs it.
   * Return `true` to indicate the command was handled.
   */
  onBeforeExec(handler: (command: string, arg?: unknown) => boolean | void): () => void;
  /** Contribute overrides to active state (e.g. image alignment). */
  onActiveState(
    handler: (state: EditorActiveState) => Partial<EditorActiveState> | void,
  ): () => void;
  /** Run when `disabled` or `readonly` state changes. */
  onEditableChange(handler: () => void): () => void;
  /** Run when selection or cursor state changes. */
  onSelectionChange(handler: () => void): () => void;
  /** Run after content changes (typing, paste, setHTML, commands). */
  onContentChange(handler: () => void): () => void;
  /** Run when icons or labels change, so plugin UI can re-render. */
  onRefresh(handler: () => void): () => void;
  /** Observe changes to a host HTML attribute (e.g. `"upload-url"` or `"bubble-menu"`). */
  onAttributeChange(
    name: string,
    handler: (newValue: string | null, oldValue: string | null) => void,
  ): () => void;
  /** Override `editor.focus()` when needed (return `true` if handled). */
  onFocus(handler: (options?: FocusOptions) => boolean | void): () => void;
  /** Supply an alternative element for native form validation popups. */
  setValidationAnchor(getAnchor: (() => HTMLElement | null) | null): void;
}

/** Return value of `plugin.setup(ctx)`. */
export type PluginSetupResult<Api = unknown> =
  | void
  | (() => void)
  | {
      /** Public methods exposed by `editor.getPlugin(plugin.name)`. */
      api?: Api;
      /** Cleanup run when the plugin is removed or the editor disconnects. */
      destroy?: () => void;
    };

/** A Vanilia editor plugin (built-in or user-defined). */
export interface VaniliaPlugin<Api = unknown> {
  /** Unique plugin name (letters, digits, `_` or `-`), e.g. `"image"` or `"mentions"`. */
  name: string;
  /** Whether this plugin is enabled by default when registered globally (default: `true`). */
  defaultEnabled?: boolean;
  /** Toolbar buttons contributed by this plugin (automatically removed when disabled). */
  buttons?: readonly ToolbarButton[];
  /** Non-button commands contributed by this plugin (callable via `editor.exec()`). */
  commands?: Record<string, PluginCommand>;
  /** Default keyboard shortcuts for this plugin's commands/buttons. */
  shortcuts?: ShortcutMap;
  /** Default icon markup contributed by this plugin (overridable by `setIcons()`). */
  icons?: IconMap;
  /** Default labels contributed by this plugin (overridable by `setLabels()`). */
  labels?: LabelMap;
  /** Extra HTML tags, attributes, styles or classes allowed by the sanitizer. */
  sanitize?: SanitizeRules;
  /** Called when the plugin mounts on an editor. */
  setup?(ctx: PluginContext): PluginSetupResult<Api>;
}

const builtinPlugins = new Map<string, VaniliaPlugin>();
const globalPlugins = new Map<string, VaniliaPlugin>();
const pluginListeners = new Set<() => void>();

export function validatePlugin(plugin: VaniliaPlugin): VaniliaPlugin {
  if (!plugin || typeof plugin.name !== "string" || !/^[\w-]+$/.test(plugin.name)) {
    throw new TypeError("Plugin needs a name made of letters, digits, _ or -");
  }
  if (plugin.name === "none") {
    throw new TypeError('"none" is reserved and cannot be used as a plugin name');
  }
  return plugin;
}

/** Register built-in default plugins (called internally once on module load). */
export function registerBuiltinPlugins(plugins: readonly VaniliaPlugin[]): void {
  for (const plugin of plugins) {
    builtinPlugins.set(validatePlugin(plugin).name, plugin);
  }
}

/**
 * Register a plugin globally for every `<vanilia-editor>` on the page.
 * Registering a plugin with the same `name` as a built-in replaces it globally.
 */
export function definePlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void {
  globalPlugins.set(validatePlugin(plugin as VaniliaPlugin).name, plugin as VaniliaPlugin);
  for (const listener of pluginListeners) listener();
}

/**
 * Unregister a globally defined plugin. If it replaced a built-in plugin, the built-in
 * default is restored.
 */
export function undefinePlugin(name: string): void {
  if (globalPlugins.delete(name)) {
    for (const listener of pluginListeners) listener();
  }
}

/** Names of all registered plugins (built-in and globally defined). */
export function getDefinedPlugins(): string[] {
  return [...new Set([...builtinPlugins.keys(), ...globalPlugins.keys()])];
}

/** Internal catalog of built-in plugins merged with global overrides. */
export function getPluginCatalog(): Map<string, VaniliaPlugin> {
  const map = new Map(builtinPlugins);
  for (const [name, plugin] of globalPlugins) map.set(name, plugin);
  return map;
}

/** Subscribe to `definePlugin()` / `undefinePlugin()`; returns an unsubscribe function. */
export function onPluginsChange(listener: () => void): () => void {
  pluginListeners.add(listener);
  return () => {
    pluginListeners.delete(listener);
  };
}

/** Split a `plugins` attribute string (`"-image -find mentions"`) into tokens. */
export function parsePluginTokens(attr: string | null): string[] {
  if (!attr) return [];
  return attr
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean);
}
