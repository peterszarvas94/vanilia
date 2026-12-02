import Squire from "squire-rte";
import {
  getIcons,
  icon,
  ICON_NAMES,
  mergeIcons,
  onIconsChange,
  setIcons,
  unsetIcons,
  type IconMap,
  type IconName,
} from "./icons.js";
import {
  createSanitizer,
  formatHTML,
  normalizeExportHTML,
  type SanitizeRules,
} from "./sanitizer.js";
import {
  execCommand,
  getActiveState,
  isActive,
  type ActiveState,
  type Command,
  type FormatName,
} from "./extensions/formatting.js";
import type { HeadingLevel } from "./extensions/headings.js";
import {
  applyLabels,
  createTranslator,
  DEFAULT_LABELS,
  getGlobalLabels,
  getLabels,
  LABEL_NAMES,
  mergeLabels,
  onLabelsChange,
  setLabels,
  unsetLabels,
  type Label,
  type LabelMap,
  type LabelName,
} from "./labels.js";
import {
  BUTTON_NAMES,
  CORE_BUTTONLESS_COMMANDS,
  CORE_BUTTONS,
  DEFAULT_TOOLBAR,
  defineButton,
  getDefinedButtonMap,
  getDefinedButtons,
  onButtonsChange,
  parseLayoutAttribute,
  undefineButton,
  validateButton,
  type BuiltinButtonName,
  type ToolbarButton,
  type ToolbarItem,
} from "./toolbar.js";
import {
  areGlobalShortcutsDisabled,
  ariaShortcut,
  CORE_SHORTCUTS,
  disableShortcuts,
  formatShortcut,
  getGlobalShortcuts,
  getShortcuts,
  mergeShortcuts,
  NATIVE_EDITING_KEYS,
  onShortcutsChange,
  setShortcuts,
  SQUIRE_DEFAULT_KEYS,
  squireKeys,
  unsetShortcuts,
  type Shortcut,
  type ShortcutMap,
} from "./shortcuts.js";
import {
  applyTokens,
  getTheme,
  readTokens,
  removeTokens,
  setTheme,
  THEME_TOKENS,
  unsetTheme,
  type ColorScheme,
  type ThemeToken,
  type ThemeTokens,
} from "./theme.js";
import {
  definePlugin,
  getDefinedPlugins,
  getPluginCatalog,
  onPluginsChange,
  parsePluginTokens,
  registerBuiltinPlugins,
  undefinePlugin,
  validatePlugin,
  type PluginCommand,
  type PluginContext,
  type VaniliaPlugin,
  type VaniliaPluginMap,
} from "./plugins.js";
import { imagePlugin } from "./plugins/image.js";
import { linkPlugin } from "./plugins/link.js";
import { findPlugin } from "./plugins/find.js";
import { bubbleMenuPlugin } from "./plugins/bubble-menu.js";
import { mobileFullscreenPlugin } from "./plugins/mobile-fullscreen.js";

// Register built-in plugins on module load so every editor uses the same plugin pipeline
registerBuiltinPlugins([
  imagePlugin(),
  linkPlugin(),
  bubbleMenuPlugin(),
  findPlugin(),
  mobileFullscreenPlugin(),
]);

/** Commands accepted by `editor.exec()`: core formatting commands plus built-in plugin commands. */
export type EditorCommand =
  | Command
  | "link"
  | "makeLink"
  | "removeLink"
  | "image"
  | "insertImage"
  | "find";

type KeyHandler = (squire: Squire, event: KeyboardEvent, range: Range) => void;

/** Core commands that a shortcut can run even without a toolbar button. */
const CORE_COMMANDS = new Set<string>([...Object.keys(CORE_BUTTONS), ...CORE_BUTTONLESS_COMMANDS]);

/** Internal form/input events stopped at the Light DOM boundary so only normalized host events escape. */
const INTERNAL_EVENTS = ["input", "change", "beforeinput", "submit", "invalid"] as const;

/** Events that would let Squire change a readonly surface. */
const READONLY_BLOCKED_EVENTS = ["beforeinput", "paste", "cut", "drop", "keydown"] as const;

/** Keys Squire handles itself to change content. */
const READONLY_BLOCKED_KEYS = new Set(["Backspace", "Delete", "Enter", "Process", "Dead"]);

const DEFAULT_TOOLBAR_SET = new Set<string>(DEFAULT_TOOLBAR);

/** Active formats at the selection, including alignment. */
export interface EditorActiveState extends ActiveState {
  alignLeft: boolean;
  alignCenter: boolean;
  alignRight: boolean;
}

/** `detail` of the `ve:update` / `editorupdate` events. */
export interface VaniliaEditorDetail {
  html: string;
  text: string;
  words: number;
  images: number;
  active: EditorActiveState;
  canUndo: boolean;
  canRedo: boolean;
}

interface MountedPlugin {
  plugin: VaniliaPlugin;
  api: unknown;
  destroy(): void;
}

// Lets the module load where HTMLElement is missing (e.g. server-side imports)
const BaseHTMLElement = (
  typeof HTMLElement !== "undefined" ? HTMLElement : class {}
) as typeof HTMLElement;

/**
 * `<vanilia-editor>` — Form-Associated Custom Element (`ElementInternals`)
 * powered by bundled Fastmail Squire + modular runtime plugins.
 */
export class VaniliaEditorElement extends BaseHTMLElement {
  static formAssociated = true;
  static observedAttributes = [
    "placeholder",
    "disabled",
    "readonly",
    "required",
    "value",
    "toolbar",
    "shortcuts",
    "plugins",
    "mobile-fullscreen",
  ];

  // ---- Static global registries (mirror module exports for classic script usage) ----

  static definePlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void {
    definePlugin(plugin);
  }

  static undefinePlugin(name: string): void {
    undefinePlugin(name);
  }

  static getDefinedPlugins(): string[] {
    return getDefinedPlugins();
  }

  static setIcons(map: IconMap): void {
    setIcons(map);
  }

  static unsetIcons(...names: string[]): void {
    unsetIcons(...names);
  }

  static getIcons(): Record<string, string> {
    return getIcons();
  }

  static get iconNames(): readonly IconName[] {
    return ICON_NAMES;
  }

  static setLabels(map: LabelMap): void {
    setLabels(map);
  }

  static unsetLabels(...names: string[]): void {
    unsetLabels(...names);
  }

  static getLabels(): Record<string, Label> {
    return getLabels();
  }

  static get labelNames(): readonly LabelName[] {
    return LABEL_NAMES;
  }

  static defineButton(button: ToolbarButton): void {
    defineButton(button);
  }

  static undefineButton(name: string): void {
    undefineButton(name);
  }

  static getDefinedButtons(): ToolbarButton[] {
    return getDefinedButtons();
  }

  static get buttonNames(): readonly BuiltinButtonName[] {
    return BUTTON_NAMES;
  }

  static setShortcuts(map: ShortcutMap): void {
    setShortcuts(map);
  }

  static disableShortcuts(...commands: string[]): void {
    disableShortcuts(...commands);
  }

  static unsetShortcuts(...commands: string[]): void {
    unsetShortcuts(...commands);
  }

  static getShortcuts(): Record<string, Shortcut[]> {
    return getShortcuts();
  }

  static setTheme(tokens: ThemeTokens): void {
    setTheme(tokens);
  }

