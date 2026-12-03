/**
 * Toolbar layout and buttons: the built-in buttons, custom buttons set with
 * `vanilia.setup({ buttons })` / `editor.setup({ buttons })`, and the `toolbar` /
 * `bubble-menu` layout syntax (`"bold italic | h2 h3 | link"`).
 */
import type { IconName } from "./icons.js";
import type { LabelName } from "./labels.js";
import type { VaniliaEditorElement } from "./vanilia-editor.js";

/** Names of the built-in toolbar buttons. Each runs the command of the same name. */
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
  | "find"
  | "clearFormatting"
  | "undo"
  | "redo";

/** One toolbar entry: a button name, or `"|"` for a separator between groups. */
// `string & {}` keeps editor autocompletion for the built-in names while allowing custom ones
// oxlint-disable-next-line typescript/ban-types
export type ToolbarItem = BuiltinButtonName | "|" | (string & {});

/**
 * A custom toolbar button, set under its name in `setup({ buttons })`. Use the name in
 * `toolbar` / `bubble-menu` layouts and with `editor.exec(name)`.
 */
export interface ToolbarButton {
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

interface BuiltinButton {
  icon: IconName;
  label: LabelName;
}

type PluginButtonName = "link" | "image" | "find";
type CoreButtonName = Exclude<BuiltinButtonName, PluginButtonName>;

export const BUILTIN_BUTTONS: Readonly<Partial<Record<BuiltinButtonName, BuiltinButton>>> =
  Object.freeze({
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

/** Names of all built-in toolbar buttons. */
export const BUTTON_NAMES: readonly BuiltinButtonName[] = Object.freeze([
  ...(Object.keys(BUILTIN_BUTTONS) as CoreButtonName[]),
  "link",
  "image",
  "find",
]);

/** Built-in commands without a button (they run with `exec()` and shortcuts). */
export const BUTTONLESS_COMMANDS: readonly string[] = Object.freeze([
  "subscript",
  "superscript",
  "indent",
  "outdent",
]);

/** The default toolbar layout. */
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

/** Normalize a layout given as a string or an array. `null` means the default layout. */
export function toItems(
  layout: string | readonly ToolbarItem[] | null | undefined,
): ToolbarItem[] | null {
  if (layout == null) return null;
  if (typeof layout === "string") {
    const trimmed = layout.trim();
    if (trimmed === "" || trimmed === "default") return null;
    if (trimmed === "none") return [];
    return parseItems(trimmed);
  }
  return layout.flatMap((item) => parseItems(String(item)));
}

/** Custom buttons by name. `null` removes a button set at the same level. */
export type ButtonMap = Record<string, ToolbarButton | null | undefined>;

/** A custom button with its name. */
export type NamedButton = ToolbarButton & { readonly name: string };

/** A validated button map: buttons to set, or `null` to delete one. */
export type ButtonEntries = [name: string, button: NamedButton | null][];

/** Buttons set with `vanilia.setup()`. */
export const globalButtons = new Map<string, NamedButton>();

/** Validate a button map; throws before anything is written. */
export function parseButtons(map: ButtonMap): ButtonEntries {
  return Object.entries(map).map(([name, button]) => {
    if (!/^[\w-]+$/.test(name)) {
      throw new TypeError("Toolbar button names are made of letters, digits, _ or -");
    }
    if (button == null) return [name, null];
    if (
      BUTTON_NAMES.includes(name as BuiltinButtonName) ||
      BUTTONLESS_COMMANDS.includes(name) ||
      name === "makeLink" ||
      name === "removeLink"
    ) {
      throw new TypeError(`"${name}" is a built-in command`);
    }
    if (typeof button.run !== "function") {
      throw new TypeError(`Toolbar button "${name}" needs a run() function`);
    }
    return [name, { ...button, name }];
  });
}

/** Write validated button entries into `target`. */
export function mergeButtons(target: Map<string, NamedButton>, entries: ButtonEntries): void {
  for (const [name, button] of entries) {
    if (button) target.set(name, button);
    else target.delete(name);
  }
}
