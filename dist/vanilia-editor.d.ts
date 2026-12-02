/*! Vanilia | includes Squire, MIT License, Copyright (c) 2011-2023 Neil Jenkins */
declare class ImageResizer {
  private _editor;
  private _root;
  private _currentImage;
  private _resizeContainer;
  private _handles;
  private _currentHandle;
  private _startX;
  private _startY;
  private _startWidth;
  private _startHeight;
  private _maxWidth;
  private _originalRatio;
  constructor(root: HTMLElement, editor: Squire);
  destroy(): void;
  handleEvent(event: Event): void;
  private _onClick;
  private _deselectImage;
  private _selectImage;
  private _positionResizeContainer;
  private _onPointerDown;
  private _onPointerMove;
  private _onPointerUp;
  private _onKeyDown;
}
type EventHandler = {
  handleEvent: (e: Event) => void;
} | ((e: Event) => void);
type KeyHandlerFunction = (x: Squire, y: KeyboardEvent, z: Range) => void;
type TagAttributes = {
  [key: string]: {
    [key: string]: string;
  };
};
interface SquireConfig {
  blockTag: string;
  blockAttributes: null | Record<string, string>;
  tagAttributes: TagAttributes;
  classNames: {
    color: string;
    fontFamily: string;
    fontSize: string;
    highlight: string;
  };
  undo: {
    documentSizeThreshold: number;
    undoLimit: number;
  };
  addLinks: boolean;
  willCutCopy: null | ((html: string) => string);
  toPlainText: null | ((html: string) => string);
  sanitizeToDOMFragment: (html: string, editor: Squire) => DocumentFragment;
  didError: (x: any) => void;
}
declare class Squire {
  _root: HTMLElement;
  _config: SquireConfig;
  _isFocused: boolean;
  _lastSelection: Range;
  _willRestoreSelection: boolean;
  _mayHaveZWS: boolean;
  _lastAnchorNode: Node | null;
  _lastFocusNode: Node | null;
  _lastPathRange: Range | null;
  _path: string;
  _events: Map<string, Array<EventHandler>>;
  _undoIndex: number;
  _undoStack: Array<string>;
  _undoStackLength: number;
  _isInUndoState: boolean;
  _ignoreChange: boolean;
  _ignoreAllChanges: boolean;
  _isShiftDown: boolean;
  _keyHandlers: Record<string, KeyHandlerFunction | null>;
  _dragRange: Range | null;
  _mutation: MutationObserver;
  _imageResizer: ImageResizer;
  constructor(root: HTMLElement, config?: Partial<SquireConfig>);
  destroy(): void;
  _makeConfig(userConfig?: object): SquireConfig;
  setKeyHandler(key: string, fn: KeyHandlerFunction | null): this;
  _beforeInput(event: InputEvent): void;
  handleEvent(event: Event): void;
  fireEvent(type: string, detail?: Event | object): Squire;
  /**
   * Subscribing to these events won't automatically add a listener to the
   * document node, since these events are fired in a custom manner by the
   * editor code.
   */
  customEvents: Set<string>;
  addEventListener(type: string, fn: EventHandler): Squire;
  removeEventListener(type: string, fn?: EventHandler): Squire;
  focus(): Squire;
  blur(): Squire;
  _enableRestoreSelection(): void;
  _disableRestoreSelection(): void;
  _restoreSelection(): void;
  _removeZWS(): void;
  startSelectionId: string;
  endSelectionId: string;
  _saveRangeToBookmark(range: Range): void;
  _getRangeAndRemoveBookmark(range?: Range): Range | null;
  getSelection(): Range;
  setSelection(range: Range): Squire;
  _moveCursorTo(toStart: boolean): Squire;
  moveCursorToStart(): Squire;
  moveCursorToEnd(): Squire;
  getCursorPosition(): DOMRect;
  getPath(): string;
  _updatePathOnEvent(): void;
  _updatePath(range: Range, force?: boolean): void;
  _getPath(node: Node): string;
  modifyDocument(modificationFn: () => void): Squire;
  _docWasChanged(): void;
  /**
   * Leaves bookmark.
   */
  _recordUndoState(range: Range, replace?: boolean): Squire;
  saveUndoState(range?: Range): Squire;
  undo(): Squire;
  redo(): Squire;
  getRoot(): HTMLElement;
  _getRawHTML(): string;
  _setRawHTML(html: string): Squire;
  getHTML(withBookmark?: boolean): string;
  setHTML(html: string): Squire;
  /**
   * Insert HTML at the cursor location. If the selection is not collapsed
   * insertTreeFragmentIntoRange will delete the selection so that it is
   * replaced by the html being inserted.
   */
  insertHTML(html: string, isPaste?: boolean): Squire;
  insertElement(el: Element, range?: Range): Squire;
  insertImage(src: string, attributes: Record<string, string>): HTMLImageElement;
  insertPlainText(plainText: string, isPaste: boolean): Squire;
  getSelectedText(range?: Range): string;
  /**
   * Extracts the font-family and font-size (if any) of the element
   * holding the cursor. If there's a selection, returns an empty object.
   */
  getFontInfo(range?: Range): Record<string, string | undefined>;
  /**
   * Looks for matching tag and attributes, so won't work if <strong>
   * instead of <b> etc.
   */
  hasFormat(tag: string, attributes?: Record<string, string> | null, range?: Range): boolean;
  changeFormat(add: {
    tag: string;
    attributes?: Record<string, string>;
  } | null, remove?: {
    tag: string;
    attributes?: Record<string, string>;
  } | null, range?: Range, partial?: boolean): Squire;
  _addFormat(tag: string, attributes: Record<string, string> | null, range: Range): Range;
  _removeFormat(tag: string, attributes: Record<string, string>, range: Range, partial?: boolean): Range;
  bold(): Squire;
  removeBold(): Squire;
  italic(): Squire;
  removeItalic(): Squire;
  underline(): Squire;
  removeUnderline(): Squire;
  strikethrough(): Squire;
  removeStrikethrough(): Squire;
  subscript(): Squire;
  removeSubscript(): Squire;
  superscript(): Squire;
  removeSuperscript(): Squire;
  makeLink(url: string, attributes?: Record<string, string>): Squire;
  removeLink(): Squire;
  linkRegExp: RegExp;
  addDetectedLinks(searchInNode: DocumentFragment | Node, root?: DocumentFragment | HTMLElement): Squire;
  setFontFace(name: string | null): Squire;
  setFontSize(size: string | null): Squire;
  setTextColor(color: string | null): Squire;
  setHighlightColor(color: string | null): Squire;
  _ensureBottomLine(): void;
  createDefaultBlock(children?: Node[]): HTMLElement;
  tagAfterSplit: Record<string, string>;
  splitBlock(lineBreakOnly: boolean, range?: Range): Squire;
  forEachBlock(fn: (el: HTMLElement) => any, mutates: boolean, range?: Range): Squire;
  modifyBlocks(modify: (x: DocumentFragment) => Node, range?: Range): Squire;
  setTextAlignment(alignment: string): Squire;
  setTextDirection(direction: string | null): Squire;
  _getListSelection(range: Range, root: Element): [Node, Node | null, Node | null] | null;
  increaseListLevel(range?: Range): Squire;
  decreaseListLevel(range?: Range): Squire;
  _makeList(frag: DocumentFragment, type: string): DocumentFragment;
  makeUnorderedList(): Squire;
  makeOrderedList(): Squire;
  removeList(): Squire;
  increaseQuoteLevel(range?: Range): Squire;
  decreaseQuoteLevel(range?: Range): Squire;
  removeQuote(range?: Range): Squire;
  replaceWithBlankLine(range?: Range): Squire;
  code(): Squire;
  removeCode(): Squire;
  toggleCode(): Squire;
  _removeFormatting(root: DocumentFragment | Element, clean: DocumentFragment | Element): DocumentFragment | Element;
  removeAllFormatting(range?: Range): Squire;
}
/** Name of a built-in icon. */
type IconName = "bold" | "italic" | "underline" | "strike" | "paragraph" | "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "quote" | "code" | "hr" | "link" | "unlink" | "image" | "alignLeft" | "alignCenter" | "alignRight" | "undo" | "redo" | "clear" | "search" | "trash" | "check" | "x" | "upload" | "moon" | "sun" | "copy" | "text";
/**
 * Icon overrides: icon name to trusted markup (inline SVG, icon-font `<i>`, `<img>`, ...).
 * Use `unsetIcons()` to restore built-in icons.
 */
