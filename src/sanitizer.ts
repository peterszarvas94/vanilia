/**
 * Formatting allowlists for DOMPurify and semantic HTML cleanup / pretty printing.
 */
import DOMPurify, { type Config } from "dompurify";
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

/**
 * Build a sanitizer from the core allowlists plus plugin rules. The returned function is a
 * drop-in for `sanitizeToDOMFragment` and Squire's `sanitizeToDOMFragment` option.
 */
export function createSanitizeToDOMFragment(
  rulesList: readonly SanitizeRules[] = [],
): (html: string, editor?: Squire) => DocumentFragment {
  const rules = composeRules(rulesList);
  const config = {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: [...rules.tags],
    ALLOWED_ATTR: [...rules.attrs["*"]!],
    ADD_ATTR: (name, tag) => rules.attrs[tag.toUpperCase()]?.has(name) ?? false,
    ADD_FORBID_CONTENTS: ["object"],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    // DOMPurify's default URI policy plus blob URLs for local image previews.
    ALLOWED_URI_REGEXP:
      /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix|blob):|[^a-z]|[a-z+.-]+(?:[^a-z+.:-]|$))/i,
  } satisfies Config;

  return (html, editor) => {
    const doc = editor?.getRoot().ownerDocument ?? document;
    if (!DOMPurify.isSupported) return doc.createDocumentFragment();
    const fragment = DOMPurify.sanitize(html || "", config);
    if (!fragment) return doc.createDocumentFragment();

    // DOMPurify filters HTML; Vanilia still limits formatting and supported URL types.
    for (const el of fragment.querySelectorAll<HTMLElement>("[style], [class]")) {
      if (el.hasAttribute("style")) {
        const declarations: string[] = [];
        for (const property of rules.styles) {
          const value = el.style.getPropertyValue(property);
          const priority = el.style.getPropertyPriority(property);
          if (value) declarations.push(`${property}: ${value}${priority ? " !important" : ""}`);
        }
        if (declarations.length) el.setAttribute("style", declarations.join("; "));
        else el.removeAttribute("style");
      }
      if (el.hasAttribute("class")) {
        const classes = [...el.classList].filter((name) =>
          /^align-(left|center|right|justify)$/.test(name),
        );
        if (classes.length) el.className = classes.join(" ");
        else el.removeAttribute("class");
      }
    }

    for (const link of fragment.querySelectorAll("a")) {
      if (!isSafeUrl(link.getAttribute("href"))) link.removeAttribute("href");
      if (link.getAttribute("target") === "_blank") link.setAttribute("rel", "noopener noreferrer");
      else link.removeAttribute("target");
    }

    for (const image of fragment.querySelectorAll("img")) {
      if (!isSafeUrl(image.getAttribute("src"), "image")) image.removeAttribute("src");
      if (!/^(left|center|right)$/.test(image.getAttribute("data-align") ?? "")) {
        image.removeAttribute("data-align");
      }
      for (const name of ["width", "height"]) {
        if (!/^\d+(\.\d+)?(%|px)?$/.test(image.getAttribute(name) ?? "")) {
          image.removeAttribute(name);
        }
      }
    }

    return doc.adoptNode(fragment);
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
