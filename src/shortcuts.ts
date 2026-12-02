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
export type Shortcut = string;

/**
 * Shortcut bindings by command or button name: one combination or several.
 * Use `disableShortcuts()` to unbind commands and `unsetShortcuts()` to restore defaults.
 */
export type ShortcutMap = Record<string, Shortcut | readonly Shortcut[]>;

/** Core formatting shortcuts (always available regardless of active plugins). */
export const CORE_SHORTCUTS: Readonly<Record<string, readonly Shortcut[]>> = Object.freeze({
  bold: ["Mod+B"],
  italic: ["Mod+I"],
  underline: ["Mod+U"],
  strike: ["Mod+Shift+X", "Mod+Shift+7"],
  code: ["Mod+D"],
  subscript: ["Mod+Shift+5"],
  superscript: ["Mod+Shift+6"],
  bulletList: ["Mod+Shift+8"],
  orderedList: ["Mod+Shift+9"],
  outdent: ["Mod+["],
  indent: ["Mod+]"],
  undo: ["Mod+Z"],
  redo: ["Mod+Shift+Z", "Mod+Y"],
});

/** All built-in default shortcuts (core + default built-in plugins). */
export const DEFAULT_SHORTCUTS: Readonly<Record<string, readonly Shortcut[]>> = Object.freeze({
  ...CORE_SHORTCUTS,
  link: ["Mod+K"],
  find: ["Mod+F"],
});

const globalShortcuts = new Map<string, Shortcut[]>();
let globalDisabledAll = false;
const shortcutListeners = new Set<() => void>();

/** Write shortcut combinations into `target`. */
export function mergeShortcuts(target: Map<string, Shortcut[]>, map: ShortcutMap): void {
  const entries: [string, Shortcut[]][] = [];
  for (const [name, value] of Object.entries(map)) {
    if (
      typeof value !== "string" &&
      (!Array.isArray(value) || !value.every((key) => typeof key === "string"))
    ) {
      throw new TypeError(
        "Shortcuts must be strings or arrays of strings. Use disableShortcuts() or unsetShortcuts() to remove or reset.",
      );
    }
    const keys = (typeof value === "string" ? [value] : [...value]).filter(Boolean);
    if (!keys.length) {
      throw new TypeError(
        `Shortcut for "${name}" cannot be empty. Use disableShortcuts("${name}") to disable it.`,
      );
    }
    entries.push([name, keys]);
  }
  for (const [name, keys] of entries) target.set(name, keys);
}

function notifyShortcutListeners(): void {
  for (const listener of shortcutListeners) listener();
}

/**
 * Override shortcuts for every <vanilia-editor> on the page (mounted editors update).
 *
 *   setShortcuts({ bold: "Mod+Shift+B", h2: "Mod+Alt+2" });
 */
export function setShortcuts(map: ShortcutMap): void {
  mergeShortcuts(globalShortcuts, map);
  notifyShortcutListeners();
}

/**
 * Disable named shortcuts for every editor on the page, or disable all shortcuts
 * when called without names.
 */
export function disableShortcuts(...commands: string[]): void {
  if (commands.length) {
    for (const name of commands) globalShortcuts.set(name, []);
  } else {
    globalDisabledAll = true;
  }
  notifyShortcutListeners();
}

/** Restore named global shortcut overrides, or all global overrides when called without names. */
export function unsetShortcuts(...commands: string[]): void {
  if (commands.length) {
    for (const name of commands) globalShortcuts.delete(name);
  } else {
    globalShortcuts.clear();
    globalDisabledAll = false;
  }
  notifyShortcutListeners();
}

/** Global shortcuts in effect (defaults merged with global overrides). */
export function getShortcuts(): Record<string, Shortcut[]> {
  if (globalDisabledAll) return {};
  const result = new Map<string, Shortcut[]>();
  for (const [name, keys] of Object.entries(DEFAULT_SHORTCUTS)) result.set(name, [...keys]);
  for (const [name, keys] of globalShortcuts) {
    if (keys.length) result.set(name, [...keys]);
    else result.delete(name);
  }
  return Object.fromEntries(result);
}