type IconMap = Partial<Record<IconName, string>> & Record<string, string>;
/** Names of all built-in icons (each can be overridden). */
export declare const ICON_NAMES: readonly IconName[];
/**
 * Override icons for every <vanilia-editor> on the page.
 * Values are trusted markup strings (inline SVG, icon-font `<i>`, `<img>`, ...).
 * Use `unsetIcons()` to restore defaults.
 */
export declare function setIcons(map: IconMap): void;
/** Restore named global icon overrides, or all global overrides when called without names. */
export declare function unsetIcons(...names: string[]): void;
/** Global icon overrides currently registered with `setIcons()`. */
export declare function getIcons(): Record<string, string>;
/** Renders an icon by name and pixel size as trusted markup. */
type IconRenderer = (name: string, size?: number) => string;
/**
 * Render an icon as markup. Lookup order: per-editor `overrides`, global `setIcons()`,
 * plugin `fallbacks`, built-in Lucide-compatible SVG.
 * Every icon carries `data-icon` / `data-size` so editors can re-render it in place.
 */
export declare function icon(name: string, size?: number, overrides?: ReadonlyMap<string, string>, fallbacks?: ReadonlyMap<string, string>): string;
type HeadingLevel = 1 | 2 | 3;
/**
 * TipTap-inspired command & active-state adapter on top of Squire.
 */
