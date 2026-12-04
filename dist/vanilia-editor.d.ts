/*! Vanilia | includes Squire, MIT License, Copyright (c) 2011-2023 Neil Jenkins */
/**
 * User-facing text: button labels, popovers, find & replace, status messages.
 * Override any of them for the page with `vanilia.setup({ labels })` or per editor
 * with `editor.setup({ labels })`.
 */
/** Values interpolated into a label (`{count}`, `{name}`, ...). */
type LabelVars = Record<string, string | number>;
/** A label: a string with `{placeholders}`, or a function for plurals and grammar. */
type Label = string | ((vars: LabelVars) => string);
/** Built-in English labels. */
declare const DEFAULT_LABELS: Readonly<{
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
/** Label overrides. `null` or `""` restores the built-in text. */
type LabelMap = Partial<Record<LabelName, Label | null | undefined>> & Record<string, Label | null | undefined>;
/** Looks up a label by name and fills in its `{placeholders}`. */
type Translate = (name: LabelName | (string & Record<never, never>), vars?: LabelVars) => string;
/**
 * A label lookup, `(name, vars?) => string`: from `overrides`, then `vanilia.setup()`, then
 * English. Unknown names come back unchanged.
 */
declare function createTranslator(overrides?: ReadonlyMap<string, Label>, pluginLabels?: ReadonlyMap<string, Label>): Translate;
/** Name of a built-in icon. */
type IconName = "bold" | "italic" | "underline" | "strike" | "paragraph" | "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "quote" | "code" | "hr" | "link" | "unlink" | "image" | "alignLeft" | "alignCenter" | "alignRight" | "undo" | "redo" | "clear" | "search" | "trash" | "check" | "x" | "upload" | "moon" | "sun" | "copy" | "text";
/**
 * Icon overrides: icon name to trusted markup. `null` or `""` restores the built-in icon.
 * Names other than the built-in ones register new icons for custom toolbar buttons.
 */
type IconMap = Partial<Record<IconName, string | null | undefined>> & Record<string, string | null | undefined>;
/** Renders an icon by name and pixel size as trusted markup. */
type IconRenderer = (name: string, size?: number) => string;
/**
 * The markup of an icon, as the editor renders it: from `overrides`, then `vanilia.setup()`,
 * then the built-in SVG. `size` is in pixels.
 */
declare function icon(name: string, size?: number, overrides?: ReadonlyMap<string, string>, pluginIcons?: ReadonlyMap<string, string>): string;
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
type HeadingLevel = 1 | 2 | 3;
/**
 * TipTap-inspired command & active-state adapter on top of Squire.
 */
/** Names accepted by `isActive()`. */
type FormatName = "bold" | "italic" | "underline" | "strike" | "code" | "subscript" | "superscript" | "link" | "bulletList" | "orderedList" | "blockquote" | "heading" | "paragraph";
/** Commands accepted by `editor.exec()`. */
type Command = "bold" | "italic" | "underline" | "strike" | "code" | "subscript" | "superscript" | "paragraph" | "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "blockquote" | "hr" | "indent" | "outdent" | "alignLeft" | "alignCenter" | "alignRight" | "clearFormatting" | "undo" | "redo" | "makeLink" | "removeLink";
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
/** A key combination like `"Mod+Shift+X"`. */
type Shortcut = string;
/** A command that can have a shortcut: the `exec()` commands plus the link, image and find UIs. */
type ShortcutName = Command | "link" | "image" | "find";
type ShortcutValue = Shortcut | readonly Shortcut[] | null | undefined;
/**
 * Shortcut overrides by command or custom button name: one combination or several.
 * `[]` removes a command's shortcuts; `null` restores the inherited ones. Built-in
 * names autocomplete; other names are for custom buttons.
 */
type ShortcutMap = Partial<Record<ShortcutName, ShortcutValue>> & Record<string, ShortcutValue>;
/** Format a shortcut for the current platform: `⇧⌘X` on macOS, `Ctrl+Shift+X` elsewhere. */
declare function formatShortcut(shortcut: Shortcut): string;
/**
 * Typed access to the `--ve-*` CSS custom properties. CSS stays the source of
 * truth: `vanilia.setup({ theme })` and `editor.setup({ theme })` only write those properties.
 */
/** Theme tokens, camelCased: `accentContrast` is `--ve-accent-contrast`. */
declare const THEME_TOKENS: readonly ["accent", "accentContrast", "accentSoft", "accentRing", "accentBorder", "accentHover", "danger", "dangerSoft", "bg", "surfaceBg", "chromeBg", "popoverBg", "hoverBg", "codeBg", "shadow", "border", "borderStrong", "text", "textMuted", "radius", "radiusSm", "minHeight", "maxHeight", "paddingX", "paddingY", "fontSize", "lineHeight", "fontSans", "fontMono", "highlightBg", "highlightActiveBg", "highlightActiveText", "iconSize", "iconSizeSm", "iconStroke", "h1Size", "h2Size", "h3Size", "h1Weight", "h2Weight", "h3Weight", "blockGap", "listIndent", "itemGap", "linkColor"];
/** Name of a theme token. */
type ThemeToken = (typeof THEME_TOKENS)[number];
/** Token values (any CSS value). `null` or `""` removes an override. */
type ThemeTokens = Partial<Record<ThemeToken, string | number | null | undefined>>;
/** Color scheme for the `theme` attribute. */
type ColorScheme = "light" | "dark" | "auto";
/** The CSS custom property of a token: `tokenVar("accentSoft")` is `"--ve-accent-soft"`. */
declare function tokenVar(token: ThemeToken): string;
/**
 * Extra tags, attributes and style properties a plugin's content needs. The editor
 * composes the core allowlists with every active plugin's rules; `sanitizeToDOMFragment`
 * uses the core allowlists plus the built-in link and image rules.
 */
interface SanitizeRules {
  /** Extra passive formatting elements to allow, e.g. `["KBD"]`. */
  tags?: readonly string[];
  /** Extra `data-ve-content-*` attributes by tag, e.g. `{ SPAN: ["data-ve-content-note"] }`. */
  attributes?: Readonly<Record<string, readonly string[]>>;
  /** Extra supported text layout properties, e.g. `["text-wrap"]`. */
  styles?: readonly string[];
}
/** Whether a URL is safe to keep in an `href` (`"link"`) or `src` (`"image"`). */
declare function isSafeUrl(url: unknown, kind?: "link" | "image"): boolean;
/**
 * Clean HTML the way `getHTML()` does: `<b>` and `<i>` become `<strong>` and `<em>`, and
 * editor-only attributes are removed.
 */
declare function normalizeExportHTML(rawHtml: string): string;
/** Indent HTML for display, as `getFormattedHTML()` does. */
declare function formatHTML(html: string): string;
type ImageAlign = "left" | "center" | "right";
/** Uploads an image file and resolves to its public URL. */
type UploadHandler = (file: File) => Promise<string>;
interface ImageResizeOptions {
  squire: Squire;
  /** The editable element containing the images. */
  surface: HTMLElement;
  /** Where the selection box is mounted. */
  overlayHost: HTMLElement;
  /** The editor's main toolbar; its align buttons keep the image selected. */
  editorToolbar?: HTMLElement | null;
  onChange?: () => void;
  onSelectChange?: (img: HTMLImageElement | null) => void;
  getUploadHandler?: () => UploadHandler | null | undefined;
  onStatus?: (message: string) => void;
  renderIcon?: IconRenderer;
  /** Label lookup (defaults to English). */
  t?: Translate;
  /** Whether image selection and mutations are allowed (defaults to `true`). */
  isEditable?: () => boolean;
  /** Whether pasting or dropping image files is allowed (defaults to `true`). */
  canInsertImages?: () => boolean;
  /** Run an internal DOM/focus update without triggering an external blur/change. */
  withInternalFocus?: <T>(fn: () => T) => T;
}
interface ImageResizeExtension {
  name: "imageResize";
  selectImage(img: HTMLImageElement): void;
  deselect(): void;
  applyAlignment(align: ImageAlign): void;
  applyWidth(width: string): void;
  getAlignment(): ImageAlign | null;
  insertImageFile(file: File): Promise<HTMLImageElement | null>;
  insertImageUrl(url: string, alt?: string): HTMLImageElement | null;
  getSelectedImage(): HTMLImageElement | null;
  destroy(): void;
}
/** Image resize handles, alignment, alt text and uploads, for a bare Squire instance. Returns `{ insertImageUrl, selectImage, destroy, ... }`. */
declare function createImageResizeExtension({ squire, surface, overlayHost, editorToolbar, onChange, onSelectChange, getUploadHandler, onStatus, renderIcon, t, isEditable, canInsertImages, withInternalFocus }: ImageResizeOptions): ImageResizeExtension;
/**
 * Public methods returned by `editor.getPlugin("image")`.
 * @pluginApi image
 */
interface ImagePluginApi {
  /** Insert an image by URL at the cursor. */
  insertImage(url: string, alt?: string): HTMLImageElement | null;
  /** Upload or inline a file, then insert it. */
  insertImageFile(file: File): Promise<HTMLImageElement | null>;
  /** Open the image insertion popover. */
  openPopover(): void;
  /** Close the image insertion popover. */
  closePopover(): void;
  /** Select an image for editing. */
  selectImage(img: HTMLImageElement): void;
  /** Clear the image selection. */
  deselect(): void;
  /** Get the selected image, or `null`. */
  getSelectedImage(): HTMLImageElement | null;
  /** Set the selected image's alignment. */
  setAlignment(align: ImageAlign): void;
  /** Get the selected image's alignment, or `null` if none is selected. */
  getAlignment(): ImageAlign | null;
  /** Set the selected image's width. */
  setWidth(width: string): void;
  /** Set an upload handler that takes priority over `editor.onImageUpload` and `upload-url`. */
  setUpload(handler: UploadHandler): void;
  /** Remove the plugin's upload override. */
  unsetUpload(): void;
  /** Get the effective upload handler, or `null` when files are inlined. */
  getUpload(): UploadHandler | null;
}
/**
 * Public methods returned by `editor.getPlugin("link")`.
 * @pluginApi link
 */
interface LinkPluginApi {
  /** Open the link editor at the selection. */
  openPopover(): void;
  /** Close the link editor. */
  closePopover(): void;
  /** Create or update a link at the selection. */
  makeLink(url: string): void;
  /** Remove the link formatting at the selection. */
  removeLink(): void;
  /** Get the link at the selection, or `null`. */
  getSelectedLink(): HTMLAnchorElement | null;
}
/**
 * Public methods returned by `editor.getPlugin("find")`.
 * @pluginApi find
 */
interface FindPluginApi {
  /** Open the Find & Replace bar. */
  open(): void;
  /** Close the Find & Replace bar. */
  close(): void;
  /** Open or close the Find & Replace bar. */
  toggle(): void;
}
/**
 * Public methods returned by `editor.getPlugin("bubbleMenu")`.
 * @pluginApi bubbleMenu
 */
interface BubbleMenuPluginApi {
  /** Override the menu layout until `unsetItems()` is called. */
  setItems(items: readonly ToolbarItem[]): void;
  /** Restore the layout from `editor.bubbleMenu`. */
  unsetItems(): void;
  /** Read the current menu layout. */
  getItems(): ToolbarItem[];
  /** Hide the menu. */
  hide(): void;
  /** Refresh the menu for the current selection. */
  update(): void;
}
/**
 * Public methods returned by `editor.getPlugin("mobileFullscreen")`.
 * @pluginApi mobileFullscreen
 */
interface MobileFullscreenPluginApi {
  /** Open the fullscreen editor when available. */
  open(): void;
  /** Close the fullscreen editor. */
  close(): void;
  /** Return whether the fullscreen editor is open. */
  isOpen(): boolean;
}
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
/** A command contributed by a plugin, callable via `editor.exec()` and keyboard shortcuts. */
interface PluginCommand {
  /** Whether the command still runs while the editor is readonly (e.g. `find`). */
  allowReadOnly?: boolean;
  run(editor: VaniliaEditorElement, arg?: string): void;
  isActive?(editor: VaniliaEditorElement): boolean;
  isEnabled?(editor: VaniliaEditorElement): boolean;
  /** Run instead of `run()` when triggered from a keyboard shortcut. */
  onShortcut?(editor: VaniliaEditorElement): void;
}
/** Context passed to a plugin's `setup(ctx)` when it mounts on an editor. */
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
  /** Aborted when the plugin unmounts. Pass it to event listeners to clean them up. */
  readonly signal: AbortSignal;
  /** Sanitize HTML with this editor's active plugin rules. */
  sanitizeHTML(html: string): DocumentFragment;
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
  /** Extra HTML tags, attributes or styles allowed by the sanitizer. */
  sanitize?: SanitizeRules;
  /** Called when the plugin mounts on an editor. */
  setup?(ctx: PluginContext): PluginSetupResult<Api>;
}
/**
 * Register a plugin globally for every `<vanilia-editor>` on the page. A plugin is enabled
 * through `setup({ plugins })`, the `plugins` attribute, or `defaultEnabled`. Registering a
 * plugin with the same `name` as a built-in replaces it globally.
 */
