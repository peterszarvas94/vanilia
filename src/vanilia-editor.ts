import Squire from "squire-rte";
import { icon } from "./icons.js";
import { applySetup, createLayer, onSetupChange, type VaniliaSetup } from "./setup.js";
import { formatHTML, isSafeUrl, normalizeExportHTML, sanitizeToDOMFragment } from "./sanitizer.js";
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
  createImageResizeExtension,
  type ImageResizeExtension,
  type UploadHandler,
} from "./extensions/image-resize.js";
import { createBubbleMenuExtension, type BubbleMenuExtension } from "./extensions/bubble-menu.js";
import { createMobileFullscreenExtension } from "./extensions/mobile-fullscreen.js";
import {
  createFindReplaceExtension,
  type FindReplaceExtension,
} from "./extensions/find-replace.js";
import { applyLabels, createTranslator } from "./labels.js";
import {
  BUILTIN_BUTTONS,
  BUTTON_NAMES,
  BUTTONLESS_COMMANDS,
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
  SQUIRE_DEFAULT_KEYS,
  squireKeys,
  type Shortcut,
} from "./shortcuts.js";
import { applyTokens, type ColorScheme } from "./theme.js";

/** Commands accepted by `editor.exec()`: formatting commands plus the link, image and find UIs. */
export type EditorCommand = Command | "link" | "image" | "find";

type KeyHandler = (squire: Squire, event: KeyboardEvent, range: Range) => void;

/**
 * The list around a selection and the item where it starts, found the way Squire's
 * `increaseListLevel()` finds them; `null` when the selection isn't in a list.
 */
function listSelection(range: Range, root: Element): { list: Element; start: Node } | null {
  let list: Node | null = range.commonAncestorContainer;
  while (list && list !== root && !/^[OU]L$/.test(list.nodeName)) list = list.parentNode;
  if (!list || list === root) return null;
  let start: Node | null =
    range.startContainer === list ? list.childNodes[range.startOffset] : range.startContainer;
  while (start && start.parentNode !== list) start = start.parentNode;
  return start ? { list: list as Element, start } : null;
}