/** Names accepted by `isActive()`. */
type FormatName = "bold" | "italic" | "underline" | "strike" | "code" | "subscript" | "superscript" | "link" | "bulletList" | "orderedList" | "blockquote" | "heading" | "paragraph";
/** Commands accepted by `editor.exec()`. */
type Command = "bold" | "italic" | "underline" | "strike" | "code" | "subscript" | "superscript" | "paragraph" | "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "blockquote" | "hr" | "indent" | "outdent" | "alignLeft" | "alignCenter" | "alignRight" | "clearFormatting" | "undo" | "redo";
/** Which formats are active at the selection. */
interface ActiveState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  subscript: boolean;
  superscript: boolean;
  link: boolean;
  bulletList: boolean;
  orderedList: boolean;
  blockquote: boolean;
  paragraph: boolean;
  h1: boolean;
  h2: boolean;
  h3: boolean;
}
/**
 * User-facing text: button labels, popovers, find & replace, status messages.
 * Override globally with `setLabels()` / `unsetLabels()`, or per editor with
 * `editor.setLabels()` / `editor.unsetLabels()`.
 */
/** Values interpolated into a label (`{count}`, `{name}`, ...). */
type LabelVars = Record<string, string | number>;
/** A label: a string with `{placeholders}`, or a function for plurals and grammar. */
type Label = string | ((vars: LabelVars) => string);
/** Built-in English labels. */
export declare const DEFAULT_LABELS: Readonly<{
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  code: string;
  paragraph: string;
  h1: string;
  h2: string;
  h3: string;
  bulletList: string;
  orderedList: string;
  blockquote: string;
  hr: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  link: string;
  image: string;
  clearFormatting: string;
  undo: string;
  redo: string;
  find: string;
  toolbar: string;
  bubbleMenu: string;
  editor: string;
  edit: string;
  done: string;
  placeholder: string;
  linkUrl: string;
  linkUrlPlaceholder: string;
  removeLink: string;
  cancel: string;
  apply: string;
  chooseImageFile: string;
  orPasteUrl: string;
  imageUrl: string;
  imageUrlPlaceholder: string;
  altText: string;
  altTextPlaceholder: string;
  insert: string;
  imageOptions: string;
  imageWidth: string;
  imageAlignment: string;
  widthPreset: string;
  resizeImage: string;
  imageSize: string;
  editAlt: string;
  altButton: string;
  altInputPlaceholder: string;
  saveAlt: string;
  deleteImage: string;
  findPlaceholder: string;
  findLabel: string;
  previousMatch: string;
  nextMatch: string;
  replacePlaceholder: string;
  replaceLabel: string;
  replace: string;
  replaceAll: string;
  close: string;
  matchCount: string;
  wordCount: Label;
  imageCount: Label;
  uploading: string;
  uploadFailed: string;
  valueMissing: string;
}>;
/** Name of a built-in label. */
type LabelName = keyof typeof DEFAULT_LABELS;
/** Label overrides. Use `unsetLabels()` to restore defaults. */
type LabelMap = Partial<Record<LabelName, Label>> & Record<string, Label>;
/** Names of all built-in labels. */
export declare const LABEL_NAMES: readonly LabelName[];
/** Looks up a label by name and fills in its `{placeholders}`. */
type Translate = (name: LabelName | (string & {}), vars?: LabelVars) => string;
/**
 * Override labels for every <vanilia-editor> on the page (mounted editors update).
 *
 *   setLabels({ bold: "Félkövér", wordCount: "{count} szó" });
 */
export declare function setLabels(map: LabelMap): void;
/** Restore named global label overrides, or all global overrides when called without names. */
export declare function unsetLabels(...names: string[]): void;
/** Effective global labels (built-in English labels merged with `setLabels()`). */
export declare function getLabels(): Record<string, Label>;
/**
 * Create a translator. Lookup order: `overrides`, global `setLabels()`,
 * plugin `fallbacks`, built-in English. Unknown names come back unchanged.
 */
