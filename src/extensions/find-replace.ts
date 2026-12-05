import type { PluginContext } from "../plugins.js";
import { isInline, isLeaf } from "../engine/upstream/node/Category.js";
import { icon, type IconRenderer } from "../icons.js";
import { applyLabels, defaultTranslate, type Translate } from "../labels.js";

/**
 * Non-destructive Find & Replace extension powered by the native
 * CSS Custom Highlight API (`CSS.highlights` + `::highlight(...)`).
 * Highlights matches directly in the browser paint layer without mutating `contenteditable`.
 */

const SUPPORTS_HIGHLIGHTS =
  typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";
const allHighlights = SUPPORTS_HIGHLIGHTS ? new Highlight() : null;
const activeHighlights = SUPPORTS_HIGHLIGHTS ? new Highlight() : null;

function findRanges(surface: HTMLElement, query: string): Range[] {
  // Match the original string so offsets are DOM (UTF-16) offsets even when
  // lowercasing the document would change its length, as with İ.
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  const ranges: Range[] = [];
  let nodes: Text[] = [];

  function searchRun() {
    if (!nodes.length) return;
    const text = nodes.map((node) => node.data).join("");
    let index = 0;
    let offset = 0;
    for (const match of text.matchAll(pattern)) {
      while (offset + nodes[index].length <= match.index) offset += nodes[index++].length;
      const range = new Range();
      range.setStart(nodes[index], match.index - offset);
      const end = match.index + match[0].length;
      while (offset + nodes[index].length < end) offset += nodes[index++].length;
      range.setEnd(nodes[index], end - offset);
      ranges.push(range);
    }
    nodes = [];
  }

  function visit(parent: Element) {
    for (const child of parent.childNodes) {
      if (child instanceof Text) {
        if (child.length) nodes.push(child);
      } else if (child instanceof Element) {
        if (isLeaf(child) || child.getAttribute("contenteditable") === "false") {
          searchRun();
        } else if (isInline(child)) {
          visit(child);
        } else {
          searchRun();
          visit(child);
          searchRun();
        }
      }
    }
  }
  visit(surface);
  searchRun();
  return ranges;
}

function replaceRange(range: Range, replacement: string) {
  const start = range.startContainer as Text;
  const offset = range.startOffset;
  // Include fully consumed trailing inline wrappers, but keep the first
  // character's formatting for the replacement and leave adjacent runs alone.
  let end = range.endContainer;
  if (range.endOffset === (end as Text).length) {
    while (isInline(end)) {
      range.setEndAfter(end);
      if (end.nextSibling) break;
      end = end.parentNode!;
    }
  }
  if (!replacement && offset === 0) {
    let node: Node = start;
    while (isInline(node)) {
      range.setStartBefore(node);
      if (node.previousSibling) break;
      node = node.parentNode!;
    }
  }
  range.deleteContents();
  if (replacement) start.insertData(offset, replacement);
}

interface FindReplaceOptions extends Pick<
  PluginContext,
  "saveUndoState" | "focusSurface" | "onContentChange"
> {
  /** The editable element to search in. */
  surface: HTMLElement;
  /** Where the find bar is mounted. */
  barSlot: HTMLElement;
  onChange?: () => void;
  renderIcon?: IconRenderer;
  /** Label lookup (defaults to English). */
  t?: Translate;
  /** Whether replace mutations are allowed (defaults to `true`). */
  isEditable?: () => boolean;
  /** Run an internal focus/DOM update without triggering an external blur/change. */
  withInternalFocus?: <T>(fn: () => T) => T;
}

export interface FindReplaceExtension {
  name: "findReplace";
  open(): void;
  close(): void;
  toggle(): void;
  syncEditable(): void;
  /** Re-apply labels and the match count after a label change. */
  refresh(): void;
  destroy(): void;
}