/** Built-in commands that a shortcut can run. */
const COMMANDS = new Set<string>([...BUTTON_NAMES, ...BUTTONLESS_COMMANDS]);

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
 * @attr {string} value - Initial HTML, like a native input's default value. An alternative to a child `<template>`; it only replaces the content while the user hasn't edited it.
 * @attr {string} placeholder - Text shown while the editor is empty. Wins over the `placeholder` label.
 * @attr {string} upload-url - Endpoint that receives image uploads as a raw binary `POST` and returns `{ "url": "..." }`. Without it, images are inlined as `data:` URLs. See [Image uploads](/docs/uploads).
 * @attr {"none"} shortcuts - `"none"` turns off every keyboard shortcut, built-in and custom. See [Keyboard shortcuts](/docs/shortcuts).
 * @attr {string} toolbar
 * @attr {string} bubble-menu
 * @attr {"light" | "dark" | "auto"} theme
 * @attr {boolean} mobile-fullscreen - On touch screens narrower than 640px, shows a read-only preview that opens the same editor fullscreen. Desktop editing stays inline.
 *
 * @fires {Event} input - The content changed.
 * @fires {Event} change - The editor lost focus after its content changed.
 * @fires {CustomEvent<VaniliaEditorDetail>} ve:update - The content or the selection state changed. `detail` has the HTML, text, word and image counts, the active formats and undo state. See [Events](/docs/events).
 * @fires {CustomEvent<VaniliaEditorDetail>} editorupdate - The same event as `ve:update`, under a name that attribute-based frameworks (Datastar, Alpine.js) can use.
 *
 * @cssprop --ve-accent - Accent color: active buttons, focus rings and primary buttons. The soft, ring, border and hover shades derive from it.
 * @cssprop --ve-accent-contrast - Text on primary buttons.
 * @cssprop --ve-accent-soft - Background of active buttons.
 * @cssprop --ve-accent-ring - Focus ring.
 * @cssprop --ve-accent-border - Border of active buttons.
 * @cssprop --ve-accent-hover - Primary buttons on hover.
 * @cssprop --ve-danger - Destructive actions and errors.
 * @cssprop --ve-danger-soft - Destructive buttons on hover.
 * @cssprop --ve-bg - Background of the editor frame, inputs and the fullscreen editor.
 * @cssprop --ve-surface-bg - Background of the editing area.
 * @cssprop --ve-chrome-bg - Background of the toolbar, find bar and footer.
 * @cssprop --ve-popover-bg - Background of popovers and the selection menu.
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
  ];

  /** This editor's own setup; it wins over `vanilia.setup()` and the built-in defaults. */
  #layer = createLayer();
  #icon = (name: string, size?: number) => icon(name, size, this.#layer.icons);
  #t = createTranslator(this.#layer.labels);
  #unsubscribers: (() => void)[] = [];

  #internals: ElementInternals;
  #squire: Squire | null = null;
  #extensions: { destroy(): void }[] = [];
  #imageResize: ImageResizeExtension | null = null;
  #bubbleMenu: BubbleMenuExtension | null = null;
  #findReplace: FindReplaceExtension | null = null;
  #mobileFullscreen: ReturnType<typeof createMobileFullscreenExtension> | null = null;

  #root: HTMLElement | null = null;
  #toolbar: HTMLElement | null = null;
  #surface: HTMLElement | null = null;
  #overlayHost: HTMLElement | null = null;
  #statusEl: HTMLElement | null = null;
  #linkPopover: HTMLElement | null = null;
  #imagePopover: HTMLElement | null = null;
  #fileInput: HTMLInputElement | null = null;

  #initialHTML = "";
  /** The rendered default content; differing content means the user edited it. */
  #defaultHTML = "";
  #pendingValue: string | null = null;
  #savedRange: Range | null = null;
  #stopPositioningPopover: (() => void) | null = null;
  /** The whole link the link popup edits, when it was opened inside one. */
  #linkRange: Range | null = null;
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

  /** Upload hook, `async (file) => url`. Wins over `upload-url`. See [Image uploads](/docs/uploads). */
  get onImageUpload(): UploadHandler | null {
    return this.#uploadHandler;
  }

  set onImageUpload(fn: UploadHandler | null) {
    this.#uploadHandler = typeof fn === "function" ? fn : null;
  }

  /** The content as HTML. Writing the current value again does nothing, so two-way bindings keep the caret. */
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
   * The toolbar layout. Reads back the items in use, with `"|"` between groups. Set a string like `"bold italic | link"`, an array, `"none"`, or `null` for the default. See [Toolbar](/docs/toolbar).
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
   * The layout of the menu over selected text. Same values as `toolbar`; `"none"` turns it off.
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
   * `"light"` or `"dark"` pins the color scheme; `"auto"` follows the page's `color-scheme`.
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

  /**
   * The underlying [Squire](https://github.com/fastmail/Squire#api) instance, for anything the API doesn't cover. `null` until the editor is connected.
   * @squire
   */
  get squire(): Squire | null {
    return this.#squire;
  }

  /** The form the editor belongs to. */
  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  /**
   * Form field name.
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
   * Turns editing off and leaves the editor out of form submission.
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
   * Fails form validation while the editor has no text or image.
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
   * Turns editing off but keeps the editor focusable, selectable and in form submission.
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
    ];
    this.#bindShortcuts();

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
    }
    this.#mobileFullscreen?.refresh();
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
    this.#imageResize?.deselect();
    this.#squire.setHTML(html || "");
    this.#syncFormState();
    this.#syncToolbar();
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
    if (!this.#squire || this.#isDisabled() || (this.readOnly && command !== "find")) return;
    const custom = this.#customButton(command);
    if (custom) {
      if (this.#safeCall(custom, "isEnabled") === false) return;
      custom.run(this);
      this.#syncToolbar();
      this.#queueStateEvent();
      return;
    }
    if (command === "link") {
      this.#openLinkPopover();
      return;
    }
    if (command === "image") {
      this.#openImagePopover();
      return;
    }
    if (command === "find") {
      this.#findReplace?.toggle();
      return;
    }
    if (command === "alignLeft" || command === "alignCenter" || command === "alignRight") {
      const align =
        command === "alignCenter" ? "center" : command === "alignRight" ? "right" : "left";
      const targetImg = this.#imageResize?.getSelectedImage() || this.#findImageOnlyBlock();
      if (targetImg) {
        if (!this.#imageResize?.getSelectedImage()) {
          this.#imageResize?.selectImage(targetImg);
        }
        this.#imageResize?.applyAlignment(align);
        this.#syncToolbar();
        return;
      }
    }
    execCommand(this.#squire, command, arg);
    this.#syncFormState();
    this.#syncToolbar();
    this.#emitUpdate();
  }

  /** Whether a format is active at the selection. `"heading"` takes an optional `{ level: 2 }`. */
  isActive(name: FormatName, attrs?: { level?: HeadingLevel }): boolean {
    return isActive(this.#squire, name, attrs);
  }

  /** Labels, icons, theme tokens, shortcuts and custom buttons for this editor. Same options as `vanilia.setup()`, and they win over it; each call merges. See [Configuration](/docs/setup). */
  setup(options: VaniliaSetup = {}): void {
    const theme = applySetup(this.#layer, options);
    if (theme) applyTokens(this.style, theme);
    this.#refreshSetup();
  }

  /** The shortcuts in effect, by command or button name: `{ bold: ["Mod+B"], ... }`. */
  getShortcuts(): Record<string, Shortcut[]> {
    return Object.fromEntries(this.#effectiveShortcuts());
  }

  /**
   * Insert an image at the cursor. Returns the `<img>`, or `null` for an unsafe URL.
   * @squire
   */
  insertImage(url: string, alt = ""): HTMLImageElement | null {
    return this.#imageResize?.insertImageUrl(url, alt) ?? null;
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
    if (!this.#mobileFullscreen?.focus()) {
      if (options || this.readOnly) this.#surface?.focus(options);
      else this.#squire?.focus();
    }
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

  #allowsImageDropAndPaste(): boolean {
    if (this.#isDisabled() || this.readOnly) return false;
    const toolbarAttr = this.getAttribute("toolbar")?.trim();
    if (toolbarAttr === "none") return true;
    return this.#toolbarItems().includes("image") || this.#bubbleItems().includes("image");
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

      <input type="file" form="ve-no-form" accept="image/*" hidden data-file-input />

      <div class="ve-popover ve-form-popover" popover="auto" data-link-popover>
        <div role="group" class="ve-popover-form" data-link-form>
          <label class="ve-field">
            <span data-ve-text="linkUrl"></span>
            <input type="url" form="ve-no-form" class="ve-input" name="href" data-ve-placeholder="linkUrlPlaceholder" required />
          </label>
          <div class="ve-popover-actions">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--danger ve-btn--text" data-remove-link data-ve-text="removeLink" hidden></button>
            <span class="ve-spacer"></span>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-apply-link data-ve-text="apply"></button>
          </div>
        </div>
      </div>

      <div class="ve-popover ve-form-popover" popover="auto" data-image-popover>
        <div role="group" class="ve-popover-form" data-image-form>
          <div class="ve-upload-row">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--text ve-btn--upload" data-pick-file>
              ${this.#icon("upload", 15)}
              <span data-ve-text="chooseImageFile"></span>
            </button>
          </div>
          <div class="ve-divider-label"><span data-ve-text="orPasteUrl"></span></div>
          <label class="ve-field">
            <span data-ve-text="imageUrl"></span>
            <input type="url" form="ve-no-form" class="ve-input" name="src" data-ve-placeholder="imageUrlPlaceholder" required />
          </label>
          <label class="ve-field">
            <span data-ve-text="altText"></span>
            <input type="text" form="ve-no-form" class="ve-input" name="alt" data-ve-placeholder="altTextPlaceholder" />
          </label>
          <div class="ve-popover-actions">
            <span class="ve-spacer"></span>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-insert-image data-ve-text="insert"></button>
          </div>
        </div>
      </div>
    `;

    this.replaceChildren(root);

    this.#root = root;
    this.#toolbar = root.querySelector<HTMLElement>(".ve-toolbar");
    this.#surface = root.querySelector<HTMLElement>(".ve-surface");
    this.#overlayHost = root.querySelector<HTMLElement>(".ve-stage");
    this.#statusEl = root.querySelector<HTMLElement>("[data-status]");
    this.#linkPopover = root.querySelector<HTMLElement>("[data-link-popover]");
    this.#imagePopover = root.querySelector<HTMLElement>("[data-image-popover]");
    this.#fileInput = root.querySelector<HTMLInputElement>("[data-file-input]");

    applyLabels(root, this.#t);
    this.#syncPlaceholder();
    this.#renderToolbar();
    this.#bindUIEvents();
  }

  #initEditor() {
    const surface = this.#surface!;
    const overlayHost = this.#overlayHost!;
    const squire = new Squire(surface, {
      blockTag: "P",
      sanitizeToDOMFragment,
    });
    this.#squire = squire;

    const onEditorMutate = () => {
      this.#syncFormState();
      this.#syncToolbar();
      this.#emitUpdate();
    };

    // Custom TipTap-style Image Resize & Upload extension
    this.#imageResize = createImageResizeExtension({
      squire,
      surface,
      overlayHost,
      editorToolbar: this.#toolbar,
      onChange: onEditorMutate,
      onSelectChange: () => {
        this.#syncToolbar();
        this.#queueStateEvent();
      },
      getUploadHandler: () => this.#resolveUploadHandler(),
      isEditable: () => !this.#isDisabled() && !this.readOnly,
      canInsertImages: () => this.#allowsImageDropAndPaste(),
      withInternalFocus: (fn) => this.#withInternalFocus(fn),
      renderIcon: this.#icon,
      t: this.#t,
      onStatus: (msg) => {
        if (this.#statusEl) this.#statusEl.textContent = msg || "";
      },
    });

    // Floating selection bubble toolbar (Popover + CSS Anchor Positioning)
    this.#bubbleMenu = createBubbleMenuExtension({
      squire,
      surface,
      overlayHost,
      editorToolbar: this.#toolbar,
      onCommand: onEditorMutate,
      onOpenLink: () => this.#openLinkPopover(),
      isImageSelected: () => Boolean(this.#imageResize?.getSelectedImage()),
      renderIcon: this.#icon,
      label: this.#t("bubbleMenu"),
      renderButtons: () => this.#renderItems(this.#bubbleItems(), 14),
      runCommand: (name) => this.exec(name),
      syncButtons: (menu) => this.#syncButtons(menu),
    });

    // Non-destructive Find & Replace (CSS Custom Highlight API)
    this.#findReplace = createFindReplaceExtension({
      surface,
      barSlot: this.#root!.querySelector<HTMLElement>(".ve-find-slot")!,
      squire,
      onChange: onEditorMutate,
      isEditable: () => !this.#isDisabled() && !this.readOnly,
      withInternalFocus: (fn) => this.#withInternalFocus(fn),
      renderIcon: this.#icon,
      t: this.#t,
    });

    this.#extensions = [this.#imageResize, this.#bubbleMenu, this.#findReplace];
    this.#mobileFullscreen = createMobileFullscreenExtension({
      host: this,
      root: this.#root!,
      surface,
      squire,
      t: this.#t,
      getHTML: () => this.getHTML(),
      withInternalFocus: (fn) => this.#withInternalFocus(fn),
      onClose: () => this.#commitChangeIfDirty(),
      isDisabled: () => this.#isDisabled(),
      isReadOnly: () => this.readOnly,
    });
    this.#extensions.push(this.#mobileFullscreen);

    // Keyboard shortcuts all come from the shortcut map (see #bindShortcuts)
    this.#bindShortcuts();

    const onSelectionState = () => {
      this.#syncToolbar();
      this.#queueStateEvent();
    };

    // Squire lifecycle events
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

  #bindUIEvents() {
    const toolbar = this.#toolbar!;
    const linkPopover = this.#linkPopover!;
    const imagePopover = this.#imagePopover!;
    const fileInput = this.#fileInput!;

    // Prevent toolbar button mousedown from stealing focus/selection from Squire
    toolbar.addEventListener("mousedown", (e) => {
      if ((e.target as Element).closest("button")) e.preventDefault();
    });

    toolbar.addEventListener("click", (e) => {
      const btn = (e.target as Element).closest<HTMLButtonElement>("button[data-cmd]");
      if (!btn || btn.disabled) return;
      this.exec(btn.dataset.cmd as EditorCommand);
    });

    // Link popover handlers
    const linkGroup = linkPopover.querySelector<HTMLElement>("[data-link-form]")!;
    const hrefInput = linkGroup.querySelector<HTMLInputElement>('input[name="href"]')!;
    const applyLinkBtn = linkPopover.querySelector<HTMLButtonElement>("[data-apply-link]")!;
    const removeLinkBtn = linkPopover.querySelector<HTMLButtonElement>("[data-remove-link]")!;

    const submitLink = () => {
      if (!hrefInput.reportValidity()) return;
      const href = hrefInput.value.trim();
      if (!isSafeUrl(href, "link")) return;
      this.#withInternalFocus(() => {
        this.#hidePopover(linkPopover);
        this.#restoreLinkRange();
      });
      this.exec("makeLink", href);
    };

    applyLinkBtn.addEventListener("click", submitLink);
    hrefInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.isComposing || e.keyCode === 229) return;
        submitLink();
      }
    });

    removeLinkBtn.addEventListener("click", () => {
      this.#withInternalFocus(() => {
        this.#hidePopover(linkPopover);
        this.#restoreLinkRange();
      });
      this.exec("removeLink");
    });

    // A click on a link shows its popup under it, leaving the caret where it
    // landed; Ctrl/Cmd+click opens the link instead.
    this.#surface!.addEventListener("click", (e) => {
      if (e.button !== 0 || !this.#squire || this.#isDisabled()) return;
      const anchor = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!anchor || !this.#surface!.contains(anchor)) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const href = anchor.getAttribute("href") || "";
        if (isSafeUrl(href, "link")) window.open(href, "_blank", "noopener,noreferrer");
        return;
      }
      if (this.readOnly) return;
      // Check on the next frame: a click inside an existing selection (the
      // link right after Apply) collapses it only after this event. A drag
      // or double-click selection keeps the bubble menu.
      requestAnimationFrame(() => {
        const selection = document.getSelection();
        const node = selection?.anchorNode;
        if (!selection?.isCollapsed || !node || !anchor.isConnected || !anchor.contains(node)) {
          return;
        }
        this.#openLinkPopover({ anchor, focus: false });
      });
    });

    linkPopover.querySelector("[data-close-popover]")!.addEventListener("click", () => {
      this.#withInternalFocus(() => {
        this.#hidePopover(linkPopover);
        this.#linkRange = null;
        this.#restoreSavedRange();
      });
    });

    // Image popover handlers
    const imageGroup = imagePopover.querySelector<HTMLElement>("[data-image-form]")!;
    const srcInput = imageGroup.querySelector<HTMLInputElement>('input[name="src"]')!;
    const altInput = imageGroup.querySelector<HTMLInputElement>('input[name="alt"]')!;
    const insertImageBtn = imagePopover.querySelector<HTMLButtonElement>("[data-insert-image]")!;

    const submitImage = () => {
      if (!srcInput.reportValidity()) return;
      const src = srcInput.value.trim();
      const alt = altInput.value.trim();
      if (!isSafeUrl(src, "image")) return;
      this.#withInternalFocus(() => {
        this.#hidePopover(imagePopover);
        this.#restoreSavedRange();
      });
      this.#imageResize?.insertImageUrl(src, alt);
      srcInput.value = "";
      altInput.value = "";
    };

    insertImageBtn.addEventListener("click", submitImage);
    imageGroup.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.target === srcInput || e.target === altInput)) {
        e.preventDefault();
        if (e.isComposing || e.keyCode === 229) return;
        submitImage();
      }
    });

    imagePopover.querySelector("[data-pick-file]")!.addEventListener("click", () => {
      this.#withInternalFocus(() => {
        this.#hidePopover(imagePopover);
        fileInput.value = "";
        fileInput.click();
      });
    });

    imagePopover.querySelector("[data-close-popover]")!.addEventListener("click", () => {
      this.#withInternalFocus(() => {
        this.#hidePopover(imagePopover);
        this.#restoreSavedRange();
      });
    });

    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      this.#restoreSavedRange();
      void this.#imageResize?.insertImageFile(file);
    });
  }

  #resolveUploadHandler(): UploadHandler | null {
    if (this.#uploadHandler) return this.#uploadHandler;
    const uploadUrl = this.getAttribute("upload-url");
    if (!uploadUrl) return null;

    return async (file: File) => {
      const resp = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        throw new Error(`Upload failed (${resp.status})${text ? `: ${text}` : ""}`);
      }
      const data = (await resp.json()) as { url?: unknown } | null;
      if (typeof data?.url !== "string" || !data.url)
        throw new Error("Upload endpoint did not return { url }");
      return data.url;
    };
  }

  /**
   * Open the link popup. From the toolbar it sits under the Link button and
   * takes focus; from a click on a link (`anchor`, `focus: false`) it sits
   * under the link, keeps the caret in the text and closes when the caret
   * leaves the link.
   */
  #openLinkPopover({ anchor, focus = true }: { anchor?: HTMLAnchorElement; focus?: boolean } = {}) {
    const popover = this.#linkPopover;
    const squire = this.#squire;
    if (!squire || !popover) return;
    const selection = squire.getSelection();
    // Focus moves into the popup only when it takes focus; then the selection
    // comes back when it closes.
    this.#savedRange = focus ? selection?.cloneRange() || null : null;

    const link = anchor ?? this.#selectedLink();
    // Apply and Remove act on the whole link, even from a caret inside it.
    this.#linkRange = null;
    if (link && (anchor || !selection || selection.collapsed)) {
      const range = document.createRange();
      range.selectNodeContents(link);
      this.#linkRange = range;
    }

    const existingHref = link?.getAttribute("href") || "";
    const hrefInput = popover.querySelector<HTMLInputElement>('input[name="href"]')!;
    const removeBtn = popover.querySelector<HTMLButtonElement>("[data-remove-link]")!;
    hrefInput.value = existingHref;
    removeBtn.hidden = !existingHref;

    this.#showPopoverNearButton(
      popover,
      anchor ?? this.#toolbar?.querySelector('[data-cmd="link"]') ?? null,
    );
    if (focus) {
      requestAnimationFrame(() => {
        hrefInput.focus({ preventScroll: true });
        hrefInput.select();
      });
    } else if (anchor) {
      this.#closeLinkPopoverOutside(popover, anchor);
    }
  }

  /** Close a click-opened link popup once the caret leaves its link. */
  #closeLinkPopoverOutside(popover: HTMLElement, anchor: HTMLAnchorElement) {
    const onSelectionChange = () => {
      if (popover.contains(document.activeElement)) return;
      const node = this.#squire?.getSelection()?.startContainer;
      if (!node || !anchor.isConnected || !anchor.contains(node)) this.#hidePopover(popover);
    };
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== "closed") return;
      document.removeEventListener("selectionchange", onSelectionChange);
      popover.removeEventListener("toggle", onToggle);
    };
    document.addEventListener("selectionchange", onSelectionChange);
    popover.addEventListener("toggle", onToggle);
  }

  /** Select the link the popup edits, else bring back the saved selection. */
  #restoreLinkRange() {
    const range = this.#linkRange;
    this.#linkRange = null;
    if (range && this.#squire) {
      this.#savedRange = null;
      try {
        this.#squire.setSelection(range).focus();
        return;
      } catch {
        // The link is gone: fall back to the saved selection.
      }
    }
    this.#restoreSavedRange();
  }

  #openImagePopover() {
    const popover = this.#imagePopover;
    if (!this.#squire || !popover) return;
    this.#savedRange = this.#squire.getSelection()?.cloneRange() || null;
    const group = popover.querySelector<HTMLElement>("[data-image-form]")!;
    const srcInput = group.querySelector<HTMLInputElement>('input[name="src"]');
    const altInput = group.querySelector<HTMLInputElement>('input[name="alt"]');
    if (srcInput) srcInput.value = "";
    if (altInput) altInput.value = "";
    this.#showPopoverNearButton(
      popover,
      this.#toolbar?.querySelector('[data-cmd="image"]') ?? null,
    );
    requestAnimationFrame(() => srcInput?.focus({ preventScroll: true }));
  }

  #selectedLink(): HTMLAnchorElement | null {
    const anchor = this.#selectionElement()?.closest("a");
    return anchor && this.#surface?.contains(anchor) ? anchor : null;
  }

  /** The element containing the selection (the parent element for a text node). */
  #selectionElement(): Element | null {
    const node = this.#squire?.getSelection()?.commonAncestorContainer;
    if (!node) return null;
    return node instanceof Element ? node : node.parentElement;
  }

  #restoreSavedRange() {
    if (this.#savedRange && this.#squire) {
      try {
        this.#squire.setSelection(this.#savedRange).focus();
      } catch {
        this.#squire.focus();
      }
    }
    this.#savedRange = null;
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
      // The keyboard may resize only the visual viewport, not innerHeight.
      const topEdge = (viewport?.offsetTop ?? 0) + 8;
      const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
      const height = viewport?.height ?? window.innerHeight;
      const width = viewport?.width ?? window.innerWidth;
      popoverEl.style.maxHeight = `${Math.max(0, height - 16)}px`;
      popoverEl.style.maxWidth = `${Math.max(0, width - 16)}px`;
      // With toolbar="none", anchor to the caret / selection instead.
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
    const range = this.#savedRange || this.#squire?.getSelection();
    const rects = range?.getClientRects();
    const rect = rects?.length ? rects[rects.length - 1] : range?.getBoundingClientRect();
    if (rect && (rect.width || rect.height)) return rect;
    return this.#surface?.getBoundingClientRect() || null;
  }

  /** Re-render after a `setup()` call: icons, then labels (which re-render the buttons). */
  #refreshSetup() {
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
    try {
      if (popoverEl.matches(":popover-open")) popoverEl.hidePopover();
    } catch {
      popoverEl.hidden = true;
    }
  }

  #findImageOnlyBlock(): HTMLImageElement | null {
    if (!this.#surface) return null;
    const block = this.#selectionElement()?.closest("p, div, figure");
    if (!block || block === this.#surface || !this.#surface.contains(block)) return null;
    const imgs = block.querySelectorAll("img");
    if (imgs.length === 1 && !(block.textContent || "").trim()) {
      return imgs[0];
    }
    return null;
  }

  #getActiveAlignment(): string | null {
    const imgAlign = this.#imageResize?.getAlignment();
    if (imgAlign) return imgAlign;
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
    return {
      ...getActiveState(this.#squire),
      alignLeft: activeAlign === "left",
      alignCenter: activeAlign === "center",
      alignRight: activeAlign === "right",
    };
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
    const custom = [...new Set([...globalButtons.keys(), ...this.#layer.buttons.keys()])];
    return custom.length ? [...DEFAULT_TOOLBAR, "|", ...custom] : [...DEFAULT_TOOLBAR];
  }

  #bubbleItems(): ToolbarItem[] {
    return toItems(this.getAttribute("bubble-menu")) ?? [...DEFAULT_BUBBLE_MENU];
  }

  #customButton(name: string): NamedButton | undefined {
    return this.#layer.buttons.get(name) ?? globalButtons.get(name);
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
    const builtin = BUILTIN_BUTTONS[name as BuiltinButtonName];
    if (builtin) {
      return this.#buttonMarkup({
        name,
        label: this.#t(builtin.label),
        shortcut: this.#shortcutFor(name),
        iconHTML: this.#icon(builtin.icon, size),
        className: `ve-btn${small}`,
      });
    }
    const custom = this.#customButton(name);
    if (!custom) return "";
    const iconHTML = !custom.icon
      ? ""
      : custom.icon.includes("<")
        ? `<span class="ve-icon ve-icon--custom" aria-hidden="true">${custom.icon}</span>`
        : this.#icon(custom.icon, size);
    const text = custom.text ? `<span class="ve-btn-text">${escapeAttr(custom.text)}</span>` : "";
    return this.#buttonMarkup({
      name,
      label: custom.label,
      shortcut: this.#shortcutFor(name),
      iconHTML: iconHTML + text,
      className: `ve-btn${small}${custom.text ? " ve-btn--text" : ""} ve-btn--custom`,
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

  /** Re-render the toolbar and the selection menu (layout, label or button changes). */
  #renderButtons() {
    if (!this.#mounted) return;
    this.#renderToolbar();
    this.#bubbleMenu?.refresh();
    this.#bindShortcuts();
  }

  #boundKeys: string[] = [];

  /**
   * The shortcuts in effect, by command or button name. Lookup order: this editor's
   * setup, `vanilia.setup()`, a custom button's own `shortcut`, the built-in defaults.
   * Empty when the `shortcuts` attribute is `"none"`.
   */
  #effectiveShortcuts(): Map<string, Shortcut[]> {
    const result = new Map<string, Shortcut[]>();
    if (this.getAttribute("shortcuts") === "none") return result;
    for (const [name, keys] of Object.entries(DEFAULT_SHORTCUTS)) result.set(name, [...keys]);
    const custom = new Map([...globalButtons, ...this.#layer.buttons]);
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
    for (const [name, keys] of result) if (!keys.length) result.delete(name);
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
    const block: KeyHandler = (_ed, event) => event.preventDefault();
    const reset = (key: string) =>
      squire.setKeyHandler(key, NATIVE_EDITING_KEYS.has(key) ? block : null);
    for (const key of this.#boundKeys) reset(key);
    for (const key of SQUIRE_DEFAULT_KEYS.flatMap(squireKeys)) reset(key);
    this.#boundKeys = [];

    // Tab and Shift+Tab change a list item's level from anywhere in it, with or without a
    // selection, like TipTap and ProseMirror. Where nothing would change (outside lists, the
    // first item of a list), Tab keeps moving focus so keyboard users never get stuck.
    const listLevel =
      (indent: boolean): KeyHandler =>
      (ed, event, range) => {
        if (this.#isDisabled() || this.readOnly) return;
        const items = listSelection(range, ed.getRoot());
        if (!items || (indent && items.start === items.list.firstChild)) return;
        event.preventDefault();
        if (indent) ed.increaseListLevel(range);
        else ed.decreaseListLevel(range);
        this.#afterChange();
      };
    squire.setKeyHandler("Tab", listLevel(true));
    squire.setKeyHandler("Shift-Tab", listLevel(false));

    for (const [name, shortcuts] of this.#effectiveShortcuts()) {
      const custom = this.#customButton(name);
      if (!custom && !(name in DEFAULT_SHORTCUTS) && !COMMANDS.has(name)) continue;
      for (const key of shortcuts.flatMap(squireKeys)) {
        squire.setKeyHandler(key, (_ed, event) => {
          event.preventDefault();
          // The find shortcut opens (rather than toggles) the find bar
          if (name === "find") this.#findReplace?.open();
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
      const custom = cmd in BUILTIN_BUTTONS ? undefined : this.#customButton(cmd);
      if (custom) {
        isOn = custom.isActive ? Boolean(this.#safeCall(custom, "isActive")) : undefined;
        enabled = this.#safeCall(custom, "isEnabled") !== false;
      } else if (active && cmd in active) {
        isOn = active[cmd as keyof EditorActiveState];
      }
      if (cmd === "undo") enabled = this.#canUndo;
      if (cmd === "redo") enabled = this.#canRedo;
      btn.disabled = editorDisabled || (editorReadOnly && cmd !== "find") || !enabled;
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
    this.#root.querySelector(".ve-bubble-menu")?.setAttribute("aria-label", this.#t("bubbleMenu"));
    this.#syncToolbar();
    this.#syncFormState();
    this.#mobileFullscreen?.refresh();
  }

  #afterChange() {
    this.#syncFormState();
    this.#syncToolbar();
    this.#emitUpdate();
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
      metricsEl.textContent = parts.join(" · ");
    }
  }

  #syncFormState() {
    const html = this.getHTML();
    this.#internals.setFormValue(html, html);
    this.#mobileFullscreen?.refresh();

    const anchor = this.#mobileFullscreen?.validationAnchor ?? this.#surface ?? undefined;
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
    this.#findReplace?.syncEditable();
    if (disabled || readOnly) this.#imageResize?.deselect();
    this.#mobileFullscreen?.refresh();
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
    for (const ext of this.#extensions) {
      ext.destroy();
    }
    this.#extensions = [];
    this.#imageResize = null;
    this.#bubbleMenu = null;
    this.#findReplace = null;
    this.#mobileFullscreen = null;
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