export declare function createTranslator(overrides?: ReadonlyMap<string, Label>, fallbacks?: ReadonlyMap<string, Label>): Translate;
/** Names of the built-in toolbar buttons (core + default built-in plugins). */
type BuiltinButtonName = "bold" | "italic" | "underline" | "strike" | "code" | "paragraph" | "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "blockquote" | "hr" | "alignLeft" | "alignCenter" | "alignRight" | "link" | "image" | "clearFormatting" | "undo" | "redo" | "find";
/** One toolbar entry: a button name, or `"|"` for a separator between groups. */
type ToolbarItem = BuiltinButtonName | "|" | (string & {});
/** A toolbar button (custom or plugin-contributed). */
interface ToolbarButton {
  /** Unique name. Use it in `toolbar` / `bubble-menu` layouts and with `editor.exec(name)`. */
  name: string;
  /** Tooltip and accessible name (optional when `labelKey` is provided). */
  label?: string;
  /** Label key looked up via `setLabels()` for live translation (e.g. `"image"`). */
  labelKey?: string;
  /**
   * Icon: the name of a built-in icon or one registered with `setIcons()`,
   * or trusted markup (anything containing `<`, e.g. an inline `<svg>`).
   */
  icon?: string;
  /** Visible text, shown after the icon (or alone when there is no icon). */
  text?: string;
  /**
   * Default keyboard shortcut(s), e.g. `"Mod+Shift+S"` (`Mod` is ⌘ on macOS, Ctrl elsewhere).
   * Shown in the tooltip; `setShortcuts()` / `editor.setShortcuts()` can override it by name.
   */
  shortcut?: string | readonly string[];
  /** Keep this button enabled and runnable while the editor is `readonly` (e.g. `find`). */
  allowReadOnly?: boolean;
  /** Runs on click and on `editor.exec(name)`. */
  run(editor: VaniliaEditorElement): void;
  /** Optional handler when triggered via keyboard shortcut (defaults to `run`). */
  onShortcut?(editor: VaniliaEditorElement): void;
  /** Pressed state, re-checked whenever the selection or content changes. */
  isActive?(editor: VaniliaEditorElement): boolean;
  /** Return `false` to disable the button (re-checked like `isActive`). */
  isEnabled?(editor: VaniliaEditorElement): boolean;
}
/** Names of all built-in toolbar buttons (core + default built-in plugins). */
export declare const BUTTON_NAMES: readonly BuiltinButtonName[];
/** The default toolbar layout. Plugin buttons (`link`, `image`, `find`) appear when their plugin is active. */
export declare const DEFAULT_TOOLBAR: readonly ToolbarItem[];
/** The default selection (bubble) menu layout. */
export declare const DEFAULT_BUBBLE_MENU: readonly ToolbarItem[];
/**
 * Register a custom button for every <vanilia-editor> on the page. Editors with
 * the default layout show it in a group at the end of the toolbar; editors with a
 * custom `toolbar` layout show it where its name appears.
 */
export declare function defineButton(button: ToolbarButton): void;
/** Remove a button registered with `defineButton()`. */
export declare function undefineButton(name: string): void;
/** Buttons registered globally with `defineButton()`. */
export declare function getDefinedButtons(): ToolbarButton[];
/**
 * Keyboard shortcuts: command name to key combinations.
 * Override globally with `setShortcuts()` / `disableShortcuts()` / `unsetShortcuts()`,
 * or per editor with `editor.setShortcuts()` / `editor.disableShortcuts()` / `editor.unsetShortcuts()`.
 * Use `shortcuts="none"` in HTML to turn off every shortcut.
 *
 * Syntax: modifiers and a key joined with `+`, e.g. `"Mod+Shift+X"`. `Mod` is ⌘ on
 * macOS and Ctrl elsewhere; `Ctrl`, `Meta`, `Alt` and `Shift` are also accepted. The
 * key is a letter, a digit, or a `KeyboardEvent.key` name such as `[`, `Enter` or `F2`.
 */
/** A key combination like `"Mod+Shift+X"`. */
type Shortcut = string;
/**
 * Shortcut bindings by command or button name: one combination or several.
 * Use `disableShortcuts()` to unbind commands and `unsetShortcuts()` to restore defaults.
 */
type ShortcutMap = Record<string, Shortcut | readonly Shortcut[]>;
/** All built-in default shortcuts (core + default built-in plugins). */
export declare const DEFAULT_SHORTCUTS: Readonly<Record<string, readonly Shortcut[]>>;
/**
 * Override shortcuts for every <vanilia-editor> on the page (mounted editors update).
 *
 *   setShortcuts({ bold: "Mod+Shift+B", h2: "Mod+Alt+2" });
 */
export declare function setShortcuts(map: ShortcutMap): void;
/**
 * Disable named shortcuts for every editor on the page, or disable all shortcuts
 * when called without names.
 */
export declare function disableShortcuts(...commands: string[]): void;
/** Restore named global shortcut overrides, or all global overrides when called without names. */
export declare function unsetShortcuts(...commands: string[]): void;
/** Global shortcuts in effect (defaults merged with global overrides). */
export declare function getShortcuts(): Record<string, Shortcut[]>;
/** Format a shortcut for the current platform: `⇧⌘X` on macOS, `Ctrl+Shift+X` elsewhere. */
export declare function formatShortcut(shortcut: Shortcut): string;
/**
 * Typed access to the `--ve-*` CSS custom properties. CSS stays the source of
 * truth: `setTheme()` / `unsetTheme()` only write or remove those properties.
 */
