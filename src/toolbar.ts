/**
 * Toolbar layout and buttons: core formatting buttons, plugin buttons, custom buttons
 * registered with `defineButton()` / `editor.addButton()`, and the `toolbar` layout syntax
 * (`"bold italic | h2 h3 | link"`).
 */
import type { IconName } from "./icons.js";
import type { LabelName } from "./labels.js";
import type { VaniliaEditorElement } from "./vanilia-editor.js";

/** Names of the built-in toolbar buttons (core + default built-in plugins). */
export type BuiltinButtonName =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "code"
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "hr"
  | "alignLeft"
  | "alignCenter"
  | "alignRight"
  | "link"
  | "image"
  | "clearFormatting"
  | "undo"
  | "redo"
  | "find";

/** One toolbar entry: a button name, or `"|"` for a separator between groups. */
// `string & {}` keeps editor autocompletion for the built-in names while allowing custom ones
// oxlint-disable-next-line typescript/ban-types
export type ToolbarItem = BuiltinButtonName | "|" | (string & {});

/** A toolbar button (custom or plugin-contributed). */
export interface ToolbarButton {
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

interface CoreButtonDef {
  icon: IconName;
  label: LabelName;
}

/** Core formatting buttons built into the editor (always available). */
export const CORE_BUTTONS: Readonly<Record<string, CoreButtonDef>> = Object.freeze({
  bold: { icon: "bold", label: "bold" },
  italic: { icon: "italic", label: "italic" },
  underline: { icon: "underline", label: "underline" },
  strike: { icon: "strike", label: "strike" },
  code: { icon: "code", label: "code" },
  paragraph: { icon: "paragraph", label: "paragraph" },
  h1: { icon: "h1", label: "h1" },
  h2: { icon: "h2", label: "h2" },
  h3: { icon: "h3", label: "h3" },
  bulletList: { icon: "bulletList", label: "bulletList" },
  orderedList: { icon: "orderedList", label: "orderedList" },
  blockquote: { icon: "quote", label: "blockquote" },
  hr: { icon: "hr", label: "hr" },
  alignLeft: { icon: "alignLeft", label: "alignLeft" },
  alignCenter: { icon: "alignCenter", label: "alignCenter" },
  alignRight: { icon: "alignRight", label: "alignRight" },
  clearFormatting: { icon: "clear", label: "clearFormatting" },
  undo: { icon: "undo", label: "undo" },
  redo: { icon: "redo", label: "redo" },
});

/** Names of all built-in toolbar buttons (core + default built-in plugins). */
export const BUTTON_NAMES: readonly BuiltinButtonName[] = Object.freeze([
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "paragraph",
  "h1",
  "h2",
  "h3",
  "bulletList",
  "orderedList",
  "blockquote",
  "hr",
  "alignLeft",
  "alignCenter",
  "alignRight",
  "link",
  "image",
  "clearFormatting",
  "undo",
  "redo",
  "find",
]);

/** Core commands without a toolbar button (they run with `exec()` and shortcuts). */
export const CORE_BUTTONLESS_COMMANDS: readonly string[] = Object.freeze([
  "subscript",
  "superscript",
  "indent",
  "outdent",
]);

/** The default toolbar layout. Plugin buttons (`link`, `image`, `find`) appear when their plugin is active. */
export const DEFAULT_TOOLBAR: readonly ToolbarItem[] = Object.freeze(
  parseItems(
    "bold italic underline strike code | paragraph h1 h2 h3 | bulletList orderedList blockquote hr | alignLeft alignCenter alignRight | link image clearFormatting | undo redo find",
  ),
);

/** The default selection (bubble) menu layout. */
export const DEFAULT_BUBBLE_MENU: readonly ToolbarItem[] = Object.freeze(
  parseItems("bold italic underline strike code | link"),
);

/** Split a layout string (`"bold italic | link"`, commas allowed) into items. */
export function parseItems(layout: string): ToolbarItem[] {
  return layout
    .replace(/\|/g, " | ")
    .split(/[\s,]+/)
    .filter(Boolean);
}

/** Normalize a toolbar attribute string into items. `null` means the default layout. */
export function parseLayoutAttribute(attr: string | null): ToolbarItem[] | null {
  if (attr == null) return null;
  const trimmed = attr.trim();
  if (trimmed === "" || trimmed === "default") return null;
  if (trimmed === "none") return [];
  return parseItems(trimmed);
}

const globalButtons = new Map<string, ToolbarButton>();
const buttonListeners = new Set<() => void>();

/**
 * Register a custom button for every <vanilia-editor> on the page. Editors with
 * the default layout show it in a group at the end of the toolbar; editors with a
 * custom `toolbar` layout show it where its name appears.
 */
export function defineButton(button: ToolbarButton): void {
  globalButtons.set(validateButton(button).name, button);
  for (const listener of buttonListeners) listener();
}

/** Remove a button registered with `defineButton()`. */
export function undefineButton(name: string): void {
  if (globalButtons.delete(name)) {
    for (const listener of buttonListeners) listener();
  }
}

/** Buttons registered globally with `defineButton()`. */
export function getDefinedButtons(): ToolbarButton[] {
  return [...globalButtons.values()];
}

/** Internal read-only map of global custom buttons. */
export function getDefinedButtonMap(): ReadonlyMap<string, ToolbarButton> {
  return globalButtons;
}

/** Subscribe to `defineButton()` / `undefineButton()`; returns an unsubscribe function. */
export function onButtonsChange(listener: () => void): () => void {
  buttonListeners.add(listener);
  return () => {
    buttonListeners.delete(listener);
  };
}

export function validateButton(button: ToolbarButton, allowBuiltins = false): ToolbarButton {
  if (!button || typeof button.name !== "string" || !/^[\w-]+$/.test(button.name)) {
    throw new TypeError("Toolbar button needs a name made of letters, digits, _ or -");
  }
  if (
    !allowBuiltins &&
    (button.name in CORE_BUTTONS || CORE_BUTTONLESS_COMMANDS.includes(button.name))
  ) {
    throw new TypeError(`"${button.name}" is a built-in core command`);
  }
  if (typeof button.run !== "function") {
    throw new TypeError(`Toolbar button "${button.name}" needs a run() function`);
  }
  return button;
}
