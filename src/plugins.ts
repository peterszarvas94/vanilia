/**
 * Plugin system for <vanilia-editor>: built-in features and user plugins share the exact
 * same `VaniliaPlugin` contract, global registry (`definePlugin` / `undefinePlugin`), and
 * per-editor state through `setup({ plugins })` and the `plugins` attribute.
 */
import type { EditingCommand } from "./engine/formatting.js";
import type { IconMap, IconRenderer } from "./icons.js";
import type { LabelMap, Translate } from "./labels.js";
import { parseShortcuts, type ShortcutMap } from "./shortcuts.js";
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

/** A command contributed by a plugin, callable via `editor.exec()` and keyboard shortcuts. */
export interface PluginCommand {
  /** Whether the command still runs while the editor is readonly (e.g. `find`). */
  allowReadOnly?: boolean;
  run(editor: VaniliaEditorElement, arg?: string): void;
  isActive?(editor: VaniliaEditorElement): boolean;
  isEnabled?(editor: VaniliaEditorElement): boolean;
  /** Run instead of `run()` when triggered from a keyboard shortcut. */
  onShortcut?(editor: VaniliaEditorElement): void;
}

/** Context passed to a plugin's `setup(ctx)` when it mounts on an editor. */
export interface PluginContext {
  /** The host `<vanilia-editor>` element. */
  readonly editor: VaniliaEditorElement;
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
  /** Aborted when the plugin unmounts. Pass it to event listeners to clean them up. */
  readonly signal: AbortSignal;
  /** Convert HTML to browser-sanitized nodes, or to plain text without the Sanitizer API. */
  sanitizeHTML(html: string): DocumentFragment;
  /** Apply a built-in editing operation without redispatching through `editor.exec()`. */
  runEditingCommand(this: void, command: EditingCommand): void;
  /** Indent or outdent the selected list items. */
  changeListLevel(direction: "indent" | "outdent", range: Range): void;
  /** Record an undo checkpoint before editing the document directly. */
  saveUndoState(this: void): void;
  /** Insert an image at the selection and return its DOM element. */
  insertImage(
    this: void,
    src: string,
    attrs?: { alt?: string; style?: string },
  ): HTMLImageElement | null;
  /** Turn the selection into a link. */
  makeLink(href: string, attrs?: { target?: string; rel?: string; text?: string }): void;
  /** Remove a link at the selection. */
  removeLink(): void;
  /** Modify a sanitized HTML fragment before paste or drop inserts it. Return false to cancel. */
  onHTMLPaste(this: void, handler: (fragment: DocumentFragment) => false | void): () => void;
  /** Receive the first image file when the clipboard is handled as an image paste. */
  onImagePaste(this: void, handler: (file: File) => void): () => void;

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
  /** Handle an editing key unless an explicit shortcut takes precedence. */
  onEditingKey(shortcut: string, handler: (event: KeyboardEvent, range: Range) => void): () => void;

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
  /** Clone the current selection range for restoration after a popover closes. */
  saveSelection(this: void): Range | null;
  /** Set the editing selection without taking focus. */
  setSelection(this: void, range: Range): void;
  /** Focus the editing surface directly, bypassing plugin focus overrides. */
  focusSurface(this: void): void;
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
  onContentChange(this: void, handler: () => void): () => void;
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
  /** Whether this plugin is enabled by default (default: `false` for custom plugins). */
  defaultEnabled?: boolean;
  /** Toolbar buttons contributed by this plugin, keyed by name (same shape as `setup({ buttons })`). */
  buttons?: Readonly<Record<string, ToolbarButton>>;
  /** Non-button commands contributed by this plugin (callable via `editor.exec()`). */
  commands?: Readonly<Record<string, PluginCommand>>;
  /** Default keyboard shortcuts for this plugin's commands and buttons. */
  shortcuts?: ShortcutMap;
  /** Default icons, overridden by page or editor setup. */
  icons?: IconMap;
  /** Default labels, overridden by page or editor setup. */
  labels?: LabelMap;
  /** Native beforeinput types owned by this feature, blocked when the plugin is inactive. */
  inputTypes?: readonly string[];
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
  if (plugin.setup !== undefined && typeof plugin.setup !== "function") {
    throw new TypeError(`Plugin "${plugin.name}" needs a setup() function`);
  }
  for (const [name, action] of [
    ...Object.entries(plugin.buttons ?? {}),
    ...Object.entries(plugin.commands ?? {}),
  ]) {
    if (!/^[\w-]+$/.test(name) || typeof action?.run !== "function") {
      throw new TypeError(`Invalid action "${name}" in plugin "${plugin.name}"`);
    }
  }
  if (plugin.shortcuts) parseShortcuts(plugin.shortcuts);
  return plugin;
}

/** Register built-in default plugins (called internally once on module load). */
export function registerBuiltinPlugins(plugins: readonly VaniliaPlugin[]): void {
  for (const plugin of plugins) {
    builtinPlugins.set(validatePlugin(plugin).name, plugin);
  }
}

/**
 * Register a plugin globally for every `<vanilia-editor>` on the page. A plugin is enabled
 * through `setup({ plugins })`, the `plugins` attribute, or `defaultEnabled`. Registering a
 * plugin with the same `name` as a built-in replaces it globally.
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

/** Split a `plugins` attribute string (`"-image -find mentions none"`) into tokens. */
export function parsePluginTokens(attr: string | null): string[] {
  if (!attr) return [];
  return attr
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean);
}

/** Per-plugin enable/disable overrides: `true` enables, `false` disables, `null` restores. */
export type PluginMap = Record<string, boolean | null | undefined>;

/** Plugin enable state set with `vanilia.setup()`. */
export const globalPluginStates = new Map<string, boolean>();

/** Write plugin enable/disable overrides into `target`; `null` deletes an entry. */
export function mergePluginStates(target: Map<string, boolean>, map: PluginMap): void {
  for (const [name, value] of Object.entries(map)) {
    if (value == null) target.delete(name);
    else target.set(name, Boolean(value));
  }
}