/** Theme tokens, camelCased: `accentContrast` is `--ve-accent-contrast`. */
export declare const THEME_TOKENS: readonly ["accent", "accentContrast", "accentSoft", "accentRing", "accentBorder", "accentHover", "danger", "dangerSoft", "bg", "surfaceBg", "chromeBg", "popoverBg", "hoverBg", "codeBg", "shadow", "border", "borderStrong", "text", "textMuted", "radius", "radiusSm", "minHeight", "maxHeight", "paddingX", "paddingY", "fontSize", "lineHeight", "fontSans", "fontMono", "highlightBg", "highlightActiveBg", "highlightActiveText", "iconSize", "iconSizeSm", "iconStroke", "h1Size", "h2Size", "h3Size", "h1Weight", "h2Weight", "h3Weight", "blockGap", "listIndent", "itemGap", "linkColor"];
/** Name of a theme token. */
type ThemeToken = (typeof THEME_TOKENS)[number];
/** Token values (any CSS value). Use `unsetTheme()` to remove tokens. */
type ThemeTokens = Partial<Record<ThemeToken, string | number>>;
/** Color scheme for the `theme` attribute and `setColorScheme()`. */
type ColorScheme = "light" | "dark" | "auto";
/** The CSS custom property of a token: `tokenVar("accentSoft")` is `"--ve-accent-soft"`. */
export declare function tokenVar(token: ThemeToken): string;
/**
 * Set tokens for every editor on the page. Writes one unlayered `:root` rule, so it
 * beats the built-in defaults but loses to per-editor CSS and `editor.setTheme()`.
 *
 *   setTheme({ accent: "#e11d48", radius: "8px" });
 */
export declare function setTheme(tokens: ThemeTokens): void;
/** Remove named global theme tokens, or all global tokens when called without names. */
export declare function unsetTheme(...tokens: ThemeToken[]): void;
/** Global theme tokens currently set with `setTheme()`. */
export declare function getTheme(): Partial<Record<ThemeToken, string>>;
/** Extra tags, attributes, style properties or classes allowed by a plugin. */
interface SanitizeRules {
  /** Extra allowed HTML tag names (case-insensitive, e.g. `["IMG", "FIGURE"]`). */
  tags?: readonly string[];
  /** Extra allowed attributes by tag name (`"*"` for all tags). */
  attrs?: Record<string, readonly string[]>;
  /** Extra allowed inline CSS property names (e.g. `["aspect-ratio"]`). */
  styles?: readonly string[];
  /** Extra allowed CSS class names. */
  classes?: readonly string[];
}
/** Whether a URL is safe to keep in an `href` (`"link"`) or `src` (`"image"`). */
export declare function isSafeUrl(url: unknown, kind?: "link" | "image"): boolean;
/** Build a Squire-compatible sanitizer from the base allowlist plus extra plugin rules. */
export declare function createSanitizer(extraRules?: readonly SanitizeRules[]): (html: string, editor?: Squire) => DocumentFragment;
/**
 * Squire-compatible `sanitizeToDOMFragment(html, editor)` callback with the full default allowlist.
 * Uses an inert `<template>` (never executes scripts or loads remote images while parsing).
 */
export declare function sanitizeToDOMFragment(html: string, editor?: Squire): DocumentFragment;
/**
 * Clean exported HTML (normalizes Squire's `<b>`/`<i>` -> `<strong>`/`<em>` and strips empty artifacts).
 */
export declare function normalizeExportHTML(rawHtml: string): string;
/**
 * Lightweight zero-dependency HTML pretty printer for live preview inspection.
 */
