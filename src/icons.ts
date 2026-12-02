/** Name of a built-in icon. */
export type IconName =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "bulletList"
  | "orderedList"
  | "quote"
  | "code"
  | "hr"
  | "link"
  | "unlink"
  | "image"
  | "alignLeft"
  | "alignCenter"
  | "alignRight"
  | "undo"
  | "redo"
  | "clear"
  | "search"
  | "trash"
  | "check"
  | "x"
  | "upload"
  | "moon"
  | "sun"
  | "copy"
  | "text";

const SVG_PATHS: Record<IconName, string> = {
  bold: `<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>`,
  italic: `<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>`,
  underline: `<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>`,
  strike: `<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/>`,
  paragraph: `<path d="M13 4v16"/><path d="M17 4v16"/><path d="M19 4H9.5a4.5 4.5 0 0 0 0 9H13"/>`,
  h1: `<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="m17 12 3-2v8"/>`,
  h2: `<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/>`,
  h3: `<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2"/><path d="M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2"/>`,
  bulletList: `<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>`,
  orderedList: `<path d="M11 5h10"/><path d="M11 12h10"/><path d="M11 19h10"/><path d="M4 4h1v5"/><path d="M4 9h2"/><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/>`,
  quote: `<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>`,
  code: `<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>`,
  hr: `<line x1="3" x2="21" y1="12" y2="12"/>`,
  link: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
  unlink: `<path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="8" x2="8" y1="2" y2="5"/><line x1="2" x2="5" y1="8" y2="8"/><line x1="16" x2="16" y1="19" y2="22"/><line x1="19" x2="22" y1="16" y2="16"/>`,
  image: `<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>`,
  alignLeft: `<line x1="21" x2="3" y1="6" y2="6"/><line x1="15" x2="3" y1="12" y2="12"/><line x1="17" x2="3" y1="18" y2="18"/>`,
  alignCenter: `<line x1="21" x2="3" y1="6" y2="6"/><line x1="17" x2="7" y1="12" y2="12"/><line x1="19" x2="5" y1="18" y2="18"/>`,
  alignRight: `<line x1="21" x2="3" y1="6" y2="6"/><line x1="21" x2="9" y1="12" y2="12"/><line x1="21" x2="7" y1="18" y2="18"/>`,
  undo: `<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>`,
  redo: `<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/>`,
  clear: `<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>`,
  search: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
  trash: `<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>`,
  check: `<path d="M20 6 9 17l-5-5"/>`,
  x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
  upload: `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>`,
  moon: `<path d="M12 3a6.5 6.5 0 1 0 9 9 9 9 0 1 1-9-9"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
  copy: `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
  text: `<path d="M17 6.1H3"/><path d="M21 12.1H3"/><path d="M15.1 18H3"/>`,
};

/**
 * Icon overrides: icon name to trusted markup (inline SVG, icon-font `<i>`, `<img>`, ...).
 * Use `unsetIcons()` to restore built-in icons.
 */
export type IconMap = Partial<Record<IconName, string>> & Record<string, string>;

/** Names of all built-in icons (each can be overridden). */
export const ICON_NAMES: readonly IconName[] = Object.freeze(Object.keys(SVG_PATHS) as IconName[]);

const globalIcons = new Map<string, string>();
const iconListeners = new Set<() => void>();

/** Write icon overrides into `target`. */
export function mergeIcons(target: Map<string, string>, map: IconMap): void {
  for (const [name, markup] of Object.entries(map)) {
    if (typeof markup !== "string" || !markup) {
      throw new TypeError(`Icon "${name}" must be a non-empty string. Use unsetIcons() to reset.`);
    }
    target.set(name, markup);
  }
}

/**
 * Override icons for every <vanilia-editor> on the page.
 * Values are trusted markup strings (inline SVG, icon-font `<i>`, `<img>`, ...).
 * Use `unsetIcons()` to restore defaults.
 */
export function setIcons(map: IconMap): void {
  mergeIcons(globalIcons, map);
  for (const listener of iconListeners) listener();
}

/** Restore named global icon overrides, or all global overrides when called without names. */
export function unsetIcons(...names: string[]): void {
  if (names.length) {
    for (const name of names) globalIcons.delete(name);
  } else {
    globalIcons.clear();
  }
  for (const listener of iconListeners) listener();
}

/** Global icon overrides currently registered with `setIcons()`. */
export function getIcons(): Record<string, string> {
  return Object.fromEntries(globalIcons);
}

/** Subscribe to global icon changes; returns an unsubscribe function. */
export function onIconsChange(listener: () => void): () => void {
  iconListeners.add(listener);
  return () => {
    iconListeners.delete(listener);
  };
}

/** Renders an icon by name and pixel size as trusted markup. */
export type IconRenderer = (name: string, size?: number) => string;

/**
 * Render an icon as markup. Lookup order: per-editor `overrides`, global `setIcons()`,
 * plugin `fallbacks`, built-in Lucide-compatible SVG.
 * Every icon carries `data-icon` / `data-size` so editors can re-render it in place.
 */
export function icon(
  name: string,
  size = 16,
  overrides?: ReadonlyMap<string, string>,
  fallbacks?: ReadonlyMap<string, string>,
): string {
  const custom = overrides?.get(name) ?? globalIcons.get(name) ?? fallbacks?.get(name);
  if (custom != null) {
    return `<span class="ve-icon ve-icon--custom" data-icon="${name}" data-size="${size}" aria-hidden="true">${custom}</span>`;
  }
  const path = name in SVG_PATHS ? SVG_PATHS[name as IconName] : "";
  return `<svg class="ve-icon" data-icon="${name}" data-size="${size}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}
