import type Squire from "squire-rte";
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

export interface FindReplaceOptions {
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

/** Find & replace with CSS highlights, for a bare Squire instance. Returns `{ open, close, toggle, destroy, ... }`. */
export function createFindReplaceExtension({
  surface,
  barSlot,
  squire,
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
    matches = [];
    const query = findInput.value;
    if (!query) {
      activeIndex = -1;
      countEl.textContent = zeroCount();
      return;
    }

    const needle = query.toLowerCase();
    const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const haystack = (node.nodeValue || "").toLowerCase();
      let idx = 0;
      while ((idx = haystack.indexOf(needle, idx)) !== -1) {
        const range = new Range();
        range.setStart(node, idx);
        range.setEnd(node, idx + needle.length);
        matches.push(range);
        idx += needle.length;
      }
    }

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
    squire.saveUndoState();
    // Squire's undo bookmarks split/merge text nodes, moving live ranges.
    // Rebuild offsets before editing rather than replacing those stale ranges.
    computeMatches();
    const range = matches[activeIndex];
    range.deleteContents();
    if (replacement) {
      range.insertNode(document.createTextNode(replacement));
    }
    surface.normalize();
    onChange?.();
    computeMatches();
  }

  function replaceAll() {
    if (!isEditable() || !matches.length) return;
    const replacement = replaceInput.value;
    squire.saveUndoState();
    computeMatches();
    // Replace from end to start so earlier offsets remain valid
    for (let i = matches.length - 1; i >= 0; i -= 1) {
      const range = matches[i];
      range.deleteContents();
      if (replacement) {
        range.insertNode(document.createTextNode(replacement));
      }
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
      if (isEditable()) squire.focus();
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

  const onEditorInput = () => {
    if (!bar.hidden && findInput.value) computeMatches();
  };
  squire.addEventListener("input", onEditorInput);

  return {
    name: "findReplace",
    open,
    close,
    toggle,
    syncEditable,
    refresh,
    destroy() {
      clearHighlights();
      squire.removeEventListener("input", onEditorInput);
      bar.remove();
    },
  };
}