export declare function formatHTML(html: string): string;
type ImageAlign = "left" | "center" | "right";
/** Uploads an image file and resolves to its public URL. */
type UploadHandler = (file: File) => Promise<string>;
interface ImagePluginOptions {
  /** Custom upload handler `(file: File) => Promise<string>` returning an image URL. */
  upload?: UploadHandler;
  /** Default upload endpoint URL (can also be set with the `upload-url` attribute). */
  uploadUrl?: string;
  /** Preset width buttons in the floating image toolbar. */
  widthPresets?: readonly string[];
  /** Minimum image width in pixels while dragging handles. */
  minWidth?: number;
  /** Allow pasting image files from the clipboard (default: `true`). */
  allowPaste?: boolean;
  /** Allow dropping image files onto the editor (default: `true`). */
  allowDrop?: boolean;
}
/** Public methods returned by `editor.getPlugin("image")`. */
interface ImagePluginApi {
  insertImage(url: string, alt?: string): HTMLImageElement | null;
  insertImageFile(file: File): Promise<HTMLImageElement | null>;
  openPopover(): void;
  closePopover(): void;
  selectImage(img: HTMLImageElement): void;
  deselect(): void;
  getSelectedImage(): HTMLImageElement | null;
  setAlignment(align: ImageAlign): void;
  getAlignment(): ImageAlign | null;
  setWidth(width: string): void;
  setUpload(handler: UploadHandler): void;
  unsetUpload(): void;
  getUpload(): UploadHandler | null;
  setUploadUrl(url: string): void;
  unsetUploadUrl(): void;
  getUploadUrl(): string | null;
}
/** Create the built-in image plugin, optionally configured with upload and resize options. */
export declare function imagePlugin(options?: ImagePluginOptions): VaniliaPlugin<ImagePluginApi>;
interface LinkPluginOptions {
  /** Link `target` attribute applied on creation (default: `"_blank"`). */
  target?: string;
  /** Link `rel` attribute applied on creation (default: `"noopener noreferrer"`). */
  rel?: string;
}
/** Public methods returned by `editor.getPlugin("link")`. */
interface LinkPluginApi {
  openPopover(): void;
  closePopover(): void;
  makeLink(url: string): void;
  removeLink(): void;
  getSelectedLink(): HTMLAnchorElement | null;
}
/** Create the built-in link plugin. */
export declare function linkPlugin(options?: LinkPluginOptions): VaniliaPlugin<LinkPluginApi>;
/** Public methods returned by `editor.getPlugin("find")`. */
interface FindPluginApi {
  open(): void;
  close(): void;
  toggle(): void;
}
/** Create the built-in Find & Replace plugin. */
export declare function findPlugin(): VaniliaPlugin<FindPluginApi>;
interface BubbleMenuPluginOptions {
  /** Default button layout when no `bubble-menu` attribute is set on the editor. */
  items?: readonly ToolbarItem[];
}
/** Public methods returned by `editor.getPlugin("bubbleMenu")`. */
interface BubbleMenuPluginApi {
  setItems(items: readonly ToolbarItem[]): void;
  unsetItems(): void;
  getItems(): ToolbarItem[];
  hide(): void;
  update(): void;
}
/** Create the built-in selection bubble menu plugin. */
export declare function bubbleMenuPlugin(options?: BubbleMenuPluginOptions): VaniliaPlugin<BubbleMenuPluginApi>;
interface MobileFullscreenPluginOptions {
  /** Media query that activates fullscreen mode (default: `"(width < 640px) and (pointer: coarse)"`). */
  mediaQuery?: string;
}
/** Public methods returned by `editor.getPlugin("mobileFullscreen")`. */
interface MobileFullscreenPluginApi {
  open(): void;
  close(): void;
  isOpen(): boolean;
}
/** Create the built-in mobile fullscreen plugin. */
export declare function mobileFullscreenPlugin(options?: MobileFullscreenPluginOptions): VaniliaPlugin<MobileFullscreenPluginApi>;
/**
 * Maps plugin names to their public API returned by `editor.getPlugin(name)`.
 * Third-party plugins can augment this interface via TypeScript declaration merging.
 */
