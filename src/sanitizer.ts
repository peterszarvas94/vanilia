/**
 * Zero-dependency allowlist HTML sanitizer for Squire (`sanitizeToDOMFragment`)
 * and semantic HTML cleanup / pretty printing.
 *
 * Plugins can extend the allowlist per editor with `SanitizeRules`.
 */
import type Squire from "squire-rte";

/** Extra tags, attributes, style properties or classes allowed by a plugin. */
export interface SanitizeRules {
  /** Extra allowed HTML tag names (case-insensitive, e.g. `["IMG", "FIGURE"]`). */
  tags?: readonly string[];
  /** Extra allowed attributes by tag name (`"*"` for all tags). */
  attrs?: Record<string, readonly string[]>;
  /** Extra allowed inline CSS property names (e.g. `["aspect-ratio"]`). */
  styles?: readonly string[];
  /** Extra allowed CSS class names. */
  classes?: readonly string[];
}

interface CompiledSanitizer {
  tags: Set<string>;
  attrs: Map<string, Set<string>>;
  styles: Set<string>;
  classes: Set<string>;
}

const BASE_TAGS: readonly string[] = [
  "P",
  "DIV",
  "BR",
  "HR",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "BLOCKQUOTE",
  "PRE",
  "CODE",
  "UL",
  "OL",
  "LI",
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "S",
  "DEL",
  "SUB",
  "SUP",
  "MARK",
  "SPAN",
  "TABLE",
  "THEAD",
  "TBODY",
  "TFOOT",
  "TR",
  "TH",
  "TD",
];

const DROP_CONTENT_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "TEMPLATE",
  "SVG",
  "MATH",
  "META",
  "LINK",
  "TITLE",
  "HEAD",
]);

const BASE_ATTRS: Record<string, readonly string[]> = {
  "*": ["dir", "class", "style"],
  TD: ["colspan", "rowspan"],
  TH: ["colspan", "rowspan", "scope"],
  OL: ["start"],
};

const BASE_STYLE_PROPS: readonly string[] = [
  "width",
  "max-width",
  "height",
  "text-align",
  "color",
  "background-color",
  "font-family",
  "font-size",
  "display",
  "margin-inline",
  "margin-left",
  "margin-right",
];

const BASE_CLASSES: readonly string[] = [
  "align-left",
  "align-center",
  "align-right",
  "align-justify",
];

/** Default extra rules included by standalone `sanitizeToDOMFragment()`. */
export const DEFAULT_PLUGIN_SANITIZE_RULES: readonly SanitizeRules[] = [
  {
    tags: ["A"],
    attrs: { A: ["href", "title", "target", "rel"] },
  },
  {
    tags: ["IMG", "FIGURE", "FIGCAPTION"],
    attrs: { IMG: ["src", "alt", "title", "width", "height", "data-align", "data-width"] },
  },
];