/** Global overrides set with `setShortcuts()` / `disableShortcuts()`. */
export function getGlobalShortcuts(): ReadonlyMap<string, readonly Shortcut[]> {
  return globalShortcuts;
}

/** Whether global `disableShortcuts()` disabled all shortcuts. */
export function areGlobalShortcutsDisabled(): boolean {
  return globalDisabledAll;
}

/** Subscribe to global shortcut changes; returns an unsubscribe function. */
export function onShortcutsChange(listener: () => void): () => void {
  shortcutListeners.add(listener);
  return () => {
    shortcutListeners.delete(listener);
  };
}

const IS_MAC =
  typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || "");

const MODIFIER_ORDER = ["Alt", "Ctrl", "Meta", "Shift"];

/** Split `"Mod+Shift+X"` into platform modifiers and the key. `+` alone is a valid key. */
function parse(shortcut: Shortcut): { mods: Set<string>; key: string } {
  const parts = shortcut.trim().split(/\+(?!$)/);
  const key = parts.pop() ?? "";
  const mods = new Set(
    parts.map((p) => {
      const m = p.trim();
      if (m === "Mod") return IS_MAC ? "Meta" : "Ctrl";
      if (m === "Cmd" || m === "Command") return "Meta";
      if (m === "Control") return "Ctrl";
      if (m === "Option") return "Alt";
      return m;
    }),
  );
  return { mods, key };
}

/**
 * Squire key-handler names for a shortcut, e.g. `["Ctrl-Shift-x", "Ctrl-Shift-X"]`:
 * modifiers in Squire's order, and both letter cases (Shift may or may not upper-case it).
 */
export function squireKeys(shortcut: Shortcut): string[] {
  const { mods, key } = parse(shortcut);
  const prefix = MODIFIER_ORDER.filter((m) => mods.has(m))
    .map((m) => `${m}-`)
    .join("");
  const variants = key.length === 1 ? [key.toLowerCase(), key.toUpperCase()] : [key];
  return [...new Set(variants)].map((k) => prefix + k);
}

/** Format a shortcut for the current platform: `⇧⌘X` on macOS, `Ctrl+Shift+X` elsewhere. */
export function formatShortcut(shortcut: Shortcut): string {
  const { mods, key } = parse(shortcut);
  const label = key.length === 1 ? key.toUpperCase() : key;
  if (IS_MAC) {
    const symbols: Record<string, string> = { Ctrl: "⌃", Alt: "⌥", Shift: "⇧", Meta: "⌘" };
    return ["Ctrl", "Alt", "Shift", "Meta"]
      .filter((m) => mods.has(m))
      .map((m) => symbols[m])
      .join("")
      .concat(label);
  }
  // Conventional display order on Windows and Linux: Ctrl+Alt+Shift+key
  return [...["Ctrl", "Meta", "Alt", "Shift"].filter((m) => mods.has(m)), label].join("+");
}

/** `aria-keyshortcuts` value for a shortcut, e.g. `"Control+Shift+X"`. */
export function ariaShortcut(shortcut: Shortcut): string {
  const { mods, key } = parse(shortcut);
  const names: Record<string, string> = {
    Ctrl: "Control",
    Meta: "Meta",
    Alt: "Alt",
    Shift: "Shift",
  };
  const label = key.length === 1 ? key.toUpperCase() : key;
  return [...MODIFIER_ORDER.filter((m) => mods.has(m)).map((m) => names[m]), label].join("+");
}

/**
 * Squire's own default key handlers that a removed or remapped shortcut must not fall back
 * to. Keys the browser would also format natively (bold, italic, underline, undo, redo) are
 * blocked; the others fall through to the browser (e.g. Ctrl+F opens the browser's find).
 */
export const SQUIRE_DEFAULT_KEYS: readonly Shortcut[] = Object.freeze(
  Object.values(DEFAULT_SHORTCUTS).flat(),
);

/** Keys whose browser default would edit the content itself. */
export const NATIVE_EDITING_KEYS: ReadonlySet<string> = new Set(
  ["Mod+B", "Mod+I", "Mod+U", "Mod+Z", "Mod+Y", "Mod+Shift+Z"].flatMap(squireKeys),
);
