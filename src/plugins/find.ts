/**
 * Built-in Find & Replace plugin powered by the native CSS Custom Highlight API
 * (`CSS.highlights` + `::highlight(...)`). Highlights matches in the paint layer
 * without mutating `contenteditable`.
 */
import { applyLabels } from "../labels.js";
import type { VaniliaPlugin } from "../plugins.js";

const SUPPORTS_HIGHLIGHTS =
  typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

/** Public methods returned by `editor.getPlugin("find")`. */
export interface FindPluginApi {
  open(): void;
  close(): void;
  toggle(): void;
}

/** Create the built-in Find & Replace plugin. */
export function findPlugin(): VaniliaPlugin<FindPluginApi> {
  return {
    name: "find",
    shortcuts: {
      find: ["Mod+F"],
    },
    buttons: [
      {
        name: "find",
        labelKey: "find",
        icon: "search",
        allowReadOnly: true,
        run(editor) {
          editor.getPlugin("find")?.toggle();
        },
        onShortcut(editor) {
          editor.getPlugin("find")?.open();
        },
      },
    ],
    setup(ctx) {
      const { surface, barSlot, squire } = ctx;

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
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-action="close" data-ve-title="close" data-ve-aria-label="close">${ctx.icon("x", 14)}</button>
        </div>
      `;
      applyLabels(bar, ctx.t);
      barSlot.appendChild(bar);

      const findInput = bar.querySelector<HTMLInputElement>("[data-find-input]")!;
      const replaceInput = bar.querySelector<HTMLInputElement>("[data-replace-input]")!;
      const replaceBtn = bar.querySelector<HTMLButtonElement>('[data-action="replace"]')!;
      const replaceAllBtn = bar.querySelector<HTMLButtonElement>('[data-action="replace-all"]')!;
      const countEl = bar.querySelector<HTMLElement>("[data-find-count]")!;
      const zeroCount = () => ctx.t("matchCount", { current: 0, total: 0 });
      countEl.textContent = zeroCount();

      function syncEditable() {
        const editable = ctx.isEditable();
        replaceInput.disabled = !editable;
        replaceBtn.disabled = !editable;
        replaceAllBtn.disabled = !editable;
      }
      syncEditable();

      let matches: Range[] = [];
      let activeIndex = -1;

      function clearHighlights() {
        if (!SUPPORTS_HIGHLIGHTS) return;
        CSS.highlights.delete("ve-find");
        CSS.highlights.delete("ve-find-active");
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
          ? ctx.t("matchCount", { current: activeIndex + 1, total: matches.length })
          : zeroCount();
        if (!SUPPORTS_HIGHLIGHTS || matches.length === 0) return;

        const all = new Highlight(...matches);
        CSS.highlights.set("ve-find", all);
        if (activeIndex >= 0 && matches[activeIndex]) {
          CSS.highlights.set("ve-find-active", new Highlight(matches[activeIndex]));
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
        if (!ctx.isEditable() || activeIndex < 0 || !matches[activeIndex]) return;
        const replacement = replaceInput.value;
        squire.saveUndoState();
        computeMatches();
        const range = matches[activeIndex];
        range.deleteContents();
        if (replacement) {
          range.insertNode(document.createTextNode(replacement));
        }
        surface.normalize();
        ctx.notifyChange();
        computeMatches();
      }

      function replaceAll() {
        if (!ctx.isEditable() || !matches.length) return;
        const replacement = replaceInput.value;
        squire.saveUndoState();
        computeMatches();
        for (let i = matches.length - 1; i >= 0; i -= 1) {
          const range = matches[i];
          range.deleteContents();
          if (replacement) {
            range.insertNode(document.createTextNode(replacement));
          }
        }
        surface.normalize();
        ctx.notifyChange();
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
        ctx.withInternalFocus(() => {
          bar.hidden = true;
          clearHighlights();
          matches = [];
          activeIndex = -1;
          if (ctx.isEditable()) squire.focus();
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

      ctx.onContentChange(() => {
        if (!bar.hidden && findInput.value) computeMatches();
      });
      ctx.onEditableChange(syncEditable);
      ctx.onRefresh(() => {
        applyLabels(bar, ctx.t);
        if (matches.length) {
          countEl.textContent = ctx.t("matchCount", {
            current: activeIndex + 1,
            total: matches.length,
          });
        } else {
          countEl.textContent = zeroCount();
        }
      });

      const api: FindPluginApi = { open, close, toggle };

      return {
        api,
        destroy() {
          clearHighlights();
          bar.remove();
        },
      };
    },
  };
}