  static unsetTheme(...tokens: ThemeToken[]): void {
    unsetTheme(...tokens);
  }

  static getTheme(): Partial<Record<ThemeToken, string>> {
    return getTheme();
  }

  static get themeTokens(): readonly ThemeToken[] {
    return THEME_TOKENS;
  }

  // ---- Instance state ----

  #iconOverrides = new Map<string, string>();
  #pluginIcons = new Map<string, string>();
  #icon = (name: string, size?: number) => icon(name, size, this.#iconOverrides, this.#pluginIcons);

  #labelOverrides = new Map<string, Label>();
  #pluginLabels = new Map<string, Label>();
  #t = createTranslator(this.#labelOverrides, this.#pluginLabels);

  #buttons = new Map<string, ToolbarButton>();
  #pluginButtons = new Map<string, ToolbarButton>();
  #pluginCommands = new Map<string, PluginCommand>();
  #pluginShortcuts = new Map<string, Shortcut[]>();

  #shortcutOverrides = new Map<string, Shortcut[]>();
  #shortcutsDisabledAll = false;

  #localPlugins = new Map<string, VaniliaPlugin>();
  #localEnabledPlugins = new Set<string>();
  #localDisabledPlugins = new Set<string>();
  #activePlugins = new Map<string, MountedPlugin>();
  #reconciling = false;

  #beforeExecHooks = new Set<(command: string, arg?: unknown) => boolean | void>();
  #activeStateHooks = new Set<(state: EditorActiveState) => Partial<EditorActiveState> | void>();
  #editableChangeHooks = new Set<() => void>();
  #selectionChangeHooks = new Set<() => void>();
  #contentChangeHooks = new Set<() => void>();
  #refreshHooks = new Set<() => void>();
  #focusHooks = new Set<(options?: FocusOptions) => boolean | void>();
  #attrHooks = new Map<string, Set<(newVal: string | null, oldVal: string | null) => void>>();
  #validationAnchorHooks = new Set<() => HTMLElement | null>();
  #metrics = new Map<string, string>();
  #attrObserver: MutationObserver | null = null;

  #sanitizer: (html: string, editor?: Squire) => DocumentFragment = createSanitizer();
  #unsubscribers: (() => void)[] = [];
  #boundKeys: string[] = [];
  #activeCheckDepth = new Set<string>();

  #internals: ElementInternals;
  #squire: Squire | null = null;

  #root: HTMLElement | null = null;
  #toolbar: HTMLElement | null = null;
  #surface: HTMLElement | null = null;
  #overlayHost: HTMLElement | null = null;
  #barSlot: HTMLElement | null = null;
  #statusEl: HTMLElement | null = null;