export function createFindReplaceExtension({
  surface,
  barSlot,
  saveUndoState,
  focusSurface,
  onContentChange,
  onChange,
  renderIcon = icon,
  t = defaultTranslate,
  isEditable = () => true,
  withInternalFocus = (fn) => fn(),
}: FindReplaceOptions): FindReplaceExtension {
  const bar = document.createElement("div");
  bar.className = "ve-find-bar";
  bar.hidden = true;
  bar.innerHTML = `
    <div class="ve-find-row">
      <input type="search" form="ve-no-form" class="ve-input ve-input--sm" data-find-input data-ve-placeholder="findPlaceholder" data-ve-aria-label="findLabel" />
      <span class="ve-find-count" data-find-count></span>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="prev" data-ve-title="previousMatch" data-ve-aria-label="previousMatch">↑</button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="next" data-ve-title="nextMatch" data-ve-aria-label="nextMatch">↓</button>
      <input type="text" form="ve-no-form" class="ve-input ve-input--sm" data-replace-input data-ve-placeholder="replacePlaceholder" data-ve-aria-label="replaceLabel" />
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="replace" data-ve-text="replace"></button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="replace-all" data-ve-text="replaceAll"></button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-action="close" data-ve-title="close" data-ve-aria-label="close">${renderIcon("x", 14)}</button>
    </div>
  `;
  applyLabels(bar, t);
  barSlot.appendChild(bar);

  const findInput = bar.querySelector<HTMLInputElement>("[data-find-input]")!;
  const replaceInput = bar.querySelector<HTMLInputElement>("[data-replace-input]")!;
  const replaceBtn = bar.querySelector<HTMLButtonElement>('[data-action="replace"]')!;
  const replaceAllBtn = bar.querySelector<HTMLButtonElement>('[data-action="replace-all"]')!;
  const countEl = bar.querySelector<HTMLElement>("[data-find-count]")!;
  const zeroCount = () => t("matchCount", { current: 0, total: 0 });
  countEl.textContent = zeroCount();

  function syncEditable() {
    const editable = isEditable();
    replaceInput.disabled = !editable;
    replaceBtn.disabled = !editable;
    replaceAllBtn.disabled = !editable;
  }
  syncEditable();

  let matches: Range[] = [];
  let activeIndex = -1;
  let paintedActive: Range | undefined;

  function refresh() {
    applyLabels(bar, t);
    countEl.textContent = matches.length
      ? t("matchCount", { current: activeIndex + 1, total: matches.length })
      : zeroCount();
  }

  function clearHighlights() {
    for (const range of matches) allHighlights?.delete(range);
    if (paintedActive) activeHighlights?.delete(paintedActive);
    paintedActive = undefined;
  }

  function computeMatches() {
    clearHighlights();
    const query = findInput.value;
    matches = query ? findRanges(surface, query) : [];

    if (matches.length === 0) {
      activeIndex = -1;
    } else if (activeIndex < 0 || activeIndex >= matches.length) {
      activeIndex = 0;
    }

    paintHighlights();
  }

  function paintHighlights() {
    countEl.textContent = matches.length
      ? t("matchCount", { current: activeIndex + 1, total: matches.length })
      : zeroCount();
    if (!allHighlights || !activeHighlights || matches.length === 0) return;

    for (const range of matches) allHighlights.add(range);
    CSS.highlights.set("ve-find", allHighlights);
    if (paintedActive) activeHighlights.delete(paintedActive);
    if (activeIndex >= 0 && matches[activeIndex]) {
      paintedActive = matches[activeIndex];
      activeHighlights.add(paintedActive);
      CSS.highlights.set("ve-find-active", activeHighlights);
      const rect = matches[activeIndex].getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        matches[activeIndex].startContainer.parentElement?.scrollIntoView({
          block: "nearest",
          behavior: "smooth",
        });
      }
    }
  }

  function step(delta: number) {
    if (!matches.length) return;
    activeIndex = (activeIndex + delta + matches.length) % matches.length;
    paintHighlights();
  }

  function replaceCurrent() {
    if (!isEditable() || activeIndex < 0 || !matches[activeIndex]) return;
    const replacement = replaceInput.value;
    saveUndoState();
    // Undo bookmarks split/merge text nodes, moving live ranges.
    // Rebuild offsets before editing rather than replacing those stale ranges.
    computeMatches();
    if (matches[activeIndex]) replaceRange(matches[activeIndex], replacement);
    surface.normalize();
    onChange?.();
    computeMatches();
  }

  function replaceAll() {
    if (!isEditable() || !matches.length) return;
    const replacement = replaceInput.value;
    saveUndoState();
    computeMatches();
    // Replace from end to start so earlier offsets remain valid
    for (let i = matches.length - 1; i >= 0; i -= 1) {
      replaceRange(matches[i], replacement);
    }
    surface.normalize();
    onChange?.();
    computeMatches();
  }

  function open() {
    syncEditable();
    bar.hidden = false;
    const selected = window.getSelection()?.toString().trim();
    if (selected && !selected.includes("\n")) {
      findInput.value = selected;
    }
    computeMatches();
    findInput.focus();
    findInput.select();
  }

  function close() {
    withInternalFocus(() => {
      bar.hidden = true;
      clearHighlights();
      matches = [];
      activeIndex = -1;
      if (isEditable()) focusSurface();
      else surface.focus();
    });
  }

  function toggle() {
    if (bar.hidden) open();
    else close();
  }

  findInput.addEventListener("input", () => computeMatches());
  findInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.isComposing || e.keyCode === 229) return;
      step(e.shiftKey ? -1 : 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  });
  replaceInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.isComposing || e.keyCode === 229) return;
      replaceCurrent();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  });

  bar.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>("button[data-action]");
    if (!btn) return;
    switch (btn.dataset.action) {
      case "prev":
        step(-1);
        break;
      case "next":
        step(1);
        break;
      case "replace":
        replaceCurrent();
        break;
      case "replace-all":
        replaceAll();
        break;
      case "close":
        close();
        break;
    }
  });

  const stopContentChange = onContentChange(() => {
    if (!bar.hidden && findInput.value) computeMatches();
  });

  return {
    name: "findReplace",
    open,
    close,
    toggle,
    syncEditable,
    refresh,
    destroy() {
      clearHighlights();
      stopContentChange();
      bar.remove();
    },
  };
}