interface VaniliaPluginMap {
  image: ImagePluginApi;
  link: LinkPluginApi;
  find: FindPluginApi;
  bubbleMenu: BubbleMenuPluginApi;
  mobileFullscreen: MobileFullscreenPluginApi;
}
/** Command handler registered by a plugin. */
interface PluginCommand {
  allowReadOnly?: boolean;
  run(editor: VaniliaEditorElement, arg?: unknown): void;
  isActive?(editor: VaniliaEditorElement): boolean;
  isEnabled?(editor: VaniliaEditorElement): boolean;
}
/** Context passed to a plugin's `setup(ctx)` when mounted on an editor. */
interface PluginContext {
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
  onActiveState(handler: (state: EditorActiveState) => Partial<EditorActiveState> | void): () => void;
  /** Run when `disabled` or `readonly` state changes. */
  onEditableChange(handler: () => void): () => void;
  /** Run when selection or cursor state changes. */
  onSelectionChange(handler: () => void): () => void;
  /** Run after content changes (typing, paste, setHTML, commands). */
  onContentChange(handler: () => void): () => void;
  /** Run when icons or labels change, so plugin UI can re-render. */
  onRefresh(handler: () => void): () => void;
  /** Observe changes to a host HTML attribute (e.g. `"upload-url"` or `"bubble-menu"`). */
  onAttributeChange(name: string, handler: (newValue: string | null, oldValue: string | null) => void): () => void;
  /** Override `editor.focus()` when needed (return `true` if handled). */
  onFocus(handler: (options?: FocusOptions) => boolean | void): () => void;
  /** Supply an alternative element for native form validation popups. */
  setValidationAnchor(getAnchor: (() => HTMLElement | null) | null): void;
}
/** Return value of `plugin.setup(ctx)`. */
type PluginSetupResult<Api = unknown> = void | (() => void) | {
  /** Public methods exposed by `editor.getPlugin(plugin.name)`. */
  api?: Api;
  /** Cleanup run when the plugin is removed or the editor disconnects. */
  destroy?: () => void;
};
/** A Vanilia editor plugin (built-in or user-defined). */
interface VaniliaPlugin<Api = unknown> {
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
/**
 * Register a plugin globally for every `<vanilia-editor>` on the page.
 * Registering a plugin with the same `name` as a built-in replaces it globally.
 */
export declare function definePlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void;
/**
 * Unregister a globally defined plugin. If it replaced a built-in plugin, the built-in
 * default is restored.
 */
export declare function undefinePlugin(name: string): void;
/** Names of all registered plugins (built-in and globally defined). */
export declare function getDefinedPlugins(): string[];
/** Commands accepted by `editor.exec()`: core formatting commands plus built-in plugin commands. */
type EditorCommand = Command | "link" | "makeLink" | "removeLink" | "image" | "insertImage" | "find";
/** Active formats at the selection, including alignment. */
interface EditorActiveState extends ActiveState {
  alignLeft: boolean;
  alignCenter: boolean;
  alignRight: boolean;
}
/** `detail` of the `ve:update` / `editorupdate` events. */
interface VaniliaEditorDetail {
  html: string;
  text: string;
  words: number;
  images: number;
  active: EditorActiveState;
  canUndo: boolean;
  canRedo: boolean;
}
declare const BaseHTMLElement: typeof HTMLElement;
/**
 * `<vanilia-editor>` — Form-Associated Custom Element (`ElementInternals`)
 * powered by bundled Fastmail Squire + modular runtime plugins.
 */
export declare class VaniliaEditorElement extends BaseHTMLElement {
  #private;
  static formAssociated: boolean;
  static observedAttributes: string[];
  static definePlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void;
  static undefinePlugin(name: string): void;
  static getDefinedPlugins(): string[];
  static setIcons(map: IconMap): void;
  static unsetIcons(...names: string[]): void;
  static getIcons(): Record<string, string>;
  static get iconNames(): readonly IconName[];
  static setLabels(map: LabelMap): void;
  static unsetLabels(...names: string[]): void;
  static getLabels(): Record<string, Label>;
  static get labelNames(): readonly LabelName[];
  static defineButton(button: ToolbarButton): void;
  static undefineButton(name: string): void;
  static getDefinedButtons(): ToolbarButton[];
  static get buttonNames(): readonly BuiltinButtonName[];
  static setShortcuts(map: ShortcutMap): void;
  static disableShortcuts(...commands: string[]): void;
  static unsetShortcuts(...commands: string[]): void;
  static getShortcuts(): Record<string, Shortcut[]>;
  static setTheme(tokens: ThemeTokens): void;
  static unsetTheme(...tokens: ThemeToken[]): void;
  static getTheme(): Partial<Record<ThemeToken, string>>;
  static get themeTokens(): readonly ThemeToken[];
  constructor();
  get value(): string;
  set value(html: string | null | undefined);
  get form(): HTMLFormElement | null;
  get name(): string;
  set name(value: string);
  get disabled(): boolean;
  set disabled(value: boolean);
  get required(): boolean;
  set required(value: boolean);
  get readOnly(): boolean;
  set readOnly(value: boolean);
  get type(): string;
  get labels(): NodeList;
  get willValidate(): boolean;
  get validity(): ValidityState;
  get validationMessage(): string;
  setCustomValidity(message: string): void;
  checkValidity(): boolean;
  reportValidity(): boolean;
  connectedCallback(): void;
  disconnectedCallback(): void;
  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void;
  formDisabledCallback(disabled: boolean): void;
  formResetCallback(): void;
  formStateRestoreCallback(state: unknown): void;
  getHTML(): string;
  getFormattedHTML(): string;
  getText(): string;
  getSelectedText(): string;
  setHTML(html: string, { silent }?: {
    silent?: boolean;
  }): void;
  /** Insert HTML at the cursor (sanitized like pasted content), replacing the selection. */
  insertHTML(html: string): void;
  /** Insert plain text at the cursor, replacing the selection. */
  insertText(text: string): void;
  /** The underlying Squire instance (`null` until the editor is connected). */
  getSquire(): Squire | null;
  /** Run a core command, plugin command, or custom button by name. */
  exec(command: EditorCommand | (string & {}), arg?: unknown): void;
  /** Whether a format, alignment, plugin command, or custom button is active at the selection. */
  isActive(name: FormatName | (string & {}), attrs?: {
    level?: HeadingLevel;
  }): boolean;
  focus(options?: FocusOptions): void;
  /** Attach a plugin instance to this editor, replacing any active plugin of the same name. */
  addPlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void;
  /** Enable a built-in or globally defined plugin by name on this editor. */
  enablePlugin(name: string): void;
  /** Disable a built-in, global, or local plugin by name on this editor (JS equivalent of `-name`). */
  disablePlugin(name: string): void;
  /**
   * Set the plugin token list (same syntax as the `plugins` attribute, e.g. `["-image", "mentions"]`
   * or `["none", "link"]`). Clears local enable/disable overrides.
   */
  setPlugins(tokens: readonly string[]): void;
  /** Reset this editor's plugins back to the default set (clears `plugins` attribute and local overrides). */
  unsetPlugins(): void;
  /** Names of all plugins currently active on this editor. */
  getPlugins(): string[];
  /** Get the public API object exposed by an active plugin (or `null` if inactive / no API). */
  getPlugin<K extends keyof VaniliaPluginMap>(name: K): VaniliaPluginMap[K] | null;
  getPlugin<T = Record<string, unknown>>(name: string): T | null;
  /** Set the toolbar layout for this editor (`[]` hides the toolbar). Reflects `toolbar`. */
  setToolbar(items: readonly ToolbarItem[]): void;
  /** Restore the default toolbar layout. */
  unsetToolbar(): void;
  /** Current toolbar items in use. */
  getToolbar(): ToolbarItem[];
  /** Add a custom button to this editor (replaces an existing button of the same name). */
  addButton(button: ToolbarButton): void;
  /** Remove a custom button added with `addButton()`. */
  removeButton(name: string): void;
  /** Look up a custom or plugin button by name on this editor. */
  getButton(name: string): ToolbarButton | null;
  /** All custom buttons active on this editor (global + local). */
  getButtons(): ToolbarButton[];
  /** Override icons for this editor only. Use `unsetIcons()` to reset. */
  setIcons(map: IconMap): void;
  /** Reset named icon overrides on this editor, or all local overrides when called without names. */
  unsetIcons(...names: string[]): void;
  /** Local icon overrides currently set on this editor. */
  getIcons(): Record<string, string>;
  /** Override labels for this editor only. Use `unsetLabels()` to reset. */
  setLabels(map: LabelMap): void;
  /** Reset named label overrides on this editor, or all local overrides when called without names. */
  unsetLabels(...names: string[]): void;
  /** Effective labels for this editor (defaults + plugin + global + local overrides). */
  getLabels(): Record<string, Label>;
  /** Override keyboard shortcuts for this editor by command or button name. */
  setShortcuts(map: ShortcutMap): void;
  /**
   * Disable named shortcuts on this editor, or disable every shortcut when called without names
   * (reflects `shortcuts="none"`).
   */
  disableShortcuts(...commands: string[]): void;
  /**
   * Reset named shortcuts back to inherited/default on this editor, or reset all local shortcut
   * overrides and re-enable shortcuts when called without names.
   */
  unsetShortcuts(...commands: string[]): void;
  /** The shortcuts in effect on this editor (`{ bold: ["Mod+B"], ... }`). */
  getShortcuts(): Record<string, Shortcut[]>;
  /** Set `--ve-*` theme tokens on this editor. Use `unsetTheme()` to remove tokens. */
  setTheme(tokens: ThemeTokens): void;
  /** Remove named `--ve-*` tokens from this editor, or all inline tokens when called without names. */
  unsetTheme(...tokens: ThemeToken[]): void;
  /** Inline `--ve-*` theme tokens currently set on this editor. */
  getTheme(): Partial<Record<ThemeToken, string>>;
  /** Set the color scheme (`"light"`, `"dark"`, or `"auto"`). Reflects the `theme` attribute. */
  setColorScheme(scheme: ColorScheme): void;
  /** Reset the color scheme to `"auto"` (follow the page). */
  unsetColorScheme(): void;
  /** Current color scheme (`"light"`, `"dark"`, or `"auto"`). */
  getColorScheme(): ColorScheme;
  /** Set the placeholder text shown when empty. Reflects the `placeholder` attribute. */
  setPlaceholder(text: string): void;
  /** Remove the `placeholder` attribute so the `placeholder` label is used instead. */
  unsetPlaceholder(): void;
  /** Effective placeholder text currently shown when empty. */
  getPlaceholder(): string;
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
export type { BubbleMenuPluginApi, BubbleMenuPluginOptions, BuiltinButtonName, ColorScheme, EditorActiveState, EditorCommand, FindPluginApi, FormatName, HeadingLevel, IconMap, IconName, IconRenderer, ImageAlign, ImagePluginApi, ImagePluginOptions, Label, LabelMap, LabelName, LabelVars, LinkPluginApi, LinkPluginOptions, MobileFullscreenPluginApi, MobileFullscreenPluginOptions, PluginCommand, PluginContext, PluginSetupResult, SanitizeRules, Shortcut, ShortcutMap, ThemeToken, ThemeTokens, ToolbarButton, ToolbarItem, Translate, UploadHandler, VaniliaEditorDetail, VaniliaPlugin, VaniliaPluginMap };