declare function definePlugin<Api = unknown>(plugin: VaniliaPlugin<Api>): void;
/**
 * Unregister a globally defined plugin. If it replaced a built-in plugin, the built-in
 * default is restored.
 */
declare function undefinePlugin(name: string): void;
/** Names of all registered plugins (built-in and globally defined). */
declare function getDefinedPlugins(): string[];
/** Per-plugin enable/disable overrides: `true` enables, `false` disables, `null` restores. */
type PluginMap = Record<string, boolean | null | undefined>;
/** Options for `vanilia.setup()` and `editor.setup()`. Every key is optional and merges. */
interface VaniliaSetup {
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
/**
 * Labels, icons, theme tokens, shortcuts, custom buttons and plugins for every editor on the page,
 * including ones already mounted. An editor's own `editor.setup()` wins over it; each call
 * merges. See [Configuration](/docs/setup).
 */
declare function setup(options?: VaniliaSetup): void;
/** Commands accepted by `editor.exec()`: formatting commands plus the link, image and find UIs. */
type EditorCommand = Command | "link" | "image" | "find";
/** A toolbar layout: a string like `"bold italic | link"`, or an array of items. */
type ToolbarLayout = string | readonly ToolbarItem[];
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
 * A rich text editor that works as a form field, built on Squire.
 *
 * @tag vanilia-editor
 *
 * @attr {string} value - Initial HTML and form reset value. Overrides a child `<template>`. Changing it on a mounted editor updates the content only if it still matches the previous default. Use [`editor.value`](/docs/api#prop-value) for live content. See [Usage](/docs/usage#initial-content).
 * @attr {string} placeholder - Text shown while the editor is empty. A nonempty attribute overrides the `placeholder` label from [`setup({ labels })`](/docs/setup#options). See [Labels & translation](/docs/labels).
 * @attr {string} upload-url - Endpoint that receives image uploads as a raw binary `POST` and returns `{ "url": "..." }`. A [JavaScript upload handler](/docs/api#prop-onImageUpload) overrides it. With neither, images are inlined as `data:` URLs. See [Image uploads](/docs/uploads).
 * @attr {"none"} shortcuts - `"none"` disables all Vanilia shortcuts, including custom ones. Omit it to use the configured shortcuts. Use [`setup({ shortcuts })`](/docs/setup#options) to change individual bindings. See [Keyboard shortcuts](/docs/shortcuts).
 * @attr {string} toolbar - Space-separated button names, with `|` between groups. Omit for the default layout or use `none` to hide it. See [Toolbar](/docs/toolbar).
 * @attr {string} bubble-menu - Layout of the menu over selected text, using the toolbar syntax. Omit for the default layout or use `none` to hide it. See [Toolbar](/docs/toolbar#bubble-menu).
 * @attr {"light" | "dark" | "auto"} theme
 * @attr {boolean} mobile-fullscreen - Opt in to fullscreen editing on touch screens narrower than 640px. Plugin settings can override it. See [Mobile editing](/docs/mobile#configuration).
 * @attr {string} plugins - Space-separated plugin names. Prefix a name with `-` to disable it; `none` disables all except explicitly enabled names. Overrides [`setup({ plugins })`](/docs/setup#options). See [Plugins](/docs/plugins).
 * @attr {string} form - ID of the associated form, if it is not the closest ancestor form. [`editor.form`](/docs/api#prop-form) reads the associated form. See [Forms](/docs/forms#submitting).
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
declare class VaniliaEditorElement extends BaseHTMLElement {
  #private;
  /** @internal */
  static formAssociated: boolean;
  static observedAttributes: string[];
  constructor();
  /** Upload hook, `async (file) => url`. Wins over [`upload-url`](/docs/attributes#attr-upload-url); the [image plugin's override](/docs/api#plugin-image-setUpload) wins over both. See [Image uploads](/docs/uploads). */
  get onImageUpload(): UploadHandler | null;
  set onImageUpload(fn: UploadHandler | null);
  /** Live content as HTML. Writing the current value again keeps the caret in place. The [`value` attribute](/docs/attributes#attr-value) sets the initial and reset content. See [Usage](/docs/usage#reading). */
  get value(): string;
  set value(html: string | null | undefined);
  /**
   * The toolbar layout. Reads back the items in use, with `"|"` between groups. Set a layout string or array, `"none"` to hide it, or `null` for the default. See [Toolbar](/docs/toolbar).
   * @attr toolbar
   * @reflect
   */
  get toolbar(): ToolbarItem[];
  set toolbar(layout: ToolbarLayout | null | undefined);
  /**
   * The layout of the menu over selected text. Same values as `toolbar`; `"none"` turns it off. See [Toolbar](/docs/toolbar#bubble-menu).
   * @attr bubble-menu
   * @reflect
   */
  get bubbleMenu(): ToolbarItem[];
  set bubbleMenu(layout: ToolbarLayout | null | undefined);
  /**
   * `"light"` or `"dark"` pins the color scheme; `"auto"` follows the page's `color-scheme`. See [Styling & themes](/docs/styling#dark-mode).
   * @attr theme
   * @reflect
   * @default "auto"
   */
  get theme(): ColorScheme;
  set theme(scheme: ColorScheme | null | undefined);
  /**
   * The underlying [Squire](https://github.com/fastmail/Squire#api) instance, for anything the API doesn't cover. `null` until the editor is connected.
   * @squire
   */
  get squire(): Squire | null;
  /** The associated form, or `null`. Use the [`form` attribute](/docs/attributes#attr-form) to associate the editor by form ID. See [Forms](/docs/forms#submitting). */
  get form(): HTMLFormElement | null;
  /**
   * Form field name. See [Forms](/docs/forms#submitting).
   * @attr name
   * @reflect
   */
  get name(): string;
  set name(value: string);
  /**
   * Turns editing off and leaves the editor out of form submission. See [Forms](/docs/forms#disabled-reset).
   * @attr disabled
   * @reflect
   * @default false
   */
  get disabled(): boolean;
  set disabled(value: boolean);
  /**
   * Fails form validation while the editor has no text or image. See [Forms](/docs/forms#validation).
   * @attr required
   * @reflect
   * @default false
   */
  get required(): boolean;
  set required(value: boolean);
  /**
   * Turns editing off but keeps the editor focusable, selectable and in form submission. See [Forms](/docs/forms#disabled-reset).
   * @attr readonly
   * @reflect
   * @default false
   */
  get readOnly(): boolean;
  set readOnly(value: boolean);
  /** The form control type, `"vanilia-editor"`. */
  get type(): string;
  /** The `<label>` elements of the editor. */
  get labels(): NodeList;
  /** Whether the editor takes part in form validation. */
  get willValidate(): boolean;
  /** The validity state, like a native field's. */
  get validity(): ValidityState;
  /** The message shown when the editor is invalid. */
  get validationMessage(): string;
  /** Mark the editor invalid with a message, or valid again with `""`. */
  setCustomValidity(message: string): void;
  /** Whether the editor is valid. Fires `invalid` when it isn't. */
  checkValidity(): boolean;
  /** Like `checkValidity()`, and shows the message to the user. */
  reportValidity(): boolean;
  /** @internal */
  connectedCallback(): void;
  /** @internal */
  disconnectedCallback(): void;
  /** @internal */
  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void;
  /** @internal */
  formDisabledCallback(disabled: boolean): void;
  /** @internal */
  formResetCallback(): void;
  /** @internal */
  formStateRestoreCallback(state: unknown): void;
  /** The content as clean HTML, `""` when empty. */
  getHTML(): string;
  /** The content as HTML, indented for display. */
  getFormattedHTML(): string;
  /** The content as plain text. */
  getText(): string;
  /** Replace the content. `silent: true` skips the `input` event. */
  setHTML(html: string, { silent }?: {
    silent?: boolean;
  }): void;
  /** Run a [command](/docs/commands), or the custom button of that name. `arg` is the URL for `makeLink`. */
  exec(command: EditorCommand | (string & {}), arg?: string): void;
  /** Whether a format is active at the selection. `"heading"` takes an optional `{ level: 2 }`. */
  isActive(name: FormatName, attrs?: {
    level?: HeadingLevel;
  }): boolean;
  /** Labels, icons, theme tokens, shortcuts, custom buttons and plugins for this editor. Same options as `vanilia.setup()`, and they win over it; each call merges. See [Configuration](/docs/setup). */
  setup(options?: VaniliaSetup): void;
  /** The shortcuts in effect, by command or button name: `{ bold: ["Mod+B"], ... }`. See [Keyboard shortcuts](/docs/shortcuts). */
  getShortcuts(): Record<string, Shortcut[]>;
  /**
   * Insert an image at the cursor. Returns the `<img>`, or `null` for an unsafe URL.
   * @squire
   */
  insertImage(url: string, alt?: string): HTMLImageElement | null;
  /**
   * Insert HTML at the cursor, replacing the selection. Sanitized like pasted content.
   * @squire
   */
  insertHTML(html: string): void;
  /**
   * Insert plain text at the cursor, replacing the selection.
   * @squire
   */
  insertText(text: string): void;
  /**
   * The selected text, `""` when nothing is selected.
   * @squire
   */
  getSelectedText(): string;
  /**
   * Focus the editing area.
   * @squire
   */
  focus(options?: FocusOptions): void;
  /**
   * The live public API of an active plugin by name, e.g. `editor.getPlugin("image").setUpload(...)`.
   * `undefined` when the plugin is not active. Third-party plugins type their API by augmenting
   * `VaniliaPluginMap`.
   */
  getPlugin<K extends string>(name: K): (K extends keyof VaniliaPluginMap ? VaniliaPluginMap[K] : unknown) | undefined;
  /** Names of the plugins currently active on this editor. */
  getPlugins(): string[];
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
/** Names of the built-in toolbar buttons. Each runs the command of the same name. */
type BuiltinButtonName = "bold" | "italic" | "underline" | "strike" | "code" | "paragraph" | "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "blockquote" | "hr" | "alignLeft" | "alignCenter" | "alignRight" | "link" | "image" | "find" | "clearFormatting" | "undo" | "redo";
/** One toolbar entry: a button name, or `"|"` for a separator between groups. */
type ToolbarItem = BuiltinButtonName | "|" | (string & {});
/**
 * A custom toolbar button, set under its name in `setup({ buttons })`. Use the name in
 * `toolbar` / `bubble-menu` layouts and with `editor.exec(name)`.
 */
interface ToolbarButton {
  /** Tooltip and accessible name. */
  label: string;
  /**
   * Icon: the name of a built-in icon or one set with `setup({ icons })`,
   * or trusted markup (anything containing `<`, e.g. an inline `<svg>`).
   */
  icon?: string;
  /** Visible text, shown after the icon (or alone when there is no icon). */
  text?: string;
  /**
   * Default keyboard shortcut(s), e.g. `"Mod+Shift+S"` (`Mod` is ⌘ on macOS, Ctrl elsewhere).
   * Shown in the tooltip; `setup({ shortcuts })` can override it by name.
   */
  shortcut?: string | readonly string[];
  /** Runs on click and on `editor.exec(name)`. */
  run(editor: VaniliaEditorElement): void;
  /** Pressed state, re-checked whenever the selection or content changes. */
  isActive?(editor: VaniliaEditorElement): boolean;
  /** Return `false` to disable the button (re-checked like `isActive`). */
  isEnabled?(editor: VaniliaEditorElement): boolean;
}
/** Custom buttons by name. `null` removes a button set at the same level. */
type ButtonMap = Record<string, ToolbarButton | null | undefined>;
interface BubbleMenuOptions {
  squire: Squire;
  /** The editable element the selection must be inside. */
  surface: HTMLElement;
  /** Where the menu and its anchor are mounted. */
  overlayHost: HTMLElement;
  /** The editor's main toolbar; the bubble menu flips below line 1 rather than covering it. */
  editorToolbar?: HTMLElement | null;
  onCommand?: () => void;
  onOpenLink?: () => void;
  isImageSelected?: () => boolean;
  renderIcon?: IconRenderer;
  /** Accessible name of the menu. */
  label?: string;
  /**
   * The menu's buttons as markup (`<button data-cmd="...">`). An empty string disables
   * the menu. Defaults to bold, italic, underline, strike, code and link.
   */
  renderButtons?: () => string;
  /** Run a button's command. Defaults to the built-in formatting commands. */
  runCommand?: (name: string) => void;
  /** Update the buttons' pressed / disabled state. Defaults to the built-in formats. */
  syncButtons?: (menu: HTMLElement) => void;
}
interface BubbleMenuExtension {
  name: "bubbleMenu";
  hide(): void;
  update(): void;
  /** Re-render the buttons (after a layout, label or icon change). */
  refresh(): void;
  destroy(): void;
}
/** The selection menu, for a bare Squire instance: a popover anchored to the selected text. Returns `{ refresh, destroy, ... }`. */
declare function createBubbleMenuExtension({ squire, surface, overlayHost, editorToolbar, onCommand, onOpenLink, isImageSelected, renderIcon, label, renderButtons, runCommand, syncButtons }: BubbleMenuOptions): BubbleMenuExtension;
interface FindReplaceOptions {
  /** The editable element to search in. */
  surface: HTMLElement;
  /** Where the find bar is mounted. */
  barSlot: HTMLElement;
  squire: Squire;
  onChange?: () => void;
  renderIcon?: IconRenderer;
  /** Label lookup (defaults to English). */
  t?: Translate;
  /** Whether replace mutations are allowed (defaults to `true`). */
  isEditable?: () => boolean;
  /** Run an internal focus/DOM update without triggering an external blur/change. */
  withInternalFocus?: <T>(fn: () => T) => T;
}
interface FindReplaceExtension {
  name: "findReplace";
  open(): void;
  close(): void;
  toggle(): void;
  syncEditable(): void;
  /** Re-apply labels and the match count after a label change. */
  refresh(): void;
  destroy(): void;
}
/** Find & replace with CSS highlights, for a bare Squire instance. Returns `{ open, close, toggle, destroy, ... }`. */
declare function createFindReplaceExtension({ surface, barSlot, squire, onChange, renderIcon, t, isEditable, withInternalFocus }: FindReplaceOptions): FindReplaceExtension;
declare const vanilia: Readonly<{
  setup: typeof setup;
  /**
   * Register a plugin globally for every `<vanilia-editor>` on the page. Enable it with
   * `setup({ plugins })` or the `plugins` attribute. See [Plugins](/docs/plugins).
   */
  definePlugin: typeof definePlugin;
  /** Unregister a globally defined plugin. */
  undefinePlugin: typeof undefinePlugin;
  /** Names of all registered plugins (built-in and defined). */
  getDefinedPlugins: typeof getDefinedPlugins;
  /** The element class, for `instanceof` checks and subclassing. */
  VaniliaEditorElement: typeof VaniliaEditorElement;
  /** The built-in defaults. */
  defaults: Readonly<{
    labels: Readonly<{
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
    shortcuts: Readonly<Record<string, readonly string[]>>;
    toolbar: readonly ToolbarItem[];
    bubbleMenu: readonly ToolbarItem[];
  }>;
  /** Names of the built-in labels, icons, toolbar buttons and theme tokens. */
  names: Readonly<{
    labels: readonly ("alignCenter" | "alignLeft" | "alignRight" | "altButton" | "altInputPlaceholder" | "altText" | "altTextPlaceholder" | "apply" | "blockquote" | "bold" | "bubbleMenu" | "bulletList" | "cancel" | "chooseImageFile" | "clearFormatting" | "close" | "code" | "deleteImage" | "done" | "edit" | "editAlt" | "editor" | "find" | "findLabel" | "findPlaceholder" | "h1" | "h2" | "h3" | "hr" | "image" | "imageAlignment" | "imageCount" | "imageOptions" | "imageSize" | "imageUrl" | "imageUrlPlaceholder" | "imageWidth" | "insert" | "italic" | "link" | "linkUrl" | "linkUrlPlaceholder" | "matchCount" | "nextMatch" | "orPasteUrl" | "orderedList" | "paragraph" | "placeholder" | "previousMatch" | "redo" | "removeLink" | "replace" | "replaceAll" | "replaceLabel" | "replacePlaceholder" | "resizeImage" | "saveAlt" | "strike" | "toolbar" | "underline" | "undo" | "uploadFailed" | "uploading" | "valueMissing" | "widthPreset" | "wordCount")[];
    icons: readonly IconName[];
    buttons: readonly BuiltinButtonName[];
    themeTokens: readonly ["accent", "accentContrast", "accentSoft", "accentRing", "accentBorder", "accentHover", "danger", "dangerSoft", "bg", "surfaceBg", "chromeBg", "popoverBg", "hoverBg", "codeBg", "shadow", "border", "borderStrong", "text", "textMuted", "radius", "radiusSm", "minHeight", "maxHeight", "paddingX", "paddingY", "fontSize", "lineHeight", "fontSans", "fontMono", "highlightBg", "highlightActiveBg", "highlightActiveText", "iconSize", "iconSizeSm", "iconStroke", "h1Size", "h2Size", "h3Size", "h1Weight", "h2Weight", "h3Weight", "blockGap", "listIndent", "itemGap", "linkColor"];
  }>;
  icon: typeof icon;
  createTranslator: typeof createTranslator;
  formatShortcut: typeof formatShortcut;
  tokenVar: typeof tokenVar;
  formatHTML: typeof formatHTML;
  isSafeUrl: typeof isSafeUrl;
  sanitizeToDOMFragment: (html: string, editor?: Squire) => DocumentFragment;
  normalizeExportHTML: typeof normalizeExportHTML;
  createImageResizeExtension: typeof createImageResizeExtension;
  createBubbleMenuExtension: typeof createBubbleMenuExtension;
  createFindReplaceExtension: typeof createFindReplaceExtension;
}>;
export { type BuiltinButtonName, type ButtonMap, type ColorScheme, type EditorActiveState, type EditorCommand, type FormatName, type HeadingLevel, type IconMap, type IconName, type IconRenderer, type ImageAlign, type Label, type LabelMap, type LabelName, type LabelVars, type PluginCommand, type PluginContext, type PluginMap, type PluginSetupResult, type SanitizeRules, type Shortcut, type ShortcutMap, type ShortcutName, type ThemeToken, type ThemeTokens, type ToolbarButton, type ToolbarItem, type ToolbarLayout, type Translate, type UploadHandler, type VaniliaEditorDetail, type VaniliaEditorElement, type VaniliaPlugin, type VaniliaPluginMap, type VaniliaSetup, vanilia as default };