const SAFE_LINK_PROTOCOLS = /^(https?:|mailto:|tel:|#|\/(?!\/))/i;
const SAFE_IMG_PROTOCOLS =
  /^(https?:|\/(?!\/)|blob:|data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,)/i;

/** Whether a URL is safe to keep in an `href` (`"link"`) or `src` (`"image"`). */
export function isSafeUrl(url: unknown, kind: "link" | "image" = "link"): boolean {
  if (!url || typeof url !== "string") return false;
  // Strip control characters browsers ignore inside URLs (e.g. "java\u0000script:")
  // oxlint-disable-next-line no-control-regex
  const trimmed = url.trim().replace(/[\u0000-\u001F\u007F]+/g, "");
  return kind === "image" ? SAFE_IMG_PROTOCOLS.test(trimmed) : SAFE_LINK_PROTOCOLS.test(trimmed);
}

function compileRules(extraRules: readonly SanitizeRules[]): CompiledSanitizer {
  const tags = new Set(BASE_TAGS);
  const attrs = new Map<string, Set<string>>();
  for (const [tag, list] of Object.entries(BASE_ATTRS)) {
    attrs.set(tag, new Set(list));
  }
  const styles = new Set(BASE_STYLE_PROPS);
  const classes = new Set(BASE_CLASSES);

  for (const rule of extraRules) {
    if (rule.tags) {
      for (const raw of rule.tags) {
        const tag = raw.toUpperCase();
        if (!DROP_CONTENT_TAGS.has(tag)) tags.add(tag);
      }
    }
    if (rule.attrs) {
      for (const [rawTag, list] of Object.entries(rule.attrs)) {
        const tag = rawTag === "*" ? "*" : rawTag.toUpperCase();
        let set = attrs.get(tag);
        if (!set) {
          set = new Set();
          attrs.set(tag, set);
        }
        for (const attr of list) {
          const name = attr.toLowerCase();
          if (!name.startsWith("on")) set.add(name);
        }
      }
    }
    if (rule.styles) {
      for (const prop of rule.styles) styles.add(prop.toLowerCase());
    }
    if (rule.classes) {
      for (const cls of rule.classes) classes.add(cls);
    }
  }

  return { tags, attrs, styles, classes };
}

function sanitizeStyle(rawStyle: string, allowedStyles: ReadonlySet<string>): string {
  if (!rawStyle) return "";
  const kept: string[] = [];
  for (const decl of rawStyle.split(";")) {
    const colon = decl.indexOf(":");
    if (colon === -1) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (!allowedStyles.has(prop)) continue;
    if (!val || /url\s*\(|expression\s*\(|javascript:/i.test(val)) continue;
    kept.push(`${prop}: ${val}`);
  }
  return kept.join("; ");
}

function sanitizeNode(node: Node, doc: Document, rules: CompiledSanitizer): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.nodeValue || "");
  }

  if (!(node instanceof Element)) {
    return null;
  }

  const tag = node.nodeName.toUpperCase();
  if (DROP_CONTENT_TAGS.has(tag)) {
    return null;
  }

  // Unwrap disallowed container elements while keeping safe text/children
  if (!rules.tags.has(tag)) {
    const frag = doc.createDocumentFragment();
    for (const child of Array.from(node.childNodes)) {
      const cleanChild = sanitizeNode(child, doc, rules);
      if (cleanChild) frag.appendChild(cleanChild);
    }
    return frag;
  }

  const el = doc.createElement(tag.toLowerCase());
  const globalAllowed = rules.attrs.get("*")!;
  const tagAllowed = rules.attrs.get(tag);

  for (const attr of Array.from(node.attributes)) {
    const name = attr.name.toLowerCase();
    if (name.startsWith("on")) continue;
    if (!globalAllowed.has(name) && !(tagAllowed && tagAllowed.has(name))) continue;

    const val = attr.value;
    if (name === "href") {
      if (!isSafeUrl(val, "link")) continue;
      el.setAttribute("href", val.trim());
      continue;
    }
    if (name === "src") {
      if (!isSafeUrl(val, "image")) continue;
      el.setAttribute("src", val.trim());
      continue;
    }
    if (name === "target") {
      if (val === "_blank") {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
      continue;
    }
    if (name === "style") {
      const safe = sanitizeStyle(val, rules.styles);
      if (safe) el.setAttribute("style", safe);
      continue;
    }
    if (name === "class") {
      const safeClasses = val.split(/\s+/).filter((c) => rules.classes.has(c));
      if (safeClasses.length) el.setAttribute("class", safeClasses.join(" "));
      continue;
    }
    if (name === "data-align") {
      if (/^(left|center|right)$/.test(val)) el.setAttribute("data-align", val);
      continue;
    }
    if (name === "width" || name === "height") {
      if (/^\d+(\.\d+)?(%|px)?$/.test(val.trim())) {
        el.setAttribute(name, val.trim());
      }
      continue;
    }
    el.setAttribute(name, val);
  }

  for (const child of Array.from(node.childNodes)) {
    const cleanChild = sanitizeNode(child, doc, rules);
    if (cleanChild) el.appendChild(cleanChild);
  }

  return el;
}

/** Build a Squire-compatible sanitizer from the base allowlist plus extra plugin rules. */
export function createSanitizer(
  extraRules: readonly SanitizeRules[] = [],
): (html: string, editor?: Squire) => DocumentFragment {
  const compiled = compileRules(extraRules);
  return (html: string, editor?: Squire): DocumentFragment => {
    const doc = editor?.getRoot().ownerDocument ?? document;
    const tpl = doc.createElement("template");
    tpl.innerHTML = html || "";

    const out = doc.createDocumentFragment();
    for (const child of Array.from(tpl.content.childNodes)) {
      const clean = sanitizeNode(child, doc, compiled);
      if (clean) out.appendChild(clean);
    }
    return out;
  };
}

const defaultSanitizer = createSanitizer(DEFAULT_PLUGIN_SANITIZE_RULES);

/**
 * Squire-compatible `sanitizeToDOMFragment(html, editor)` callback with the full default allowlist.
 * Uses an inert `<template>` (never executes scripts or loads remote images while parsing).
 */
export function sanitizeToDOMFragment(html: string, editor?: Squire): DocumentFragment {
  return defaultSanitizer(html, editor);
}

/**
 * Clean exported HTML (normalizes Squire's `<b>`/`<i>` -> `<strong>`/`<em>` and strips empty artifacts).
 */
export function normalizeExportHTML(rawHtml: string): string {
  const tpl = document.createElement("template");
  tpl.innerHTML = rawHtml || "";

  const renameTag = (el: Element, newTag: string) => {
    const replacement = document.createElement(newTag);
    for (const attr of Array.from(el.attributes)) {
      replacement.setAttribute(attr.name, attr.value);
    }
    while (el.firstChild) replacement.appendChild(el.firstChild);
    el.replaceWith(replacement);
  };

  for (const b of Array.from(tpl.content.querySelectorAll("b"))) {
    renameTag(b, "strong");
  }
  for (const i of Array.from(tpl.content.querySelectorAll("i"))) {
    renameTag(i, "em");
  }
  for (const img of Array.from(tpl.content.querySelectorAll("img"))) {
    img.removeAttribute("tabindex");
  }

  return tpl.innerHTML.trim();
}

/**
 * Lightweight zero-dependency HTML pretty printer for live preview inspection.
 */
export function formatHTML(html: string): string {
  if (!html) return "";
  const containerTags = /^(ul|ol|blockquote|table|thead|tbody|tfoot|tr|figure)$/i;
  const leafBlockTags = /^(p|h[1-6]|li|pre|hr|div|th|td|figcaption)$/i;
  const tokens = html.replace(/>\s+</g, "><").match(/<!--[\s\S]*?-->|<\/?[^>]+>|[^<]+/g);
  if (!tokens) return html;

  let indent = 0;
  const lines: string[] = [];
  let inPre = false;

  for (const token of tokens) {
    if (token.startsWith("</")) {
      const name = token.slice(2, -1).trim();
      if (/^pre$/i.test(name)) inPre = false;
      if (containerTags.test(name)) {
        indent = Math.max(0, indent - 1);
        lines.push(`${"  ".repeat(indent)}${token}`);
      } else if (lines.length) {
        lines[lines.length - 1] += token;
      } else {
        lines.push(token);
      }
    } else if (token.startsWith("<")) {
      const match = token.match(/^<([a-z0-9-]+)/i);
      const name = match ? match[1] : "";
      const selfClosing = token.endsWith("/>") || /^(br|hr|img|input)$/i.test(name);
      if (/^pre$/i.test(name)) inPre = true;

      if (containerTags.test(name)) {
        lines.push(`${"  ".repeat(indent)}${token}`);
        if (!selfClosing) indent += 1;
      } else if (leafBlockTags.test(name)) {
        lines.push(`${"  ".repeat(indent)}${token}`);
      } else if (lines.length && !inPre) {
        lines[lines.length - 1] += token;
      } else {
        lines.push(token);
      }
    } else {
      const text = inPre ? token : token.replace(/\s+/g, " ");
      if (!inPre && !text.trim()) continue;
      if (lines.length) {
        lines[lines.length - 1] += text;
      } else {
        lines.push(text);
      }
    }
  }

  return lines.join("\n");
}
