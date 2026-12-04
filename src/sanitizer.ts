import { getTextContentsOfRange } from "./engine/upstream/range/Contents.js";

const SAFE_LINK_PROTOCOLS = /^(https?:|mailto:|tel:|#|\/(?!\/))/i;
const SAFE_IMG_PROTOCOLS =
  /^(https?:|\/(?!\/)|blob:|data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,)/i;

/** Whether a URL is safe to use in an `href` (`"link"`) or `src` (`"image"`). */
export function isSafeUrl(url: unknown, kind: "link" | "image" = "link"): boolean {
  if (!url || typeof url !== "string") return false;
  // Strip control characters browsers ignore inside URLs.
  // oxlint-disable-next-line no-control-regex
  const trimmed = url.trim().replace(/[\u0000-\u001F\u007F]+/g, "");
  return kind === "image" ? SAFE_IMG_PROTOCOLS.test(trimmed) : SAFE_LINK_PROTOCOLS.test(trimmed);
}

// Document.parseHTML is not yet declared in every supported TypeScript version.
const BrowserDocument = globalThis.Document as
  | (typeof Document & { parseHTML?(html: string, options: { sanitizer?: Sanitizer }): Document })
  | undefined;

export const supportsRichHTML = typeof BrowserDocument?.parseHTML === "function";

// The browser policy excludes images by default. Allow them so saved drafts can
// reopen with their images; parseHTML still applies the browser's XSS protections.
const sanitizer = supportsRichHTML && typeof Sanitizer === "function" ? new Sanitizer() : undefined;
sanitizer?.allowElement({
  name: "img",
  attributes: ["src", "alt", "title", "width", "height", "data-align", "data-width"],
});

/** Use the browser's HTML sanitizer, or return newly created paragraphs of plain text. */
export function sanitizeToDOMFragment(html: string, doc: Document = document): DocumentFragment {
  const fragment = doc.createDocumentFragment();
  if (!html) return fragment;
  if (BrowserDocument?.parseHTML) {
    const body = BrowserDocument.parseHTML(html, { sanitizer }).body;
    while (body?.firstChild) fragment.appendChild(body.firstChild);
    return fragment;
  }

  // Read text from the inert template. None of its parsed nodes enter the editor.
  const template = doc.createElement("template");
  template.innerHTML = html;
  for (const hidden of template.content.querySelectorAll("script, style, noscript"))
    hidden.remove();
  const range = template.content.ownerDocument.createRange();
  range.selectNodeContents(template.content);
  const text = getTextContentsOfRange(range);
  if (!text) return fragment;
  for (const line of text.split("\n")) {
    const paragraph = doc.createElement("p");
    paragraph.textContent = line;
    if (!line) paragraph.appendChild(doc.createElement("br"));
    fragment.appendChild(paragraph);
  }
  return fragment;
}

/**
 * Clean HTML the way `getHTML()` does: `<b>` and `<i>` become `<strong>` and `<em>`, and
 * editor-only attributes are removed.
 */
export function normalizeExportHTML(rawHtml: string): string {
  const tpl = document.createElement("template");
  tpl.innerHTML = rawHtml || "";

  const renameTag = (el: Element, newTag: string) => {
    const replacement = document.createElement(newTag);
    for (const attr of Array.from(el.attributes)) replacement.setAttribute(attr.name, attr.value);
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
