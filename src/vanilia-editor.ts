import { Squire as EditingEngine } from "./engine/upstream/Editor.js";
import { icon, mergeIcons } from "./icons.js";
import { applySetup, createLayer, onSetupChange, type VaniliaSetup } from "./setup.js";
import {
  formatHTML,
  isSafeUrl,
  normalizeExportHTML,
  sanitizeToDOMFragment,
  supportsRichHTML,
} from "./sanitizer.js";
import {
  execCommand,
  getActiveState,
  isActive,
  type ActiveState,
  type EditingCommand,
  type FormatName,
} from "./engine/formatting.js";
import type { HeadingLevel } from "./engine/headings.js";
import type { UploadHandler } from "./extensions/image-resize.js";
import { centerMobilePopup, popupGutter } from "./extensions/popup-position.js";
import {
  applyLabels,
  createTranslator,
  mergeLabels,
  type Label,
  type LabelName,
} from "./labels.js";
import {
  BUTTON_NAMES,
  DEFAULT_BUBBLE_MENU,
  DEFAULT_TOOLBAR,
  globalButtons,
  toItems,
  type BuiltinButtonName,
  type NamedButton,
  type ToolbarItem,
} from "./toolbar.js";
import {
  ariaShortcut,
  DEFAULT_SHORTCUTS,
  formatShortcut,
  globalShortcuts,
  NATIVE_EDITING_KEYS,
  parseShortcuts,
  SQUIRE_DEFAULT_KEYS,
  squireKeys,
  type Shortcut,
} from "./shortcuts.js";
import { applyTokens, type ColorScheme } from "./theme.js";
import {
  getPluginCatalog,
  globalPluginStates,
  onPluginsChange,
  parsePluginTokens,
  registerBuiltinPlugins,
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
import { editingPlugins } from "./plugins/editing.js";

// Register the built-in feature plugins once on module load.
registerBuiltinPlugins([
  ...editingPlugins(),
  imagePlugin(),
  linkPlugin(),
  findPlugin(),
  bubbleMenuPlugin(),
  mobileFullscreenPlugin(),
]);

/** Commands accepted by `editor.exec()`: formatting commands plus the link, image and find UIs. */
export type EditorCommand = EditingCommand | "makeLink" | "removeLink" | "link" | "image" | "find";

type KeyHandler = (event: KeyboardEvent, range: Range) => void;

/** Internal form/input events stopped at the Light DOM boundary so only normalized host events escape. */
const INTERNAL_EVENTS = ["input", "change", "beforeinput", "submit", "invalid"] as const;

/** Events that would let Squire change a readonly surface. */
const READONLY_BLOCKED_EVENTS = ["beforeinput", "paste", "cut", "drop", "keydown"] as const;

/** Keys Squire handles itself to change content. */
const READONLY_BLOCKED_KEYS = new Set(["Backspace", "Delete", "Enter", "Process", "Dead"]);

/** A toolbar layout: a string like `"bold italic | link"`, or an array of items. */
export type ToolbarLayout = string | readonly ToolbarItem[];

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

// Lets the module load where HTMLElement is missing (e.g. server-side imports)
const BaseHTMLElement = (
  typeof HTMLElement !== "undefined" ? HTMLElement : class {}
) as typeof HTMLElement;

/**
 * A rich text editor that works as a form field, built on Squire.
 *
 * @tag vanilia-editor
 *
 * @attr {string} value - Initial HTML and form reset value. Overrides a child `<template>`. See [Content](/docs/content#initial-content).
 * @attr {string} placeholder - Text shown while the editor is empty. Overrides the `placeholder` label when nonempty.
 * @attr {string} upload-url - Image upload endpoint. Receives the raw file by `POST` and returns `{ "url": "..." }`.
 * @attr {"none"} shortcuts - `"none"` disables all Vanilia shortcuts, including custom ones.
 * @attr {string} toolbar - Button names in order, separated into groups with `|`. Use `none` to hide the toolbar.
 * @attr {string} bubble-menu - Layout of the menu over selected text. Use `none` to hide it.
 * @attr {"light" | "dark" | "auto"} theme
 * @attr {boolean} mobile-fullscreen - Opt in to fullscreen editing on touch screens narrower than 640px. Plugin settings can override it. See [Mobile editing](/docs/mobile#configuration).
 * @attr {string} plugins - Enable plugins by name, disable them with `-name`, or use `none` to start with none enabled.
 * @attr {string} form - ID of the associated form, if it is not the closest ancestor form. [`editor.form`](/docs/api#prop-form) reads the associated form. See [Forms](/docs/forms#submitting).
 *
 * @fires {Event} input - The content changed.
 * @fires {Event} change - The editor lost focus after its content changed.
 * @fires {CustomEvent<VaniliaEditorDetail>} ve:update - The content or the selection state changed. `detail` has the HTML, text, word and image counts, the active formats and undo state. See [Events](/docs/events).
 * @fires {CustomEvent<VaniliaEditorDetail>} editorupdate - The same event as `ve:update`, under a name that attribute-based frameworks (Datastar, Alpine.js) can use.
 *
 * @cssprop --ve-accent - Accent color: active buttons, focus rings and primary buttons. The soft, ring, border and hover shades derive from it.
 * @cssprop --ve-accent-contrast - Text on primary buttons.
 * @cssprop --ve-accent-soft - Default background of pressed buttons.
 * @cssprop --ve-accent-ring - Focus ring.
 * @cssprop --ve-accent-border - Default border of pressed buttons.
 * @cssprop --ve-accent-hover - Primary buttons on hover.
 * @cssprop --ve-button-pressed-bg - Background of pressed toolbar and floating formatting buttons. Defaults to `--ve-accent-soft`.
 * @cssprop --ve-button-pressed-text - Text and icon color of pressed toolbar and floating formatting buttons. Defaults to `--ve-accent`.
 * @cssprop --ve-button-pressed-border - Border color of pressed toolbar and floating formatting buttons. Defaults to `--ve-accent-border`.
 * @cssprop --ve-danger - Destructive actions and errors.
 * @cssprop --ve-danger-soft - Destructive buttons on hover.
 * @cssprop --ve-bg - Background of the editor frame, inputs and the fullscreen editor.
 * @cssprop --ve-surface-bg - Background of the editing area.
 * @cssprop --ve-chrome-bg - Background of the toolbar, find bar and footer.
 * @cssprop --ve-popover-bg - Background of popovers and the selection menu.
 * @cssprop --ve-popup-gutter - Minimum gutter between popovers and the viewport edges.
 * @cssprop --ve-border - Borders.
 * @cssprop --ve-border-strong - Borders of inputs, the upload button and horizontal rules.
 * @cssprop --ve-text - Text color.
 * @cssprop --ve-text-muted - Secondary text: placeholder, footer, hints.
 * @cssprop --ve-hover-bg - Buttons on hover.
 * @cssprop --ve-code-bg - Background of inline code and code blocks.
 * @cssprop --ve-shadow - Shadow of popovers and the selection menu.
 * @cssprop --ve-radius - Corner radius of the editor.
 * @cssprop --ve-radius-sm - Corner radius of buttons, inputs and code blocks.
 * @cssprop --ve-min-height - Minimum height of the editing area.
 * @cssprop --ve-max-height - Maximum height of the editing area; it scrolls beyond this.
 * @cssprop --ve-padding-x - Horizontal padding of the editing area.
 * @cssprop --ve-padding-y - Vertical padding of the editing area.
 * @cssprop --ve-font-size - Text size.
 * @cssprop --ve-line-height - Line height.
 * @cssprop --ve-font-sans - Text font.
 * @cssprop --ve-font-mono - Code font.
 * @cssprop --ve-highlight-bg - Find & replace matches.
 * @cssprop --ve-highlight-active-bg - The current find & replace match.
 * @cssprop --ve-highlight-active-text - Text of the current match.
 * @cssprop --ve-icon-size - Toolbar icon size.
 * @cssprop --ve-icon-size-sm - Icon size of small buttons, like the selection menu.
 * @cssprop --ve-icon-stroke - Icon stroke width.
 * @cssprop --ve-h1-size - Heading 1 size, in the editor and `.ve-prose`.
 * @cssprop --ve-h2-size - Heading 2 size.
 * @cssprop --ve-h3-size - Heading 3 size.
 * @cssprop --ve-h1-weight - Heading 1 weight.
 * @cssprop --ve-h2-weight - Heading 2 weight.
 * @cssprop --ve-h3-weight - Heading 3 weight.
 * @cssprop --ve-block-gap - Space between blocks.
 * @cssprop --ve-list-indent - List indentation.
 * @cssprop --ve-item-gap - Space between list items.
 * @cssprop --ve-link-color - Link color.
 */
export class VaniliaEditorElement extends BaseHTMLElement {
  /** @internal */
  static formAssociated = true;
  static observedAttributes = [
    "placeholder",
    "disabled",
    "readonly",
    "required",
    "value",
    "upload-url",
    "toolbar",
    "bubble-menu",
    "shortcuts",
    "mobile-fullscreen",
    "plugins",
  ];

  /** This editor's own setup; it wins over `vanilia.setup()` and the built-in defaults. */
  #layer = createLayer();
  #pluginIcons = new Map<string, string>();
  #pluginLabels = new Map<string, Label>();
  #icon = (name: string, size?: number) => icon(name, size, this.#layer.icons, this.#pluginIcons);
  #t = createTranslator(this.#layer.labels, this.#pluginLabels);
  #unsubscribers: (() => void)[] = [];

  #internals: ElementInternals;
  #squire: EditingEngine | null = null;

  // ---- Plugins ----
  #pluginInstances = new Map<string, { plugin: VaniliaPlugin; api: unknown; destroy(): void }>();
  #pluginButtons = new Map<string, NamedButton>();
  #pluginCommands = new Map<string, PluginCommand>();
  #pluginShortcuts = new Map<string, Shortcut[]>();
  #syncingPlugins = false;
  #pluginSyncQueued = false;

  #beforeExecHandlers = new Set<(command: string, arg?: unknown) => boolean | void>();
  #editingKeys = new Set<{ shortcut: Shortcut; handler: KeyHandler }>();
  #inactiveInputTypes = new Set<string>();
  #activeStateHandlers = new Set<(state: EditorActiveState) => Partial<EditorActiveState> | void>();
  #editableChangeHandlers = new Set<() => void>();
  #selectionChangeHandlers = new Set<() => void>();
  #contentChangeHandlers = new Set<() => void>();
  #refreshHandlers = new Set<() => void>();
  #focusHandlers = new Set<(options?: FocusOptions) => boolean | void>();
  #validationAnchorFn: (() => HTMLElement | null) | null = null;
  #metricSegments = new Map<string, string>();

  #root: HTMLElement | null = null;
  #toolbar: HTMLElement | null = null;
  #surface: HTMLElement | null = null;
  #overlayHost: HTMLElement | null = null;
  #findSlot: HTMLElement | null = null;
  #statusEl: HTMLElement | null = null;

  #initialHTML = "";
  /** The rendered default content; differing content means the user edited it. */
  #defaultHTML = "";
  #pendingValue: string | null = null;
  #stopPositioningPopover: (() => void) | null = null;
  #positionedPopover: HTMLElement | null = null;
  #canUndo = false;
  #canRedo = false;
  #mounted = false;
  #waitingForParse = false;
  #uploadHandler: UploadHandler | null = null;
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

  /** Upload hook, `async (file) => url`. Wins over [`upload-url`](/docs/attributes#attr-upload-url); the [image plugin's override](/docs/api#plugin-image-setUpload) wins over both. See [Image uploads](/docs/uploads). */
  get onImageUpload(): UploadHandler | null {
    return this.#uploadHandler;
  }

  set onImageUpload(fn: UploadHandler | null) {
    this.#uploadHandler = typeof fn === "function" ? fn : null;
  }

  /** Live content as HTML. Writing the current value again keeps the caret in place. The [`value` attribute](/docs/attributes#attr-value) sets the initial and reset content. See [Content](/docs/content#reading). */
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
    // Two-way bindings (Datastar data-bind, Alpine x-model) do this on every keystroke.
    if (str === this.getHTML()) return;
    this.setHTML(str);
  }

  /**
   * The toolbar layout. Reads back the items in use, with `"|"` between groups. Set a layout string or array, `"none"` to hide it, or `null` for the default. See [Toolbar](/docs/toolbar).
   * @attr toolbar
   * @reflect
   */
  get toolbar(): ToolbarItem[] {
    return this.#toolbarItems();
  }

  set toolbar(layout: ToolbarLayout | null | undefined) {
    this.#reflectLayout("toolbar", layout);
  }

  /**
   * The layout of the menu over selected text. Same values as `toolbar`; `"none"` turns it off. See [Selection menu](/docs/selection-menu#javascript).
   * @attr bubble-menu
   * @reflect
   */
  get bubbleMenu(): ToolbarItem[] {
    return this.#bubbleItems();
  }

  set bubbleMenu(layout: ToolbarLayout | null | undefined) {
    this.#reflectLayout("bubble-menu", layout);
  }

  /**
   * `"light"` or `"dark"` pins the color scheme; `"auto"` follows the page's `color-scheme`. See [Styling & themes](/docs/styling#dark-mode).
   * @attr theme
   * @reflect
   * @default "auto"
   */
  get theme(): ColorScheme {
    const value = this.getAttribute("theme");
    return value === "light" || value === "dark" ? value : "auto";
  }

  set theme(scheme: ColorScheme | null | undefined) {
    if (scheme === "light" || scheme === "dark") this.setAttribute("theme", scheme);
    else this.removeAttribute("theme");
  }

  /** The associated form, or `null`. Use the [`form` attribute](/docs/attributes#attr-form) to associate the editor by form ID. See [Forms](/docs/forms#submitting). */
  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  /**
   * Form field name. See [Forms](/docs/forms#submitting).
   * @attr name
   * @reflect
   */
  get name(): string {
    return this.getAttribute("name") ?? "";
  }

  set name(value: string) {
    this.setAttribute("name", value);
  }

  /**
   * Turns editing off and leaves the editor out of form submission. See [Forms](/docs/forms#disabled-reset).
   * @attr disabled
   * @reflect
   * @default false
   */
  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(value: boolean) {
    this.toggleAttribute("disabled", Boolean(value));
  }

  /**
   * Fails form validation while the editor has no text or image. See [Forms](/docs/forms#validation).
   * @attr required
   * @reflect
   * @default false
   */
  get required(): boolean {
    return this.hasAttribute("required");
  }

  set required(value: boolean) {
    this.toggleAttribute("required", Boolean(value));
  }

  /**
   * Turns editing off but keeps the editor focusable, selectable and in form submission. See [Forms](/docs/forms#disabled-reset).
   * @attr readonly
   * @reflect
   * @default false
   */
  get readOnly(): boolean {
    return this.hasAttribute("readonly");
  }

  set readOnly(value: boolean) {
    this.toggleAttribute("readonly", Boolean(value));
  }

  /** The form control type, `"vanilia-editor"`. */
  get type(): string {
    return this.localName || "vanilia-editor";
  }

  /** The `<label>` elements of the editor. */
  get labels(): NodeList {
    return this.#internals.labels;
  }

  /** Whether the editor takes part in form validation. */
  get willValidate(): boolean {
    return !this.readOnly && this.#internals.willValidate;
  }

  /** The validity state, like a native field's. */
  get validity(): ValidityState {
    return this.#internals.validity;
  }

  /** The message shown when the editor is invalid. */
  get validationMessage(): string {
    return this.#internals.validationMessage;
  }

  /** Mark the editor invalid with a message, or valid again with `""`. */
  setCustomValidity(message: string): void {
    this.#customValidity = String(message ?? "");
    this.#syncFormState();
  }

  /** Whether the editor is valid. Fires `invalid` when it isn't. */
  checkValidity(): boolean {
    return this.#internals.checkValidity();
  }

  /** Like `checkValidity()`, and shows the message to the user. */
  reportValidity(): boolean {
    return this.#internals.reportValidity();
  }

  /** @internal */
  connectedCallback() {
    this.#upgradeProperties();

    if (this.#mounted) {
      this.#syncFormState();
      return;
    }

    // Defined by a classic script earlier in the page, the element is upgraded as soon as the
    // parser creates it, before its children (the initial content <template>) are parsed.
    // Start once the document has been parsed instead.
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

    // Capture any declarative initial content before building the UI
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

    this.#unsubscribers = [
      () => this.removeEventListener("click", onHostClick),
      () => this.removeEventListener("focusin", onFocusIn),
      () => this.removeEventListener("focusout", onFocusOut),
      onSetupChange(() => this.#refreshSetup()),
      onPluginsChange(() => this.#refreshSetup()),
    ];

    this.#refreshSetup();

    if (this.#initialHTML) {
      this.setHTML(this.#initialHTML, { silent: true });
    }
    this.#lastNotifiedHTML = this.getHTML();
    this.#defaultHTML = this.#lastNotifiedHTML;
    this.#applyEditableState();
    this.#syncFormState();
    this.#syncToolbar();
    this.#queueStateEvent();
  }

  /** @internal */
  disconnectedCallback() {
    // Preserve current content if element is moved/reparented in the DOM
    if (this.#squire) {
      this.#pendingValue = this.getHTML();
    }
    this.#teardown();
  }

  /** @internal */
  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null) {
    if (!this.#mounted || oldVal === newVal) return;
    if (name === "placeholder") {
      this.#syncPlaceholder();
      this.#fireRefresh();
    } else if (name === "disabled" || name === "readonly") {
      this.#applyEditableState();
      this.#syncFormState();
    } else if (name === "required") {
      this.#syncFormState();
    } else if (name === "value") {
      if (newVal === oldVal) return;
      // Like a native input: the attribute is the default value, and it only
      // replaces the content while the user has not edited it.
      const pristine = this.getHTML() === this.#defaultHTML;
      this.#initialHTML = newVal ?? "";
      if (pristine) {
        this.setHTML(this.#initialHTML, { silent: true });
        this.#defaultHTML = this.getHTML();
      }
    } else if (name === "toolbar" || name === "bubble-menu" || name === "shortcuts") {
      this.#renderButtons();
    } else if (name === "plugins" || name === "mobile-fullscreen") {
      this.#refreshSetup();
    }
  }

  /** @internal */
  formDisabledCallback(disabled: boolean) {
    this.#formDisabled = disabled;
    this.#applyEditableState();
  }

  /** @internal */
  formResetCallback() {
    this.setHTML(this.#initialHTML || "");
    this.#defaultHTML = this.getHTML();
  }

  /** @internal */
  formStateRestoreCallback(state: unknown) {
    if (typeof state === "string") {
      this.setHTML(state);
    }
  }

  // ---- Public API ----

  /** The content as clean HTML, `""` when empty. */
  getHTML(): string {
    if (!this.#squire) return this.#pendingValue || "";
    const normalized = normalizeExportHTML(this.#squire.getHTML());
    // Treat empty placeholder paragraph as empty string
    if (
      normalized === "<p><br></p>" ||
      normalized === "<p></p>" ||
      normalized === "<div><br></div>"
    ) {
      return "";
    }
    return normalized;
  }

  /** The content as HTML, indented for display. */
  getFormattedHTML(): string {
    return formatHTML(this.getHTML());
  }

  /** The content as plain text. */
  getText(): string {
    return (this.#surface?.textContent || "").trim();
  }

  /** Replace the content. `silent: true` skips the `input` event. */
  setHTML(html: string, { silent = false }: { silent?: boolean } = {}): void {
    if (!this.#squire) {
      this.#pendingValue = html || "";
      return;
    }
    this.getPlugin("image")?.deselect();
    this.#squire.setHTML(html || "");
    this.#syncFormState();
    this.#syncToolbar();
    for (const handler of this.#contentChangeHandlers) handler();
    if (silent) {
      this.#lastNotifiedHTML = this.getHTML();
      this.#queueStateEvent();
    } else {
      this.#emitUpdate();
    }
  }

  /** Run a [command](/docs/commands), or the custom button of that name. `arg` is the URL for `makeLink`. */
  // oxlint-disable-next-line typescript/ban-types
  exec(command: EditorCommand | (string & {}), arg?: string): void {
    if (!this.#squire || this.#isDisabled()) return;
    if (this.readOnly && !this.#allowsReadOnly(command)) return;

    // Plugins intercept core commands (e.g. image alignment when an image is selected).
    for (const handler of this.#beforeExecHandlers) {
      if (handler(command, arg)) {
        this.#syncToolbar();
        this.#queueStateEvent();
        return;
      }
    }

    const button = this.#namedButton(command);
    if (button) {
      if (this.#safeCall(button, "isEnabled") === false) return;
      button.run(this);
      this.#syncToolbar();
      this.#queueStateEvent();
      return;
    }

    const cmd = this.#pluginCommands.get(command);
    if (cmd) {
      if (cmd.isEnabled && this.#safeCommand(cmd, "isEnabled") === false) return;
      cmd.run(this, arg);
      this.#syncToolbar();
      this.#queueStateEvent();
      return;
    }

    // Unknown or inactive plugin commands intentionally have no core fallback.
  }

  /** Whether a format is active at the selection. `"heading"` takes an optional `{ level: 2 }`. */
  isActive(name: FormatName, attrs?: { level?: HeadingLevel }): boolean {
    return isActive(this.#squire, name, attrs);
  }

  /** Labels, icons, theme tokens, shortcuts, custom buttons and plugins for this editor. Same options as `vanilia.setup()`, and they win over it; each call merges. See [Configuration](/docs/setup). */
  setup(options: VaniliaSetup = {}): void {
    const theme = applySetup(this.#layer, options);
    if (theme) applyTokens(this.style, theme);
    this.#refreshSetup();
  }

  /** The shortcuts in effect, by command or button name: `{ bold: ["Mod+B"], ... }`. See [Keyboard shortcuts](/docs/shortcuts). */
  getShortcuts(): Record<string, Shortcut[]> {
    return Object.fromEntries(this.#effectiveShortcuts());
  }

  /**
   * Insert an image at the cursor. Returns the `<img>`, or `null` for an unsafe URL.
   * @squire
   */
  insertImage(url: string, alt = ""): HTMLImageElement | null {
    return this.getPlugin("image")?.insertImage(url, alt) ?? null;
  }

  /**
   * Insert HTML at the cursor, replacing the selection. Sanitized like pasted content.
   * @squire
   */
  insertHTML(html: string): void {
    if (!this.#squire) return;
    this.#squire.insertHTML(html);
    this.#afterChange();
  }

  /**
   * Insert plain text at the cursor, replacing the selection.
   * @squire
   */
  insertText(text: string): void {
    if (!this.#squire) return;
    this.#squire.insertPlainText(text, false);
    this.#afterChange();
  }

  /**
   * The selected text, `""` when nothing is selected.
   * @squire
   */
  getSelectedText(): string {
    return this.#squire?.getSelectedText() ?? "";
  }

  /**
   * Focus the editing area.
   * @squire
   */
  override focus(options?: FocusOptions): void {
    if (this.#isDisabled()) return;
    for (const handler of this.#focusHandlers) {
      if (handler(options)) return;
    }
    if (options || this.readOnly) this.#surface?.focus(options);
    else this.#squire?.focus();
  }

  /**
   * The live public API of an active plugin by name, e.g. `editor.getPlugin("image").setUpload(...)`.
   * `undefined` when the plugin is not active. Third-party plugins type their API by augmenting
   * `VaniliaPluginMap`.
   */
  getPlugin<K extends string>(
    name: K,
  ): (K extends keyof VaniliaPluginMap ? VaniliaPluginMap[K] : unknown) | undefined {
    return this.#pluginInstances.get(name)?.api as
      | (K extends keyof VaniliaPluginMap ? VaniliaPluginMap[K] : unknown)
      | undefined;
  }

  /** Names of the plugins currently active on this editor. */
  getPlugins(): string[] {
    return [...this.#pluginInstances.keys()];
  }

  // ---- Internal Setup ----

  #upgradeProperties() {
    for (const prop of [
      "value",
      "name",
      "disabled",
      "required",
      "readOnly",
      "toolbar",
      "bubbleMenu",
      "theme",
      "onImageUpload",
    ] as const) {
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

  #allowsReadOnly(command: string): boolean {
    return this.#pluginCommands.get(command)?.allowReadOnly === true;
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
    // A readonly surface stays focusable, so keep Squire's own paste, cut,
    // drop and editing-key handlers (which skip exec()) from reaching it.
    const blockReadOnlyEdit = (e: Event) => {
      if (!this.readOnly || !(e.target as Element).closest?.(".ve-surface")) return;
      if (e instanceof KeyboardEvent) {
        if (e.key === "Tab") {
          e.stopPropagation();
          return;
        }
        // Squire deletes a selection itself before a typed character lands
        const typed = e.key.length === 1 && !e.ctrlKey && !e.metaKey;
        if (!typed && !READONLY_BLOCKED_KEYS.has(e.key)) return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    const blockInactiveFormatting = (event: Event) => {
      if (
        event instanceof InputEvent &&
        this.#inactiveInputTypes.has(event.inputType) &&
        this.#surface?.contains(event.target as Node)
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    root.addEventListener("beforeinput", blockInactiveFormatting, true);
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
    this.#surface = root.querySelector<HTMLElement>(".ve-surface");
    this.#overlayHost = root.querySelector<HTMLElement>(".ve-stage");
    this.#findSlot = root.querySelector<HTMLElement>(".ve-find-slot");
    this.#statusEl = root.querySelector<HTMLElement>("[data-status]");

    applyLabels(root, this.#t);
    this.#syncPlaceholder();
    this.#renderToolbar();
    this.#bindToolbarEvents();
  }

  #initEditor() {
    const surface = this.#surface!;
    const squire = new EditingEngine(surface, {
      sanitizeToDOMFragment: (html) => sanitizeToDOMFragment(html, surface.ownerDocument),
      supportsRichHTML,
    });
    this.#squire = squire;

    const onEditorMutate = () => this.#afterChange();
    const onSelectionState = () => {
      this.#syncToolbar();
      this.#queueStateEvent();
      this.#fireSelectionChange();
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

  #bindToolbarEvents() {
    const toolbar = this.#toolbar!;
    // Prevent toolbar button mousedown from stealing focus/selection from Squire
    toolbar.addEventListener("mousedown", (e) => {
      if ((e.target as Element).closest("button")) e.preventDefault();
    });
    toolbar.addEventListener("click", (e) => {
      const btn = (e.target as Element).closest<HTMLButtonElement>("button[data-cmd]");
      if (!btn || btn.disabled) return;
      this.exec(btn.dataset.cmd as EditorCommand);
    });
  }

  // ---- Plugin lifecycle ----

  /** Whether a plugin is enabled on this editor, by name. */
  #isPluginEnabled(
    name: string,
    plugin: VaniliaPlugin,
    explicit: Map<string, boolean>,
    none: boolean,
  ): boolean {
    if (explicit.has(name)) return explicit.get(name)!;
    if (none) return false;
    if (this.#layer.plugins.has(name)) return this.#layer.plugins.get(name)!;
    if (globalPluginStates.has(name)) return globalPluginStates.get(name)!;
    return (
      plugin.defaultEnabled ??
      (name === "mobileFullscreen" && this.hasAttribute("mobile-fullscreen"))
    );
  }

  /** Reconcile the active plugins with the catalog and re-render. */
  #syncPlugins() {
    if (!this.#squire || !this.#root) return;
    if (this.#syncingPlugins) {
      if (!this.#pluginSyncQueued) {
        this.#pluginSyncQueued = true;
        queueMicrotask(() => {
          this.#pluginSyncQueued = false;
          if (this.#mounted) this.#refreshSetup();
        });
      }
      return;
    }
    this.#syncingPlugins = true;
    try {
      this.#reconcilePlugins();
    } finally {
      this.#syncingPlugins = false;
    }
  }

  #reconcilePlugins() {
    const squire = this.#squire!;
    const catalog = getPluginCatalog();

    const tokens = parsePluginTokens(this.getAttribute("plugins"));
    const explicit = new Map<string, boolean>();
    let none = false;
    for (const token of tokens) {
      if (token === "none") {
        none = true;
      } else if (token.startsWith("-")) {
        explicit.set(token.slice(1), false);
      } else {
        explicit.set(token, true);
      }
    }

    const enabled = new Map(
      [...catalog].filter(([name, plugin]) => this.#isPluginEnabled(name, plugin, explicit, none)),
    );
    if (
      enabled.size === this.#pluginInstances.size &&
      [...enabled].every(([name, plugin]) => this.#pluginInstances.get(name)?.plugin === plugin)
    )
      return;

    // Unmount plugins that are no longer enabled.
    for (const [name, instance] of this.#pluginInstances) {
      if (enabled.get(name) !== instance.plugin) {
        this.#pluginInstances.delete(name);
        instance.destroy();
      }
    }
    if (this.#squire !== squire) return;

    squire.setAutoLink(enabled.has("link"));
    const applyResources = (plugins: Iterable<VaniliaPlugin>) => {
      this.#pluginIcons.clear();
      this.#pluginLabels.clear();
      for (const plugin of plugins) {
        if (plugin.icons) mergeIcons(this.#pluginIcons, plugin.icons);
        if (plugin.labels) mergeLabels(this.#pluginLabels, plugin.labels);
      }
    };
    applyResources(enabled.values());
    for (const [name, plugin] of enabled) {
      if (!this.#pluginInstances.has(name)) {
        const instance = this.#mountPlugin(plugin);
        if (this.#squire !== squire) {
          instance?.destroy();
          return;
        }
        if (instance) this.#pluginInstances.set(name, instance);
      }
    }

    squire.setAutoLink(this.#pluginInstances.has("link"));
    applyResources([...this.#pluginInstances.values()].map(({ plugin }) => plugin));

    // Rebuild button, command and shortcut maps from the active plugins.
    this.#pluginButtons = new Map();
    this.#pluginCommands = new Map();
    this.#pluginShortcuts = new Map();
    for (const { plugin } of this.#pluginInstances.values()) {
      for (const [buttonName, button] of Object.entries(plugin.buttons ?? {})) {
        this.#pluginButtons.set(buttonName, { ...button, name: buttonName });
      }
      for (const [commandName, command] of Object.entries(plugin.commands ?? {})) {
        this.#pluginCommands.set(commandName, command);
      }
      for (const [shortcutName, keys] of parseShortcuts(plugin.shortcuts ?? {})) {
        if (keys) this.#pluginShortcuts.set(shortcutName, keys);
      }
    }

    this.#queueStateEvent();
  }

  #mountPlugin(plugin: VaniliaPlugin) {
    const engine = this.#squire!;
    const surface = this.#surface!;
    const subs: (() => void)[] = [];
    const controller = new AbortController();
    const subscribe = <T>(set: Set<T>, handler: T): (() => void) => {
      set.add(handler);
      const unsubscribe = () => set.delete(handler);
      subs.push(unsubscribe);
      return unsubscribe;
    };
    const listen = (type: string, handler: (event: Event) => void) => {
      engine.addEventListener(type, handler);
      const unsubscribe = () => {
        engine.removeEventListener(type, handler);
      };
      subs.push(unsubscribe);
      return unsubscribe;
    };
    const isEditable = () => !controller.signal.aborted && !this.#isDisabled() && !this.readOnly;

    const ctx: PluginContext = {
      editor: this,
      root: this.#root!,
      surface,
      overlayHost: this.#overlayHost!,
      toolbar: this.#toolbar!,
      barSlot: this.#findSlot!,
      signal: controller.signal,
      sanitizeHTML: (html) => sanitizeToDOMFragment(html, surface.ownerDocument),
      runEditingCommand: (command) => {
        if (!isEditable()) return;
        execCommand(engine, command);
        this.#afterChange();
      },
      changeListLevel: (direction, range) => {
        if (!isEditable() || !surface.contains(range.commonAncestorContainer)) return;
        if (direction === "indent") engine.increaseListLevel(range);
        else engine.decreaseListLevel(range);
        this.#afterChange();
      },
      saveUndoState: () => {
        if (isEditable()) engine.saveUndoState();
      },
      insertImage: (src, { alt, style } = {}) => {
        if (!isEditable() || !isSafeUrl(src, "image")) return null;
        const attrs: Record<string, string> = {};
        if (alt !== undefined) attrs.alt = alt;
        if (style !== undefined) attrs.style = style;
        return engine.insertImage(src, attrs);
      },
      makeLink: (href, { target, rel, text } = {}) => {
        if (!isEditable() || !isSafeUrl(href, "link")) return;
        const attrs: Record<string, string> = {};
        if (target) attrs.target = target;
        if (rel) attrs.rel = rel;
        engine.makeLink(href, attrs, text);
        this.#afterChange();
      },
      removeLink: () => {
        if (!isEditable()) return;
        engine.removeLink();
        this.#afterChange();
      },
      onHTMLPaste: (handler) =>
        listen("willPaste", (event) => {
          const { fragment } = (event as CustomEvent<{ fragment?: DocumentFragment }>).detail;
          if (fragment && !event.defaultPrevented && handler(fragment) === false) {
            event.preventDefault();
          }
        }),
      onImagePaste: (handler) =>
        listen("pasteImage", (event) => {
          const { clipboardData } = (event as CustomEvent<{ clipboardData: DataTransfer }>).detail;
          for (const item of clipboardData.items) {
            if (!item.type.startsWith("image/")) continue;
            const file = item.getAsFile();
            if (!file) continue;
            handler(file);
            return;
          }
        }),
      icon: this.#icon,
      t: this.#t,
      isEditable,
      isDisabled: () => controller.signal.aborted || this.#isDisabled(),
      isReadOnly: () => this.readOnly,
      onEditingKey: (shortcut, handler) => subscribe(this.#editingKeys, { shortcut, handler }),
      withInternalFocus: (fn) => this.#withInternalFocus(fn),
      notifyChange: () => this.#afterChange(),
      syncUI: () => {
        this.#syncToolbar();
        this.#queueStateEvent();
      },
      commitChangeIfDirty: () => this.#commitChangeIfDirty(),
      setStatus: (message) => this.#setStatus(message),
      setMetric: (key, text) => this.#setMetric(`${plugin.name}:${key}`, text),
      renderToolbarItems: (items, iconSize = 16) => this.#renderItems(items, iconSize),
      syncButtons: (container) => this.#syncButtons(container),
      showPopover: (popover, anchor) => this.#showPopoverNearButton(popover, anchor ?? null),
      hidePopover: (popover) => this.#hidePopover(popover),
      saveSelection: () => engine.getSelection().cloneRange(),
      setSelection: (range) => {
        if (surface.contains(range.commonAncestorContainer)) engine.setSelection(range);
      },
      focusSurface: () => {
        engine.focus();
      },
      restoreSelection: (range) => this.#restoreRange(range),
      onBeforeExec: (handler) => subscribe(this.#beforeExecHandlers, handler),
      onActiveState: (handler) => subscribe(this.#activeStateHandlers, handler),
      onEditableChange: (handler) => subscribe(this.#editableChangeHandlers, handler),
      onSelectionChange: (handler) => subscribe(this.#selectionChangeHandlers, handler),
      onContentChange: (handler) => subscribe(this.#contentChangeHandlers, handler),
      onRefresh: (handler) => subscribe(this.#refreshHandlers, handler),
      onAttributeChange: (name, handler) => {
        const observer = new MutationObserver(([first]) => {
          const value = this.getAttribute(name);
          if (value !== first.oldValue) handler(value, first.oldValue);
        });
        observer.observe(this, {
          attributeFilter: [name],
          attributeOldValue: true,
        });
        const unsubscribe = () => observer.disconnect();
        subs.push(unsubscribe);
        return unsubscribe;
      },
      onFocus: (handler) => subscribe(this.#focusHandlers, handler),
      setValidationAnchor: (getAnchor) => {
        subs.push(() => {
          if (this.#validationAnchorFn === getAnchor) this.#validationAnchorFn = null;
        });
        this.#validationAnchorFn = getAnchor;
      },
    };

    const cleanup = () => {
      controller.abort();
      for (const unsubscribe of subs) unsubscribe();
      for (const key of this.#metricSegments.keys()) {
        if (key.startsWith(`${plugin.name}:`)) this.#metricSegments.delete(key);
      }
    };
    try {
      const result = plugin.setup?.(ctx);
      return {
        plugin,
        api: typeof result === "object" ? result.api : undefined,
        destroy() {
          cleanup();
          try {
            if (typeof result === "function") result();
            else result?.destroy?.();
          } catch (error) {
            console.error(`[vanilia-editor] Plugin "${plugin.name}" cleanup failed`, error);
          }
        },
      };
    } catch (error) {
      cleanup();
      console.error(`[vanilia-editor] Plugin "${plugin.name}" setup failed`, error);
      return undefined;
    }
  }

  #setStatus(message: string) {
    if (this.#statusEl) this.#statusEl.textContent = message || "";
  }

  #setMetric(key: string, text: string) {
    if (text) this.#metricSegments.set(key, text);
    else this.#metricSegments.delete(key);
    this.#syncToolbar();
  }

  #fireEditableChange() {
    for (const handler of this.#editableChangeHandlers) handler();
  }

  #fireSelectionChange() {
    for (const handler of this.#selectionChangeHandlers) handler();
  }

  /** Re-render after a `setup()` call: icons, labels, and plugin UI. */
  #refreshSetup() {
    if (!this.#mounted) return;
    this.#syncPlugins();
    this.#inactiveInputTypes.clear();
    for (const [name, plugin] of getPluginCatalog()) {
      if (this.#pluginInstances.has(name)) continue;
      for (const inputType of plugin.inputTypes ?? []) this.#inactiveInputTypes.add(inputType);
    }
    for (const { plugin } of this.#pluginInstances.values()) {
      for (const inputType of plugin.inputTypes ?? []) this.#inactiveInputTypes.delete(inputType);
    }
    this.#refreshIcons();
    this.#refreshLabels();
  }

  #refreshIcons() {
    if (!this.#root) return;
    for (const el of this.#root.querySelectorAll<HTMLElement>("[data-icon]")) {
      el.outerHTML = this.#icon(el.dataset.icon ?? "", Number(el.dataset.size) || 16);
    }
  }

  #hidePopover(popoverEl: HTMLElement) {
    if (this.#positionedPopover === popoverEl) this.#stopPositioningPopover?.();
    try {
      if (popoverEl.matches(":popover-open")) popoverEl.hidePopover();
    } catch {
      popoverEl.hidden = true;
    }
  }

  #restoreRange(range: Range | null) {
    if (range && this.#squire) {
      try {
        this.#squire.setSelection(range).focus();
      } catch {
        this.#squire.focus();
      }
    }
  }

  #selectionElement(): Element | null {
    const node = this.#squire?.getSelection()?.commonAncestorContainer;
    if (!node) return null;
    return node instanceof Element ? node : node.parentElement;
  }

  #showPopoverNearButton(popoverEl: HTMLElement, btnEl: Element | null) {
    this.#stopPositioningPopover?.();
    this.#positionedPopover = popoverEl;
    try {
      if (!popoverEl.matches(":popover-open")) popoverEl.showPopover();
    } catch {
      popoverEl.hidden = false;
    }
    const viewport = window.visualViewport;
    const position = () => {
      if (this.#root && centerMobilePopup(popoverEl, this.#root)) return;
      // The keyboard may resize only the visual viewport, not innerHeight.
      const gap = popupGutter(popoverEl);
      const topEdge = (viewport?.offsetTop ?? 0) + gap;
      const leftEdge = (viewport?.offsetLeft ?? 0) + gap;
      const height = Math.max(0, (viewport?.height ?? window.innerHeight) - 2 * gap);
      const width = Math.max(0, (viewport?.width ?? window.innerWidth) - 2 * gap);
      popoverEl.style.maxHeight = `${height}px`;
      popoverEl.style.maxWidth = `${width}px`;
      // With toolbar="none", anchor to the caret / selection instead.
      const bRect = btnEl?.getClientRects().length
        ? btnEl.getBoundingClientRect()
        : this.#selectionRect();
      if (!bRect) return;
      const { offsetHeight, offsetWidth } = popoverEl;
      let top = bRect.bottom + gap;
      if (top + offsetHeight > topEdge + height) top = bRect.top - offsetHeight - gap;
      top = Math.max(topEdge, Math.min(top, topEdge + height - offsetHeight));
      const left = Math.max(leftEdge, Math.min(bRect.left, leftEdge + width - offsetWidth));
      popoverEl.style.top = `${Math.round(top)}px`;
      popoverEl.style.left = `${Math.round(left)}px`;
    };
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "closed") this.#stopPositioningPopover?.();
    };
    const resizeObserver = new ResizeObserver(position);
    resizeObserver.observe(popoverEl);
    if (this.#root) resizeObserver.observe(this.#root);
    this.#stopPositioningPopover = () => {
      resizeObserver.disconnect();
      viewport?.removeEventListener("resize", position);
      viewport?.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      popoverEl.removeEventListener("toggle", onToggle);
      this.#stopPositioningPopover = null;
      this.#positionedPopover = null;
    };
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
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
    const state: EditorActiveState = {
      ...getActiveState(this.#squire),
      alignLeft: activeAlign === "left",
      alignCenter: activeAlign === "center",
      alignRight: activeAlign === "right",
    };
    for (const handler of this.#activeStateHandlers) {
      Object.assign(state, handler(state) ?? {});
    }
    return state;
  }

  // ---- Toolbar layout & buttons ----

  #reflectLayout(attr: "toolbar" | "bubble-menu", layout: ToolbarLayout | null | undefined) {
    if (layout == null) {
      this.removeAttribute(attr);
      return;
    }
    const value = typeof layout === "string" ? layout : layout.join(" ");
    this.setAttribute(attr, value.trim() === "" ? "none" : value);
  }

  /** The toolbar layout in use: the `toolbar` attribute, or the default plus custom buttons. */
  #toolbarItems(): ToolbarItem[] {
    const explicit = toItems(this.getAttribute("toolbar"));
    if (explicit) return explicit;
    const custom = [
      ...new Set([
        ...globalButtons.keys(),
        ...this.#layer.buttons.keys(),
        ...this.#pluginButtons.keys(),
      ]),
    ].filter((name) => !DEFAULT_TOOLBAR.includes(name as ToolbarItem));
    return custom.length ? [...DEFAULT_TOOLBAR, "|", ...custom] : [...DEFAULT_TOOLBAR];
  }

  #bubbleItems(): ToolbarItem[] {
    return toItems(this.getAttribute("bubble-menu")) ?? [...DEFAULT_BUBBLE_MENU];
  }

  /** A button by name: this editor's setup, `vanilia.setup()`, then active plugins. */
  #namedButton(name: string): NamedButton | undefined {
    return (
      this.#layer.buttons.get(name) ?? globalButtons.get(name) ?? this.#pluginButtons.get(name)
    );
  }

  /** Call a custom button's optional hook; errors are logged instead of breaking the editor. */
  #safeCall(button: NamedButton, hook: "isActive" | "isEnabled"): boolean | undefined {
    try {
      return button[hook]?.(this);
    } catch (err) {
      console.error(`[vanilia-editor] ${hook}() of button "${button.name}" failed`, err);
      return undefined;
    }
  }

  /** Call a plugin command's optional hook; errors are logged instead of breaking the editor. */
  #safeCommand(cmd: PluginCommand, hook: "isActive" | "isEnabled"): boolean | undefined {
    try {
      return cmd[hook]?.(this);
    } catch (err) {
      console.error(`[vanilia-editor] ${hook}() of a plugin command failed`, err);
      return undefined;
    }
  }

  /** Markup for a layout: groups of buttons split by `|`, unknown names skipped. */
  #renderItems(items: readonly ToolbarItem[], size: number): string {
    const groups: string[][] = [[]];
    for (const item of items) {
      if (item === "|") groups.push([]);
      else {
        // Unknown names render nothing until a button with that name is added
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
    const custom = this.#namedButton(name);
    if (!custom) return "";
    const iconHTML = !custom.icon
      ? ""
      : custom.icon.includes("<")
        ? `<span class="ve-icon ve-icon--custom" aria-hidden="true">${custom.icon}</span>`
        : this.#icon(custom.icon, size);
    const labelKey = `button.${name}.label`;
    const translatedLabel = this.#t(labelKey);
    const label = translatedLabel === labelKey ? custom.label : translatedLabel;
    const translatedText = custom.text ? this.#t(`button.${name}.text`) : "";
    const buttonText = custom.text
      ? translatedText && translatedText !== `button.${name}.text`
        ? translatedText
        : custom.text
      : "";
    const text = buttonText ? `<span class="ve-btn-text">${escapeAttr(buttonText)}</span>` : "";
    const featureButton =
      this.#pluginButtons.get(name) === custom && BUTTON_NAMES.includes(name as BuiltinButtonName);
    const accessibleLabel = featureButton ? this.#t(custom.label as LabelName) : label;
    return this.#buttonMarkup({
      name,
      label: accessibleLabel,
      shortcut: this.#shortcutFor(name),
      iconHTML: iconHTML + text,
      className: `ve-btn${small}${custom.text ? " ve-btn--text" : ""}${featureButton ? "" : " ve-btn--custom"}`,
    });
  }

  #buttonMarkup(b: {
    name: string;
    label: string;
    shortcut?: string;
    iconHTML: string;
    className: string;
  }): string {
    const title = b.shortcut
      ? this.#t("shortcutTitle", { label: b.label, shortcut: formatShortcut(b.shortcut, this.#t) })
      : b.label;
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

  /** Re-render the toolbar and the selection menu (layout, label or button changes). */
  #renderButtons() {
    if (!this.#mounted) return;
    this.#renderToolbar();
    this.#fireRefresh();
    this.#bindShortcuts();
  }

  #boundKeys: string[] = [];

  /**
   * The shortcuts in effect, by command or button name. Lookup order: this editor's
   * setup, `vanilia.setup()`, a button's own `shortcut`, then active plugins.
   * Empty when the `shortcuts` attribute is `"none"`.
   */
  #effectiveShortcuts(): Map<string, Shortcut[]> {
    const result = new Map<string, Shortcut[]>();
    if (this.getAttribute("shortcuts") === "none") return result;
    for (const [name, keys] of this.#pluginShortcuts) result.set(name, [...keys]);
    const custom = new Map([...this.#pluginButtons, ...globalButtons, ...this.#layer.buttons]);
    for (const [name, button] of custom) {
      if (button.shortcut) {
        result.set(
          name,
          typeof button.shortcut === "string" ? [button.shortcut] : [...button.shortcut],
        );
      }
    }
    for (const [name, keys] of globalShortcuts) result.set(name, [...keys]);
    for (const [name, keys] of this.#layer.shortcuts) result.set(name, [...keys]);
    for (const [name, keys] of result) {
      if (!keys.length || (!this.#namedButton(name) && !this.#pluginCommands.has(name))) {
        result.delete(name);
      }
    }
    return result;
  }

  /** First shortcut of a command or button, for its tooltip. */
  #shortcutFor(name: string): Shortcut | undefined {
    return this.#effectiveShortcuts().get(name)?.[0];
  }

  /**
   * Bind the shortcut map. Squire's own defaults are replaced first: keys the browser
   * would edit with (bold, undo, ...) are blocked, the rest fall through to the browser.
   */
  #bindShortcuts() {
    const squire = this.#squire;
    if (!squire) return;
    const block: KeyHandler = (event) => event.preventDefault();
    const reset = (key: string) =>
      squire.setKeyHandler(key, NATIVE_EDITING_KEYS.has(key) ? block : null);
    for (const key of this.#boundKeys) reset(key);
    for (const key of SQUIRE_DEFAULT_KEYS.flatMap(squireKeys)) reset(key);
    // Hide Squire's inherited list keys until an active feature contributes its own.
    reset("Tab");
    reset("Shift-Tab");
    this.#boundKeys = [];
    if (!this.#pluginInstances.has("history") && this.getAttribute("shortcuts") !== "none") {
      for (const [command, method] of [
        ["undo", "undo"],
        ["redo", "redo"],
      ] as const) {
        if (globalShortcuts.has(command) || this.#layer.shortcuts.has(command)) continue;
        if (this.#namedButton(command) || this.#pluginCommands.has(command)) continue;
        for (const key of (DEFAULT_SHORTCUTS[command] ?? []).flatMap(squireKeys)) {
          squire.setKeyHandler(key, (event) => {
            if (this.#isDisabled() || this.readOnly) return;
            event.preventDefault();
            squire[method]();
          });
          this.#boundKeys.push(key);
        }
      }
    }

    for (const { shortcut, handler } of this.#editingKeys) {
      for (const key of squireKeys(shortcut)) {
        squire.setKeyHandler(key, handler);
        this.#boundKeys.push(key);
      }
    }

    for (const [name, shortcuts] of this.#effectiveShortcuts()) {
      const button = this.#namedButton(name);
      const cmd = this.#pluginCommands.get(name);
      if (!button && !cmd) continue;
      for (const key of shortcuts.flatMap(squireKeys)) {
        squire.setKeyHandler(key, (event) => {
          if (this.#isDisabled() || (this.readOnly && !this.#allowsReadOnly(name))) return;
          if (cmd?.onShortcut && this.#safeCommand(cmd, "isEnabled") === false) return;
          event.preventDefault();
          // A plugin command may run a different action from a shortcut than a button click.
          if (cmd?.onShortcut) cmd.onShortcut(this);
          else this.exec(name);
        });
        this.#boundKeys.push(key);
      }
    }
  }

  /** Pressed and disabled state of the buttons in `container`. */
  #syncButtons(container: HTMLElement) {
    const editorDisabled = this.#isDisabled();
    const editorReadOnly = this.readOnly;
    const active = this.#squire ? this.#getActiveState() : null;
    for (const btn of container.querySelectorAll<HTMLButtonElement>("button[data-cmd]")) {
      const cmd = btn.dataset.cmd ?? "";
      let isOn: boolean | undefined;
      let enabled = true;
      const custom = this.#namedButton(cmd);
      if (custom) {
        isOn = custom.isActive ? this.#safeCall(custom, "isActive") : undefined;
        if (isOn === undefined && active && cmd in active) {
          isOn = active[cmd as keyof EditorActiveState];
        }
        enabled = this.#safeCall(custom, "isEnabled") !== false;
      } else if (active && cmd in active) {
        isOn = active[cmd as keyof EditorActiveState];
      }
      if (cmd === "undo") enabled = this.#canUndo;
      if (cmd === "redo") enabled = this.#canRedo;
      btn.disabled = editorDisabled || (editorReadOnly && !this.#allowsReadOnly(cmd)) || !enabled;
      if (isOn !== undefined) {
        btn.classList.toggle("is-active", isOn);
        btn.setAttribute("aria-pressed", String(isOn));
      }
    }
  }

  // ---- Labels ----

  #syncPlaceholder() {
    if (this.#surface) {
      this.#surface.dataset.placeholder =
        this.getAttribute("placeholder") || this.#t("placeholder");
    }
  }

  #refreshLabels() {
    if (!this.#root) return;
    applyLabels(this.#root, this.#t);
    this.#syncPlaceholder();
    this.#renderButtons();
    this.#syncToolbar();
    this.#syncFormState();
  }

  #fireRefresh() {
    for (const handler of this.#refreshHandlers) handler();
  }

  #afterChange() {
    this.#syncFormState();
    this.#syncToolbar();
    this.#emitUpdate();
    for (const handler of this.#contentChangeHandlers) handler();
  }

  #syncToolbar() {
    if (!this.#toolbar || !this.#squire) return;
    this.#syncButtons(this.#toolbar);

    // Update empty-state & word count
    const text = this.getText();
    const hasImg = Boolean(this.#surface?.querySelector("img"));
    const isEmpty = !text && !hasImg;
    this.#surface?.toggleAttribute("data-empty", isEmpty);

    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const metricsEl = this.#root?.querySelector("[data-metrics]");
    if (metricsEl) {
      const imgCount = this.#surface?.querySelectorAll("img").length || 0;
      const parts = [this.#t("wordCount", { count: words })];
      if (imgCount) parts.push(this.#t("imageCount", { count: imgCount }));
      for (const text of this.#metricSegments.values()) if (text) parts.push(text);
      metricsEl.textContent = parts.join(" · ");
    }
  }

  #syncFormState() {
    const html = this.getHTML();
    this.#internals.setFormValue(html, html);

    const anchor = this.#validationAnchorFn?.() ?? this.#surface ?? undefined;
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
    this.#fireEditableChange();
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
    this.dispatchEvent(
      new CustomEvent("editorupdate", {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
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
    for (const instance of this.#pluginInstances.values()) {
      instance.destroy();
    }
    this.#pluginInstances.clear();
    this.#pluginButtons = new Map();
    this.#pluginCommands = new Map();
    this.#pluginShortcuts.clear();
    this.#pluginLabels.clear();
    this.#pluginIcons.clear();
    this.#beforeExecHandlers.clear();
    this.#editingKeys.clear();
    this.#inactiveInputTypes.clear();
    this.#activeStateHandlers.clear();
    this.#editableChangeHandlers.clear();
    this.#selectionChangeHandlers.clear();
    this.#contentChangeHandlers.clear();
    this.#refreshHandlers.clear();
    this.#focusHandlers.clear();
    this.#validationAnchorFn = null;
    this.#metricSegments.clear();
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