  #initialHTML = "";
  /** The rendered default content; differing content means the user edited it. */
  #defaultHTML = "";
  #pendingValue: string | null = null;
  #stopPositioningPopover: (() => void) | null = null;
  #canUndo = false;
  #canRedo = false;
  #mounted = false;
  #waitingForParse = false;
  #formDisabled = false;
  #customValidity = "";
  #lastNotifiedHTML: string | null = null;
  #lastEmittedStateKey: string | null = null;
  #stateEventQueued = false;
  #hasFocus = false;
  #valueAtFocus: string | null = null;
  #suppressBlur = 0;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.#internals.role = "group";
  }

  // ---- Standard Form-Associated Custom Element properties & methods ----

  get value(): string {
    if (!this.#squire) {
      return this.#pendingValue ?? this.getAttribute("value") ?? "";
    }
    return this.getHTML();
  }

  set value(html: string | null | undefined) {
    const str = html == null ? "" : String(html);
    if (!this.#squire) {
      this.#pendingValue = str;
      return;
    }
    // Like a native input: writing back the current value is a no-op and keeps the caret.
    if (str === this.getHTML()) return;
    this.setHTML(str);
  }

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get name(): string {
    return this.getAttribute("name") ?? "";
  }

  set name(value: string) {
    this.setAttribute("name", value);
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(value: boolean) {
    this.toggleAttribute("disabled", Boolean(value));
  }

  get required(): boolean {
    return this.hasAttribute("required");
  }

  set required(value: boolean) {
    this.toggleAttribute("required", Boolean(value));
  }

  get readOnly(): boolean {
    return this.hasAttribute("readonly");
  }

  set readOnly(value: boolean) {
    this.toggleAttribute("readonly", Boolean(value));
  }

  get type(): string {
    return this.localName || "vanilia-editor";
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  get willValidate(): boolean {
    return !this.readOnly && this.#internals.willValidate;
  }

  get validity(): ValidityState {
    return this.#internals.validity;
  }

  get validationMessage(): string {
    return this.#internals.validationMessage;
  }

  setCustomValidity(message: string): void {
    this.#customValidity = String(message ?? "");
    this.#syncFormState();
  }

  checkValidity(): boolean {
    return this.#internals.checkValidity();
  }

  reportValidity(): boolean {
    return this.#internals.reportValidity();
  }

  // ---- Custom Element lifecycle ----

  connectedCallback() {
    this.#upgradeProperties();

    if (this.#mounted) {
      this.#syncFormState();
      return;
    }

    if (document.readyState === "loading") {
      if (!this.#waitingForParse) {
        this.#waitingForParse = true;
        document.addEventListener(
          "DOMContentLoaded",
          () => {
            this.#waitingForParse = false;
            if (this.isConnected) this.connectedCallback();
          },
          { once: true },
        );
      }
      return;
    }

    if (this.#pendingValue !== null) {
      this.#initialHTML = this.#pendingValue;
      this.#pendingValue = null;
    } else if (this.hasAttribute("value")) {
      this.#initialHTML = this.getAttribute("value") || "";
    } else {
      const tpl = this.querySelector(":scope > template");
      this.#initialHTML = tpl ? tpl.innerHTML.trim() : this.innerHTML.trim();
    }

    this.#buildDOM();
    this.#initEditor();
    this.#mounted = true;

    const onHostClick = (e: MouseEvent) => {
      if (e.target !== this || this.#isDisabled()) return;
      this.focus();
    };
    const onFocusIn = () => {
      if (!this.#hasFocus) {
        this.#hasFocus = true;
        this.#valueAtFocus = this.getHTML();
      }
    };
    const onFocusOut = (e: FocusEvent) => {
      if (this.#suppressBlur > 0) return;
      const next = e.relatedTarget;
      if (next instanceof Node && this.contains(next)) return;
      if (!this.#hasFocus) return;
      this.#hasFocus = false;
      this.#commitChangeIfDirty();
    };
    this.addEventListener("click", onHostClick);
    this.addEventListener("focusin", onFocusIn);
    this.addEventListener("focusout", onFocusOut);

    this.#attrObserver = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type !== "attributes" || !record.attributeName) continue;
        const listeners = this.#attrHooks.get(record.attributeName);
        if (!listeners?.size) continue;
        const newVal = this.getAttribute(record.attributeName);
        if (newVal === record.oldValue) continue;
        for (const fn of listeners) fn(newVal, record.oldValue);
      }
    });
    this.#attrObserver.observe(this, { attributes: true, attributeOldValue: true });

    this.#unsubscribers = [
      () => this.removeEventListener("click", onHostClick),
      () => this.removeEventListener("focusin", onFocusIn),
      () => this.removeEventListener("focusout", onFocusOut),
      onIconsChange(() => this.#refreshIcons()),
      onLabelsChange(() => this.#refreshLabels()),
      onButtonsChange(() => this.#renderButtons()),
      onShortcutsChange(() => this.#renderButtons()),
      onPluginsChange(() => this.#reconcilePlugins()),
    ];

    // Mount active plugins before loading initial HTML so plugin sanitizer rules apply
    this.#reconcilePlugins();

    if (this.#initialHTML) {
      this.setHTML(this.#initialHTML, { silent: true });
    }
    this.#lastNotifiedHTML = this.getHTML();
    this.#defaultHTML = this.#lastNotifiedHTML;
    this.#applyEditableState();
    this.#syncFormState();
    this.#syncToolbar();
    this.#notifyContentChange();
    this.#queueStateEvent();
  }

  disconnectedCallback() {
    if (this.#squire) {
      this.#pendingValue = this.getHTML();
    }
    this.#teardown();
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null) {
    if (!this.#mounted) return;
    if (name === "placeholder") {
      this.#syncPlaceholder();
    } else if (name === "disabled" || name === "readonly") {
      this.#applyEditableState();
      this.#syncFormState();
    } else if (name === "required") {
      this.#syncFormState();
    } else if (name === "value") {
      if (newVal === oldVal) return;
      const pristine = this.getHTML() === this.#defaultHTML;
      this.#initialHTML = newVal ?? "";
      if (pristine) {
        this.setHTML(this.#initialHTML, { silent: true });
        this.#defaultHTML = this.getHTML();
      }
    } else if (name === "toolbar" || name === "shortcuts") {
      this.#renderButtons();
    } else if (name === "plugins" || name === "mobile-fullscreen") {
      if (!this.#reconciling) this.#reconcilePlugins();
    }
  }

  formDisabledCallback(disabled: boolean) {
    this.#formDisabled = disabled;
    this.#applyEditableState();
  }

  formResetCallback() {
    this.setHTML(this.#initialHTML || "");
    this.#defaultHTML = this.getHTML();
  }

  formStateRestoreCallback(state: unknown) {
    if (typeof state === "string") {
      this.setHTML(state);
    }
  }

  // ---- Content & Command API ----

  getHTML(): string {
    if (!this.#squire) return this.#pendingValue || "";
    const normalized = normalizeExportHTML(this.#squire.getHTML());
    if (
      normalized === "<p><br></p>" ||
      normalized === "<p></p>" ||
      normalized === "<div><br></div>"
    ) {
      return "";
    }
    return normalized;
  }

  getFormattedHTML(): string {
    return formatHTML(this.getHTML());
  }

  getText(): string {
    return (this.#surface?.textContent || "").trim();
  }

  getSelectedText(): string {
    return this.#squire?.getSelectedText() ?? "";
  }

  setHTML(html: string, { silent = false }: { silent?: boolean } = {}): void {
    if (!this.#squire) {
      this.#pendingValue = html || "";
      return;
    }
    this.#squire.setHTML(html || "");
    this.#syncFormState();
    this.#syncToolbar();
    this.#notifyContentChange();
    if (silent) {
      this.#lastNotifiedHTML = this.getHTML();
      this.#queueStateEvent();
    } else {
      this.#emitUpdate();
    }
  }

  /** Insert HTML at the cursor (sanitized like pasted content), replacing the selection. */
  insertHTML(html: string): void {
    if (!this.#squire) return;
    this.#squire.insertHTML(html);
    this.#afterChange();
  }

  /** Insert plain text at the cursor, replacing the selection. */
  insertText(text: string): void {
    if (!this.#squire) return;
    this.#squire.insertPlainText(text, false);
    this.#afterChange();
  }

  /** The underlying Squire instance (`null` until the editor is connected). */
  getSquire(): Squire | null {
    return this.#squire;
  }

  /** Run a core command, plugin command, or custom button by name. */
  // oxlint-disable-next-line typescript/ban-types
  exec(command: EditorCommand | (string & {}), arg?: unknown): void {
    if (!this.#squire || this.#isDisabled()) return;

    const btn = this.#resolveButton(command);
    const pluginCmd = this.#pluginCommands.get(command);
    const allowReadOnly = Boolean(btn?.allowReadOnly || pluginCmd?.allowReadOnly);
    if (this.readOnly && !allowReadOnly) return;

    for (const hook of this.#beforeExecHooks) {
      if (hook(command, arg) === true) {
        this.#syncToolbar();
        this.#queueStateEvent();
        return;
      }
    }

    if (btn) {
      if (this.#safeCallButton(btn, "isEnabled") === false) return;
      btn.run(this);
      this.#syncToolbar();
      this.#queueStateEvent();
      return;
    }

    if (pluginCmd) {
      if (pluginCmd.isEnabled && pluginCmd.isEnabled(this) === false) return;
      pluginCmd.run(this, arg);
      this.#syncToolbar();
      this.#queueStateEvent();
      return;
    }

    execCommand(this.#squire, command);
    this.#afterChange();
  }

  /** Whether a format, alignment, plugin command, or custom button is active at the selection. */
  // oxlint-disable-next-line typescript/ban-types
  isActive(name: FormatName | (string & {}), attrs?: { level?: HeadingLevel }): boolean {
    if (!this.#squire) return false;
    if (name === "alignLeft" || name === "alignCenter" || name === "alignRight") {
      return this.#getActiveState()[name as "alignLeft" | "alignCenter" | "alignRight"];
    }
    if (!this.#activeCheckDepth.has(name)) {
      this.#activeCheckDepth.add(name);
      try {
        const btn = this.#resolveButton(name);
        if (btn?.isActive) {
          return Boolean(this.#safeCallButton(btn, "isActive"));
        }
        const pluginCmd = this.#pluginCommands.get(name);
        if (pluginCmd?.isActive) {
          return Boolean(pluginCmd.isActive(this));
        }
      } finally {
        this.#activeCheckDepth.delete(name);
      }
    }
    return isActive(this.#squire, name, attrs);
  }

  override focus(options?: FocusOptions): void {
    if (this.#isDisabled()) return;
    for (const hook of this.#focusHooks) {
      if (hook(options) === true) return;
    }
    if (options || this.readOnly) this.#surface?.focus(options);
    else this.#squire?.focus();
  }

  // ---- Plugin API ----

  /** Attach a plugin instance to this editor, replacing any active plugin of the same name. */
  addPlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void {
    const valid = validatePlugin(plugin as VaniliaPlugin);
    this.#localPlugins.set(valid.name, valid);
    this.#localDisabledPlugins.delete(valid.name);
    this.#localEnabledPlugins.add(valid.name);
    if (this.#mounted) this.#reconcilePlugins();
  }

  /** Enable a built-in or globally defined plugin by name on this editor. */
  enablePlugin(name: string): void {
    this.#localDisabledPlugins.delete(name);
    this.#localEnabledPlugins.add(name);
    if (this.#mounted) this.#reconcilePlugins();
  }

  /** Disable a built-in, global, or local plugin by name on this editor (JS equivalent of `-name`). */
  disablePlugin(name: string): void {
    this.#localEnabledPlugins.delete(name);
    this.#localDisabledPlugins.add(name);
    if (this.#mounted) this.#reconcilePlugins();
  }

  /**
   * Set the plugin token list (same syntax as the `plugins` attribute, e.g. `["-image", "mentions"]`
   * or `["none", "link"]`). Clears local enable/disable overrides.
   */
  setPlugins(tokens: readonly string[]): void {
    this.#localEnabledPlugins.clear();
    this.#localDisabledPlugins.clear();
    const cleaned = tokens.map((t) => String(t).trim()).filter(Boolean);
    if (cleaned.length) this.setAttribute("plugins", cleaned.join(" "));
    else this.setAttribute("plugins", "none");
    if (this.#mounted) this.#reconcilePlugins();
  }

  /** Reset this editor's plugins back to the default set (clears `plugins` attribute and local overrides). */
  unsetPlugins(): void {
    this.#localPlugins.clear();
    this.#localEnabledPlugins.clear();
    this.#localDisabledPlugins.clear();
    this.removeAttribute("plugins");
    if (this.#mounted) this.#reconcilePlugins();
  }

  /** Names of all plugins currently active on this editor. */
  getPlugins(): string[] {
    return [...this.#activePlugins.keys()];
  }

  /** Get the public API object exposed by an active plugin (or `null` if inactive / no API). */
  getPlugin<K extends keyof VaniliaPluginMap>(name: K): VaniliaPluginMap[K] | null;
  getPlugin<T = Record<string, unknown>>(name: string): T | null;
  getPlugin(name: string): unknown {
    return this.#activePlugins.get(name)?.api ?? null;
  }

  // ---- Toolbar & Button API ----

  /** Set the toolbar layout for this editor (`[]` hides the toolbar). Reflects `toolbar`. */
  setToolbar(items: readonly ToolbarItem[]): void {
    const joined = items.join(" ").trim();
    this.setAttribute("toolbar", joined === "" ? "none" : joined);
  }

  /** Restore the default toolbar layout. */
  unsetToolbar(): void {
    this.removeAttribute("toolbar");
  }

  /** Current toolbar items in use. */
  getToolbar(): ToolbarItem[] {
    return this.#toolbarItems();
  }

  /** Add a custom button to this editor (replaces an existing button of the same name). */
  addButton(button: ToolbarButton): void {
    this.#buttons.set(validateButton(button).name, button);
    this.#renderButtons();
  }

  /** Remove a custom button added with `addButton()`. */
  removeButton(name: string): void {
    if (this.#buttons.delete(name)) this.#renderButtons();
  }

  /** Look up a custom or plugin button by name on this editor. */
  getButton(name: string): ToolbarButton | null {
    return this.#resolveButton(name) ?? null;
  }

  /** All custom buttons active on this editor (global + local). */
  getButtons(): ToolbarButton[] {
    const merged = new Map<string, ToolbarButton>([...getDefinedButtonMap(), ...this.#buttons]);
    return [...merged.values()];
  }

  // ---- Icons, Labels, Shortcuts, Theme, Color Scheme & Placeholder API ----

  /** Override icons for this editor only. Use `unsetIcons()` to reset. */
  setIcons(map: IconMap): void {
    mergeIcons(this.#iconOverrides, map);
    this.#refreshIcons();
  }

  /** Reset named icon overrides on this editor, or all local overrides when called without names. */
  unsetIcons(...names: string[]): void {
    if (names.length) {
      for (const name of names) this.#iconOverrides.delete(name);
    } else {
      this.#iconOverrides.clear();
    }
    this.#refreshIcons();
  }

  /** Local icon overrides currently set on this editor. */
  getIcons(): Record<string, string> {
    return { ...getIcons(), ...Object.fromEntries(this.#iconOverrides) };
  }

  /** Override labels for this editor only. Use `unsetLabels()` to reset. */
  setLabels(map: LabelMap): void {
    mergeLabels(this.#labelOverrides, map);
    this.#refreshLabels();
  }

  /** Reset named label overrides on this editor, or all local overrides when called without names. */
  unsetLabels(...names: string[]): void {
    if (names.length) {
      for (const name of names) this.#labelOverrides.delete(name);
    } else {
      this.#labelOverrides.clear();
    }
    this.#refreshLabels();
  }

  /** Effective labels for this editor (defaults + plugin + global + local overrides). */
  getLabels(): Record<string, Label> {
    return {
      ...DEFAULT_LABELS,
      ...Object.fromEntries(this.#pluginLabels),
      ...Object.fromEntries(getGlobalLabels()),
      ...Object.fromEntries(this.#labelOverrides),
    };
  }

  /** Override keyboard shortcuts for this editor by command or button name. */
  setShortcuts(map: ShortcutMap): void {
    mergeShortcuts(this.#shortcutOverrides, map);
    this.#renderButtons();
  }

  /**
   * Disable named shortcuts on this editor, or disable every shortcut when called without names
   * (reflects `shortcuts="none"`).
   */
  disableShortcuts(...commands: string[]): void {
    if (commands.length) {
      for (const name of commands) this.#shortcutOverrides.set(name, []);
    } else {
      this.#shortcutsDisabledAll = true;
      this.setAttribute("shortcuts", "none");
    }
    this.#renderButtons();
  }

  /**
   * Reset named shortcuts back to inherited/default on this editor, or reset all local shortcut
   * overrides and re-enable shortcuts when called without names.
   */
  unsetShortcuts(...commands: string[]): void {
    if (commands.length) {
      for (const name of commands) this.#shortcutOverrides.delete(name);
    } else {
      this.#shortcutOverrides.clear();
      this.#shortcutsDisabledAll = false;
      this.removeAttribute("shortcuts");
    }
    this.#renderButtons();
  }

  /** The shortcuts in effect on this editor (`{ bold: ["Mod+B"], ... }`). */
  getShortcuts(): Record<string, Shortcut[]> {
    return Object.fromEntries(this.#effectiveShortcuts());
  }

  /** Set `--ve-*` theme tokens on this editor. Use `unsetTheme()` to remove tokens. */
  setTheme(tokens: ThemeTokens): void {
    applyTokens(this.style, tokens);
  }

  /** Remove named `--ve-*` tokens from this editor, or all inline tokens when called without names. */
  unsetTheme(...tokens: ThemeToken[]): void {
    removeTokens(this.style, tokens);
  }

  /** Inline `--ve-*` theme tokens currently set on this editor. */
  getTheme(): Partial<Record<ThemeToken, string>> {
    return readTokens(this.style);
  }

  /** Set the color scheme (`"light"`, `"dark"`, or `"auto"`). Reflects the `theme` attribute. */
  setColorScheme(scheme: ColorScheme): void {
    if (scheme === "light" || scheme === "dark") this.setAttribute("theme", scheme);
    else this.removeAttribute("theme");
  }

  /** Reset the color scheme to `"auto"` (follow the page). */
  unsetColorScheme(): void {
    this.removeAttribute("theme");
  }

  /** Current color scheme (`"light"`, `"dark"`, or `"auto"`). */
  getColorScheme(): ColorScheme {
    const value = this.getAttribute("theme");
    return value === "light" || value === "dark" ? value : "auto";
  }

  /** Set the placeholder text shown when empty. Reflects the `placeholder` attribute. */
  setPlaceholder(text: string): void {
    this.setAttribute("placeholder", text);
  }

  /** Remove the `placeholder` attribute so the `placeholder` label is used instead. */
  unsetPlaceholder(): void {
    this.removeAttribute("placeholder");
  }

  /** Effective placeholder text currently shown when empty. */
  getPlaceholder(): string {
    return this.getAttribute("placeholder") || this.#t("placeholder");
  }

  // ---- Internal Setup ----

  #upgradeProperties() {
    for (const prop of ["value", "name", "disabled", "required", "readOnly"] as const) {
      if (Object.prototype.hasOwnProperty.call(this, prop)) {
        const val = this[prop];
        delete (this as unknown as Record<string, unknown>)[prop];
        (this as unknown as Record<string, unknown>)[prop] = val;
      }
    }
  }

  #isDisabled(): boolean {
    if (this.hasAttribute("disabled") || this.#formDisabled) return true;
    try {
      return this.matches(":disabled");
    } catch {
      return false;
    }
  }

  #withInternalFocus<T>(fn: () => T): T {
    this.#suppressBlur += 1;
    try {
      return fn();
    } finally {
      this.#suppressBlur -= 1;
    }
  }

  #commitChangeIfDirty() {
    const current = this.getHTML();
    if (this.#valueAtFocus !== null && current !== this.#valueAtFocus) {
      this.#valueAtFocus = current;
      this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    }
  }

  #buildDOM() {
    const root = document.createElement("div");
    root.className = "ve-root";
    // Keep hypermedia frameworks (e.g. Datastar) from scanning internal contenteditable mutations
    root.setAttribute("data-ignore", "");
    const stopInternal = (e: Event) => e.stopPropagation();
    for (const type of INTERNAL_EVENTS) {
      root.addEventListener(type, stopInternal);
    }
    const blockReadOnlyEdit = (e: Event) => {
      if (!this.readOnly || !(e.target as Element).closest?.(".ve-surface")) return;
      if (e instanceof KeyboardEvent) {
        if (e.key === "Tab") {
          e.stopPropagation();
          return;
        }
        const typed = e.key.length === 1 && !e.ctrlKey && !e.metaKey;
        if (!typed && !READONLY_BLOCKED_KEYS.has(e.key)) return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    for (const type of READONLY_BLOCKED_EVENTS) {
      root.addEventListener(type, blockReadOnlyEdit, true);
    }

    root.innerHTML = `
      <div class="ve-toolbar" role="toolbar" data-ve-aria-label="toolbar"></div>

      <div class="ve-find-slot"></div>

      <div class="ve-stage">
        <div
          class="ve-surface"
          role="textbox"
          aria-multiline="true"
          data-ve-aria-label="editor"
        ></div>
      </div>

      <div class="ve-footer">
        <span class="ve-status" data-status></span>
        <span class="ve-metrics" data-metrics></span>
      </div>
    `;

    this.replaceChildren(root);

    this.#root = root;
    this.#toolbar = root.querySelector<HTMLElement>(".ve-toolbar");
    this.#barSlot = root.querySelector<HTMLElement>(".ve-find-slot");
    this.#surface = root.querySelector<HTMLElement>(".ve-surface");
    this.#overlayHost = root.querySelector<HTMLElement>(".ve-stage");
    this.#statusEl = root.querySelector<HTMLElement>("[data-status]");

    applyLabels(root, this.#t);
    this.#syncPlaceholder();

    // Prevent toolbar button mousedown from stealing focus/selection from Squire
    const toolbar = this.#toolbar!;
    toolbar.addEventListener("mousedown", (e) => {
      if ((e.target as Element).closest("button")) e.preventDefault();
    });
    toolbar.addEventListener("click", (e) => {
      const btn = (e.target as Element).closest<HTMLButtonElement>("button[data-cmd]");
      if (!btn || btn.disabled) return;
      this.exec(btn.dataset.cmd as EditorCommand);
    });
  }

  #initEditor() {
    const surface = this.#surface!;
    const squire = new Squire(surface, {
      blockTag: "P",
      sanitizeToDOMFragment: (html, ed) => this.#sanitizer(html, ed),
    });
    this.#squire = squire;

    const onEditorMutate = () => this.#afterChange();

    const onSelectionState = () => {
      this.#syncToolbar();
      for (const fn of this.#selectionChangeHooks) fn();
      this.#queueStateEvent();
    };

    squire.addEventListener("input", onEditorMutate);
    squire.addEventListener("pathChange", onSelectionState);
    squire.addEventListener("select", onSelectionState);
    squire.addEventListener("cursor", onSelectionState);
    squire.addEventListener("undoStateChange", (e) => {
      const detail = (e as CustomEvent<{ canUndo?: boolean; canRedo?: boolean }>).detail;
      this.#canUndo = Boolean(detail?.canUndo);
      this.#canRedo = Boolean(detail?.canRedo);
      onSelectionState();
    });
  }

  // ---- Plugin Host ----

  #resolveDesiredPlugins(): Map<string, VaniliaPlugin> {
    const catalog = getPluginCatalog();
    const tokens = parsePluginTokens(this.getAttribute("plugins"));
    const hasNone = tokens.includes("none");

    const activeNames = new Set<string>();
    if (!hasNone) {
      for (const [name, plugin] of catalog) {
        if (plugin.defaultEnabled !== false) activeNames.add(name);
      }
      if (this.hasAttribute("mobile-fullscreen")) {
        activeNames.add("mobileFullscreen");
      }
    }

    for (const token of tokens) {
      if (token === "none") continue;
      if (token.startsWith("-")) activeNames.delete(token.slice(1));
      else activeNames.add(token);
    }

    for (const name of this.#localDisabledPlugins) activeNames.delete(name);
    for (const name of this.#localEnabledPlugins) activeNames.add(name);
    for (const name of this.#localPlugins.keys()) {
      if (!this.#localDisabledPlugins.has(name)) activeNames.add(name);
    }

    const desired = new Map<string, VaniliaPlugin>();
    for (const name of activeNames) {
      const plugin = this.#localPlugins.get(name) ?? catalog.get(name);
      if (plugin) desired.set(name, plugin);
    }
    return desired;
  }

  #reconcilePlugins() {
    if (!this.#mounted || !this.#squire || this.#reconciling) return;
    this.#reconciling = true;
    try {
      const desired = this.#resolveDesiredPlugins();

      // Unmount removed or replaced plugins
      for (const [name, mounted] of this.#activePlugins) {
        const next = desired.get(name);
        if (!next || next !== mounted.plugin) {
          this.#activePlugins.delete(name);
          try {
            mounted.destroy();
          } catch (err) {
            console.error(`[vanilia-editor] plugin "${name}" destroy() failed`, err);
          }
        }
      }

      // Mount newly active or replaced plugins
      for (const [name, plugin] of desired) {
        if (this.#activePlugins.has(name)) continue;
        this.#mountPlugin(plugin);
      }

      this.#rebuildPluginContributions();
      this.#renderButtons();
      this.#syncToolbar();
      this.#syncFormState();
    } finally {
      this.#reconciling = false;
    }
  }

  #mountPlugin(plugin: VaniliaPlugin) {
    const cleanups: (() => void)[] = [];
    const registerHook = <T>(set: Set<T>, fn: T) => {
      set.add(fn);
      const off = () => set.delete(fn);
      cleanups.push(off);
      return off;
    };

    const ctx: PluginContext = {
      editor: this,
      squire: this.#squire!,
      root: this.#root!,
      surface: this.#surface!,
      overlayHost: this.#overlayHost!,
      toolbar: this.#toolbar!,
      barSlot: this.#barSlot!,
      icon: this.#icon,
      t: this.#t,
      isEditable: () => !this.#isDisabled() && !this.readOnly,
      isDisabled: () => this.#isDisabled(),
      isReadOnly: () => this.readOnly,
      withInternalFocus: (fn) => this.#withInternalFocus(fn),
      notifyChange: () => this.#afterChange(),
      syncUI: () => {
        this.#syncToolbar();
        this.#queueStateEvent();
      },
      commitChangeIfDirty: () => this.#commitChangeIfDirty(),
      setStatus: (msg) => {
        if (this.#statusEl) this.#statusEl.textContent = msg || "";
      },
      setMetric: (key, text) => {
        if (text) this.#metrics.set(key, text);
        else this.#metrics.delete(key);
        this.#syncMetrics();
      },
      renderToolbarItems: (items, iconSize = 16) => this.#renderItems(items, iconSize),
      syncButtons: (container) => this.#syncButtons(container),
      showPopover: (popover, anchor) => this.#showPopoverNearButton(popover, anchor ?? null),
      hidePopover: (popover) => this.#hidePopover(popover),
      saveSelection: () => this.#squire?.getSelection()?.cloneRange() || null,
      restoreSelection: (range) => this.#restoreRange(range),
      onBeforeExec: (fn) => registerHook(this.#beforeExecHooks, fn),
      onActiveState: (fn) => registerHook(this.#activeStateHooks, fn),
      onEditableChange: (fn) => registerHook(this.#editableChangeHooks, fn),
      onSelectionChange: (fn) => registerHook(this.#selectionChangeHooks, fn),
      onContentChange: (fn) => registerHook(this.#contentChangeHooks, fn),
      onRefresh: (fn) => registerHook(this.#refreshHooks, fn),
      onFocus: (fn) => registerHook(this.#focusHooks, fn),
      onAttributeChange: (attrName, fn) => {
        let set = this.#attrHooks.get(attrName);
        if (!set) {
          set = new Set();
          this.#attrHooks.set(attrName, set);
        }
        set.add(fn);
        const off = () => set!.delete(fn);
        cleanups.push(off);
        return off;
      },
      setValidationAnchor: (getAnchor) => {
        if (!getAnchor) return;
        registerHook(this.#validationAnchorHooks, getAnchor);
      },
    };

    let api: unknown = null;
    let teardown: (() => void) | undefined;

    if (typeof plugin.setup === "function") {
      try {
        const result = plugin.setup(ctx);
        if (typeof result === "function") {
          teardown = result;
        } else if (result && typeof result === "object") {
          api = result.api ?? null;
          teardown = result.destroy;
        }
      } catch (err) {
        console.error(`[vanilia-editor] plugin "${plugin.name}" setup() failed`, err);
        for (const off of cleanups) off();
        return;
      }
    }

    this.#activePlugins.set(plugin.name, {
      plugin,
      api,
      destroy: () => {
        teardown?.();
        for (const off of cleanups) off();
      },
    });
  }

  #rebuildPluginContributions() {
    this.#pluginButtons.clear();
    this.#pluginCommands.clear();
    this.#pluginShortcuts.clear();
    this.#pluginIcons.clear();
    this.#pluginLabels.clear();
    const sanitizeRules: SanitizeRules[] = [];

    for (const { plugin } of this.#activePlugins.values()) {
      if (plugin.icons) {
        for (const [k, v] of Object.entries(plugin.icons)) {
          if (typeof v === "string" && v) this.#pluginIcons.set(k, v);
        }
      }
      if (plugin.labels) {
        for (const [k, v] of Object.entries(plugin.labels)) {
          if (typeof v === "string" || typeof v === "function") this.#pluginLabels.set(k, v);
        }
      }
      if (plugin.buttons) {
        for (const btn of plugin.buttons) {
          this.#pluginButtons.set(validateButton(btn, true).name, btn);
        }
      }
      if (plugin.commands) {
        for (const [cmdName, cmd] of Object.entries(plugin.commands)) {
          this.#pluginCommands.set(cmdName, cmd);
        }
      }
      if (plugin.shortcuts) {
        for (const [cmdName, keys] of Object.entries(plugin.shortcuts)) {
          const list = (typeof keys === "string" ? [keys] : [...keys]).filter(Boolean);
          if (list.length) this.#pluginShortcuts.set(cmdName, list);
        }
      }
      if (plugin.sanitize) sanitizeRules.push(plugin.sanitize);
    }

    this.#sanitizer = createSanitizer(sanitizeRules);
  }

  // ---- Popover & Selection Helpers ----

  #restoreRange(range: Range | null) {
    if (range && this.#squire) {
      try {
        this.#squire.setSelection(range).focus();
        return;
      } catch {
        this.#squire.focus();
        return;
      }
    }
    this.#squire?.focus();
  }

  #showPopoverNearButton(popoverEl: HTMLElement, btnEl: Element | null) {
    this.#stopPositioningPopover?.();
    try {
      if (!popoverEl.matches(":popover-open")) popoverEl.showPopover();
    } catch {
      popoverEl.hidden = false;
    }
    const viewport = window.visualViewport;
    const position = () => {
      const topEdge = (viewport?.offsetTop ?? 0) + 8;
      const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
      const height = viewport?.height ?? window.innerHeight;
      const width = viewport?.width ?? window.innerWidth;
      popoverEl.style.maxHeight = `${Math.max(0, height - 16)}px`;
      popoverEl.style.maxWidth = `${Math.max(0, width - 16)}px`;
      const bRect = btnEl?.getClientRects().length
        ? btnEl.getBoundingClientRect()
        : this.#selectionRect();
      if (!bRect) return;
      const pRect = popoverEl.getBoundingClientRect();
      let top = bRect.bottom + 8;
      if (top + pRect.height > topEdge + height - 16) top = bRect.top - pRect.height - 8;
      top = Math.max(topEdge, Math.min(top, topEdge + height - 16 - pRect.height));
      const left = Math.max(leftEdge, Math.min(bRect.left, leftEdge + width - pRect.width - 16));
      popoverEl.style.top = `${Math.round(top)}px`;
      popoverEl.style.left = `${Math.round(left)}px`;
    };
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "closed") this.#stopPositioningPopover?.();
    };
    this.#stopPositioningPopover = () => {
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
      popoverEl.removeEventListener("toggle", onToggle);
      this.#stopPositioningPopover = null;
    };
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    window.addEventListener("resize", position);
    popoverEl.addEventListener("toggle", onToggle);
    position();
  }

  #selectionRect(): DOMRect | null {
    const range = this.#squire?.getSelection();
    const rects = range?.getClientRects();
    const rect = rects?.length ? rects[rects.length - 1] : range?.getBoundingClientRect();
    if (rect && (rect.width || rect.height)) return rect;
    return this.#surface?.getBoundingClientRect() || null;
  }

  #hidePopover(popoverEl: HTMLElement) {
    try {
      if (popoverEl.matches(":popover-open")) popoverEl.hidePopover();
    } catch {
      popoverEl.hidden = true;
    }
  }

  #selectionElement(): Element | null {
    const node = this.#squire?.getSelection()?.commonAncestorContainer;
    if (!node) return null;
    return node instanceof Element ? node : node.parentElement;
  }

  #getActiveAlignment(): string | null {
    if (!this.#surface) return null;
    const block = this.#selectionElement()?.closest<HTMLElement>(
      "p, div, h1, h2, h3, h4, h5, h6, li, blockquote",
    );
    if (!block || !this.#surface.contains(block)) return null;
    if (block.style.textAlign) return block.style.textAlign;
    if (block.classList.contains("align-center")) return "center";
    if (block.classList.contains("align-right")) return "right";
    if (block.classList.contains("align-left")) return "left";
    return null;
  }

  #getActiveState(): EditorActiveState {
    const activeAlign = this.#getActiveAlignment();
    let state: EditorActiveState = {
      ...getActiveState(this.#squire),
      alignLeft: activeAlign === "left",
      alignCenter: activeAlign === "center",
      alignRight: activeAlign === "right",
    };
    for (const hook of this.#activeStateHooks) {
      const patch = hook(state);
      if (patch) state = { ...state, ...patch };
    }
    return state;
  }

  // ---- Toolbar Layout & Buttons ----

  #toolbarItems(): ToolbarItem[] {
    const explicit = parseLayoutAttribute(this.getAttribute("toolbar"));
    if (explicit) return explicit;
    const extraPluginButtons = [...this.#pluginButtons.keys()].filter(
      (name) => !DEFAULT_TOOLBAR_SET.has(name),
    );
    const custom = [
      ...new Set([...extraPluginButtons, ...getDefinedButtonMap().keys(), ...this.#buttons.keys()]),
    ];
    return custom.length ? [...DEFAULT_TOOLBAR, "|", ...custom] : [...DEFAULT_TOOLBAR];
  }

  #resolveButton(name: string): ToolbarButton | undefined {
    return (
      this.#buttons.get(name) ?? getDefinedButtonMap().get(name) ?? this.#pluginButtons.get(name)
    );
  }

  #safeCallButton(button: ToolbarButton, hook: "isActive" | "isEnabled"): boolean | undefined {
    try {
      return button[hook]?.(this);
    } catch (err) {
      console.error(`[vanilia-editor] ${hook}() of button "${button.name}" failed`, err);
      return undefined;
    }
  }

  #renderItems(items: readonly ToolbarItem[], size: number): string {
    const groups: string[][] = [[]];
    for (const item of items) {
      if (item === "|") groups.push([]);
      else {
        const html = this.#renderButton(item, size);
        if (html) groups[groups.length - 1].push(html);
      }
    }
    return groups
      .filter((group) => group.length)
      .map((group) => `<div class="ve-btn-group">${group.join("")}</div>`)
      .join(`<span class="ve-sep"></span>`);
  }

  #renderButton(name: string, size: number): string {
    const small = size < 16 ? " ve-btn--sm" : "";
    const core = CORE_BUTTONS[name];
    if (core) {
      return this.#buttonMarkup({
        name,
        label: this.#t(core.label),
        shortcut: this.#shortcutFor(name),
        iconHTML: this.#icon(core.icon, size),
        className: `ve-btn${small}`,
      });
    }
    const btn = this.#resolveButton(name);
    if (!btn) return "";
    const isPluginBuiltin = !this.#buttons.has(name) && !getDefinedButtonMap().has(name);
    const label = btn.labelKey ? this.#t(btn.labelKey) : (btn.label ?? name);
    const iconHTML = !btn.icon
      ? ""
      : btn.icon.includes("<")
        ? `<span class="ve-icon ve-icon--custom" aria-hidden="true">${btn.icon}</span>`
        : this.#icon(btn.icon, size);
    const text = btn.text ? `<span class="ve-btn-text">${escapeAttr(btn.text)}</span>` : "";
    return this.#buttonMarkup({
      name,
      label,
      shortcut: this.#shortcutFor(name),
      iconHTML: iconHTML + text,
      className: `ve-btn${small}${btn.text ? " ve-btn--text" : ""}${isPluginBuiltin ? "" : " ve-btn--custom"}`,
    });
  }

  #buttonMarkup(b: {
    name: string;
    label: string;
    shortcut?: string;
    iconHTML: string;
    className: string;
  }): string {
    const title = b.shortcut ? `${b.label} (${formatShortcut(b.shortcut)})` : b.label;
    const keys = b.shortcut ? ` aria-keyshortcuts="${escapeAttr(ariaShortcut(b.shortcut))}"` : "";
    return `<button type="button" form="ve-no-form" class="${b.className}" data-cmd="${escapeAttr(b.name)}" title="${escapeAttr(title)}" aria-label="${escapeAttr(b.label)}"${keys}>${b.iconHTML}</button>`;
  }

  #renderToolbar() {
    const toolbar = this.#toolbar;
    if (!toolbar) return;
    toolbar.innerHTML = this.#renderItems(this.#toolbarItems(), 16);
    toolbar.hidden = !toolbar.querySelector("button");
    this.#syncButtons(toolbar);
  }

  #renderButtons() {
    if (!this.#mounted) return;
    this.#renderToolbar();
    for (const fn of this.#refreshHooks) fn();
    this.#bindShortcuts();
  }

  // ---- Shortcuts ----

  #effectiveShortcuts(): Map<string, Shortcut[]> {
    const result = new Map<string, Shortcut[]>();
    if (
      this.#shortcutsDisabledAll ||
      this.getAttribute("shortcuts") === "none" ||
      areGlobalShortcutsDisabled()
    ) {
      return result;
    }
    for (const [name, keys] of Object.entries(CORE_SHORTCUTS)) result.set(name, [...keys]);
    for (const [name, keys] of this.#pluginShortcuts) result.set(name, [...keys]);
    const allButtons = new Map<string, ToolbarButton>([
      ...this.#pluginButtons,
      ...getDefinedButtonMap(),
      ...this.#buttons,
    ]);
    for (const [name, button] of allButtons) {
      if (button.shortcut) {
        result.set(
          name,
          typeof button.shortcut === "string" ? [button.shortcut] : [...button.shortcut],
        );
      }
    }
    for (const [name, keys] of getGlobalShortcuts()) result.set(name, [...keys]);
    for (const [name, keys] of this.#shortcutOverrides) result.set(name, [...keys]);
    for (const [name, keys] of result) if (!keys.length) result.delete(name);
    return result;
  }

  #shortcutFor(name: string): Shortcut | undefined {
    return this.#effectiveShortcuts().get(name)?.[0];
  }

  #bindShortcuts() {
    const squire = this.#squire;
    if (!squire) return;
    const block: KeyHandler = (_ed, event) => event.preventDefault();
    const reset = (key: string) =>
      squire.setKeyHandler(key, NATIVE_EDITING_KEYS.has(key) ? block : null);
    for (const key of this.#boundKeys) reset(key);
    for (const key of SQUIRE_DEFAULT_KEYS.flatMap(squireKeys)) reset(key);
    this.#boundKeys = [];

    for (const [name, shortcuts] of this.#effectiveShortcuts()) {
      const btn = this.#resolveButton(name);
      const pluginCmd = this.#pluginCommands.get(name);
      if (!btn && !pluginCmd && !CORE_COMMANDS.has(name)) continue;
      for (const key of shortcuts.flatMap(squireKeys)) {
        squire.setKeyHandler(key, (_ed, event) => {
          event.preventDefault();
          if (btn?.onShortcut) {
            if (!this.#isDisabled() && (!this.readOnly || btn.allowReadOnly)) {
              btn.onShortcut(this);
            }
          } else {
            this.exec(name);
          }
        });
        this.#boundKeys.push(key);
      }
    }
  }

  #syncButtons(container: HTMLElement) {
    const editorDisabled = this.#isDisabled();
    const editorReadOnly = this.readOnly;
    const active = this.#squire ? this.#getActiveState() : null;
    for (const btn of container.querySelectorAll<HTMLButtonElement>("button[data-cmd]")) {
      const cmd = btn.dataset.cmd ?? "";
      let isOn: boolean | undefined;
      let enabled = true;
      let allowReadOnly = false;
      const custom = cmd in CORE_BUTTONS ? undefined : this.#resolveButton(cmd);
      if (custom) {
        isOn = custom.isActive ? Boolean(this.#safeCallButton(custom, "isActive")) : undefined;
        enabled = this.#safeCallButton(custom, "isEnabled") !== false;
        allowReadOnly = Boolean(custom.allowReadOnly);
      } else if (active && cmd in active) {
        isOn = active[cmd as keyof EditorActiveState];
      }
      if (cmd === "undo") enabled = this.#canUndo;
      if (cmd === "redo") enabled = this.#canRedo;
      btn.disabled = editorDisabled || (editorReadOnly && !allowReadOnly) || !enabled;
      if (isOn !== undefined) {
        btn.classList.toggle("is-active", isOn);
        btn.setAttribute("aria-pressed", String(isOn));
      }
    }
  }

  // ---- Refresh, Metrics, Form & Events ----

  #syncPlaceholder() {
    if (this.#surface) {
      this.#surface.dataset.placeholder = this.getPlaceholder();
    }
  }

  #refreshIcons() {
    if (!this.#root) return;
    for (const el of this.#root.querySelectorAll<HTMLElement>("[data-icon]")) {
      el.outerHTML = this.#icon(el.dataset.icon ?? "", Number(el.dataset.size) || 16);
    }
    for (const fn of this.#refreshHooks) fn();
  }

  #refreshLabels() {
    if (!this.#root) return;
    applyLabels(this.#root, this.#t);
    this.#syncPlaceholder();
    this.#renderButtons();
    this.#syncToolbar();
    this.#syncFormState();
  }

  #notifyContentChange() {
    for (const fn of this.#contentChangeHooks) fn();
  }

  #afterChange() {
    this.#syncFormState();
    this.#syncToolbar();
    this.#notifyContentChange();
    this.#emitUpdate();
  }

  #syncMetrics() {
    const metricsEl = this.#root?.querySelector("[data-metrics]");
    if (!metricsEl) return;
    const text = this.getText();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const parts = [this.#t("wordCount", { count: words })];
    for (const metric of this.#metrics.values()) {
      if (metric) parts.push(metric);
    }
    metricsEl.textContent = parts.join(" · ");
  }

  #syncToolbar() {
    if (!this.#toolbar || !this.#squire) return;
    this.#syncButtons(this.#toolbar);

    const text = this.getText();
    const hasImg = Boolean(this.#surface?.querySelector("img"));
    const isEmpty = !text && !hasImg;
    this.#surface?.toggleAttribute("data-empty", isEmpty);

    this.#syncMetrics();
  }

  #syncFormState() {
    const html = this.getHTML();
    this.#internals.setFormValue(html, html);

    let anchor: HTMLElement | undefined = this.#surface ?? undefined;
    for (const getAnchor of this.#validationAnchorHooks) {
      const candidate = getAnchor();
      if (candidate) {
        anchor = candidate;
        break;
      }
    }

    if (this.readOnly) {
      this.#internals.setValidity({});
      return;
    }
    if (this.#customValidity) {
      this.#internals.setValidity({ customError: true }, this.#customValidity, anchor);
      return;
    }
    const isRequired = this.hasAttribute("required");
    const hasContent = Boolean(this.getText() || this.#surface?.querySelector("img"));
    if (isRequired && !hasContent) {
      this.#internals.setValidity({ valueMissing: true }, this.#t("valueMissing"), anchor);
    } else {
      this.#internals.setValidity({});
    }
  }

  #applyEditableState() {
    if (!this.#surface || !this.#toolbar) return;
    const disabled = this.#isDisabled();
    const readOnly = this.readOnly;
    this.#surface.setAttribute("contenteditable", disabled || readOnly ? "false" : "true");
    if (!disabled && readOnly) {
      this.#surface.setAttribute("aria-readonly", "true");
      this.#surface.setAttribute("tabindex", "0");
    } else {
      this.#surface.removeAttribute("aria-readonly");
      this.#surface.removeAttribute("tabindex");
    }
    this.#root?.classList.toggle("is-disabled", disabled);
    this.#root?.classList.toggle("is-readonly", !disabled && readOnly);
    this.#syncButtons(this.#toolbar);
    for (const fn of this.#editableChangeHooks) fn();
  }

  #buildDetail(): VaniliaEditorDetail {
    const text = this.getText();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const images = this.#surface?.querySelectorAll("img").length || 0;
    return {
      html: this.getHTML(),
      text,
      words,
      images,
      active: this.#getActiveState(),
      canUndo: this.#canUndo,
      canRedo: this.#canRedo,
    };
  }

  #queueStateEvent() {
    if (this.#stateEventQueued) return;
    this.#stateEventQueued = true;
    queueMicrotask(() => {
      this.#stateEventQueued = false;
      if (!this.#mounted || !this.#squire) return;
      this.#emitStateEvent();
    });
  }

  #emitStateEvent() {
    const detail = this.#buildDetail();
    const key = JSON.stringify(detail);
    if (key === this.#lastEmittedStateKey) return;
    this.#lastEmittedStateKey = key;
    this.dispatchEvent(new CustomEvent("ve:update", { detail, bubbles: true, composed: true }));
    this.dispatchEvent(new CustomEvent("editorupdate", { detail, bubbles: true, composed: true }));
  }

  #emitUpdate() {
    const html = this.getHTML();
    if (html !== this.#lastNotifiedHTML) {
      this.#lastNotifiedHTML = html;
      this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    }
    this.#queueStateEvent();
  }

  #teardown() {
    this.#stopPositioningPopover?.();
    this.#attrObserver?.disconnect();
    this.#attrObserver = null;
    for (const [name, mounted] of this.#activePlugins) {
      this.#activePlugins.delete(name);
      try {
        mounted.destroy();
      } catch (err) {
        console.error(`[vanilia-editor] plugin "${name}" destroy() failed`, err);
      }
    }
    this.#metrics.clear();
    this.#squire?.destroy();
    this.#squire = null;
    for (const unsubscribe of this.#unsubscribers) unsubscribe();
    this.#unsubscribers = [];
    this.#lastNotifiedHTML = null;
    this.#lastEmittedStateKey = null;
    this.#stateEventQueued = false;
    this.#hasFocus = false;
    this.#valueAtFocus = null;
    this.#suppressBlur = 0;
    this.#mounted = false;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("vanilia-editor")) {
  customElements.define("vanilia-editor", VaniliaEditorElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "vanilia-editor": VaniliaEditorElement;
  }
  interface HTMLElementEventMap {
    editorupdate: CustomEvent<VaniliaEditorDetail>;
    "ve:update": CustomEvent<VaniliaEditorDetail>;
  }
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
