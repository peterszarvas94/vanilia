/**
 * Zero-dependency allowlist HTML sanitizer for Squire (`sanitizeToDOMFragment`)
 * and semantic HTML cleanup / pretty printing.
 */
import type Squire from "squire-rte";

/**
 * Extra tags, attributes and style properties a plugin's content needs. The editor
 * composes the core allowlists with every active plugin's rules; `sanitizeToDOMFragment`
 * uses the core allowlists plus the built-in link and image rules.
 */
export interface SanitizeRules {
  /** Extra passive formatting elements to allow, e.g. `["KBD"]`. */
  tags?: readonly string[];
  /** Extra `data-ve-content-*` attributes by tag, e.g. `{ SPAN: ["data-ve-content-note"] }`. */
  attributes?: Readonly<Record<string, readonly string[]>>;
  /** Extra supported text layout properties, e.g. `["text-wrap"]`. */
  styles?: readonly string[];
}

const CORE_TAGS = new Set([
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
]);

/** The link feature's sanitizer rules: the `<a>` element and its attributes. */
export const LINK_SANITIZE: SanitizeRules = {
  tags: ["A"],
  attributes: { A: ["href", "title", "target", "rel"] },
};

/** The image feature's sanitizer rules: `<img>`, `<figure>`, `<figcaption>` and their attributes. */
export const IMAGE_SANITIZE: SanitizeRules = {
  tags: ["IMG", "FIGURE", "FIGCAPTION"],
  attributes: { IMG: ["src", "alt", "title", "width", "height", "data-align", "data-width"] },
};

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

const CORE_ATTRS: Record<string, Set<string> | undefined> = {
  "*": new Set(["dir", "class", "style"]),
  TD: new Set(["colspan", "rowspan"]),
  TH: new Set(["colspan", "rowspan", "scope"]),
  OL: new Set(["start"]),
};

const ALLOWED_STYLE_PROPS = new Set([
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
]);

const PLUGIN_TAGS = new Set([
  "ABBR",
  "A",
  "CITE",
  "FIGCAPTION",
  "FIGURE",
  "IMG",
  "KBD",
  "SAMP",
  "SMALL",
  "VAR",
]);
const PLUGIN_STYLES = new Set([
  "letter-spacing",
  "line-height",
  "text-decoration",
  "text-transform",
  "text-wrap",
  "white-space",
]);
const FEATURE_ATTRS = new Map([
  ["A", LINK_SANITIZE.attributes!.A],
  ["IMG", IMAGE_SANITIZE.attributes!.IMG],
]);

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

/** The core and plugin allowlists merged into lookups. */
interface ComposedRules {
  tags: Set<string>;
  attrs: Record<string, Set<string> | undefined>;
  styles: Set<string>;
}

/** Merge the core allowlists with plugin rules into one lookup set. */
function composeRules(rulesList: readonly SanitizeRules[]): ComposedRules {
  const tags = new Set(CORE_TAGS);
  const attrs: Record<string, Set<string> | undefined> = {};
  for (const [tag, set] of Object.entries(CORE_ATTRS)) attrs[tag] = new Set(set);
  const styles = new Set(ALLOWED_STYLE_PROPS);
  for (const rule of rulesList) {
    for (const name of rule.tags ?? []) {
      const tag = name.toUpperCase();
      if (PLUGIN_TAGS.has(tag)) tags.add(tag);
    }
    for (const [tag, names] of Object.entries(rule.attributes ?? {})) {
      const key = tag.toUpperCase();
      const set = attrs[key] ?? (attrs[key] = new Set());
      for (const rawName of names) {
        const name = rawName.toLowerCase();
        if (/^data-ve-content-[a-z0-9-]+$/.test(name) || FEATURE_ATTRS.get(key)?.includes(name)) {
          set.add(name);
        }
      }
    }
    for (const name of rule.styles ?? []) {
      const style = name.toLowerCase();
      if (PLUGIN_STYLES.has(style)) styles.add(style);
    }
  }
  return { tags, attrs, styles };
}

function sanitizeStyle(rawStyle: string, allowedStyles: Set<string>): string {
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

function sanitizeNode(node: Node, doc: Document, rules: ComposedRules): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.nodeValue || "");
  }

  if (!(node instanceof Element)) {
    return null;
  }

  const tag = node.nodeName.toUpperCase();
  if (node.namespaceURI !== "http://www.w3.org/1999/xhtml" || DROP_CONTENT_TAGS.has(tag)) {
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
  const globalAllowed = rules.attrs["*"]!;
  const tagAllowed = rules.attrs[tag];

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
      // Only allow our own alignment/editor classes, strip Word/Docs junk classes
      const safeClasses = val
        .split(/\s+/)
        .filter((c) => /^align-(left|center|right|justify)$/.test(c));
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

/**
 * Build a sanitizer from the core allowlists plus plugin rules. The returned function is a
 * drop-in for `sanitizeToDOMFragment` and Squire's `sanitizeToDOMFragment` option.
 */
export function createSanitizeToDOMFragment(
  rulesList: readonly SanitizeRules[] = [],
): (html: string, editor?: Squire) => DocumentFragment {
  const rules = composeRules(rulesList);
  return (html, editor) => {
    const doc = editor?.getRoot().ownerDocument ?? document;
    const tpl = doc.createElement("template");
    tpl.innerHTML = html || "";

    const out = doc.createDocumentFragment();
    for (const child of Array.from(tpl.content.childNodes)) {
      const clean = sanitizeNode(child, doc, rules);
      if (clean) out.appendChild(clean);
    }
    return out;
  };
}

/**
 * Sanitize HTML into a fragment, as the editor does with pasted content. Parsing never runs
 * scripts or loads images. Also works as Squire's `sanitizeToDOMFragment` option.
 */
export const sanitizeToDOMFragment = createSanitizeToDOMFragment([LINK_SANITIZE, IMAGE_SANITIZE]);

/**
 * Clean HTML the way `getHTML()` does: `<b>` and `<i>` become `<strong>` and `<em>`, and
 * editor-only attributes are removed.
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

/** Indent HTML for display, as `getFormattedHTML()` does. */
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
