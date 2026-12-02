/**
 * Built-in Bubble Menu plugin: floating selection toolbar powered by native
 * Popover API (`popover="manual"`) and CSS Anchor Positioning (with rect fallback).
 */
import type { VaniliaPlugin } from "../plugins.js";
import { DEFAULT_BUBBLE_MENU, parseLayoutAttribute, type ToolbarItem } from "../toolbar.js";

const SUPPORTS_ANCHOR = typeof CSS !== "undefined" && CSS.supports("anchor-name: --a");
let anchorCounter = 0;

/** Commands that open a popover or panel: the menu closes instead of following the selection. */
const OPENS_UI = new Set(["link", "image", "find"]);

export interface BubbleMenuPluginOptions {
  /** Default button layout when no `bubble-menu` attribute is set on the editor. */
  items?: readonly ToolbarItem[];
}

/** Public methods returned by `editor.getPlugin("bubbleMenu")`. */
export interface BubbleMenuPluginApi {
  setItems(items: readonly ToolbarItem[]): void;
  unsetItems(): void;
  getItems(): ToolbarItem[];
  hide(): void;
  update(): void;
}

/** Create the built-in selection bubble menu plugin. */
export function bubbleMenuPlugin(
  options: BubbleMenuPluginOptions = {},
): VaniliaPlugin<BubbleMenuPluginApi> {
  const defaultItems = options.items ? [...options.items] : [...DEFAULT_BUBBLE_MENU];

  return {
    name: "bubbleMenu",
    setup(ctx) {
      const { editor, squire, surface, overlayHost, toolbar: editorToolbar } = ctx;
      const anchorName = `--ve-sel-anchor-${++anchorCounter}`;

      const anchor = document.createElement("div");
      anchor.className = "ve-virtual-anchor";
      if (SUPPORTS_ANCHOR) {
        anchor.style.setProperty("anchor-name", anchorName);
      }
      overlayHost.appendChild(anchor);

      const menu = document.createElement("div");
      menu.className = "ve-popover ve-bubble-menu";
      menu.setAttribute("popover", "manual");
      menu.setAttribute("role", "toolbar");
      menu.setAttribute("aria-label", ctx.t("bubbleMenu"));
      if (SUPPORTS_ANCHOR) {
        menu.style.setProperty("position-anchor", anchorName);
      }

      let empty = false;
      let visible = false;
      let rafId = 0;

      function getItems(): ToolbarItem[] {
        return parseLayoutAttribute(editor.getAttribute("bubble-menu")) ?? [...defaultItems];
      }

      function refresh() {
        const html = ctx.renderToolbarItems(getItems(), 14).trim();
        empty = !html;
        menu.innerHTML = html;
        menu.setAttribute("aria-label", ctx.t("bubbleMenu"));
        if (empty) hide();
        else if (visible) ctx.syncButtons(menu);
      }

      refresh();
      overlayHost.appendChild(menu);

      menu.addEventListener("mousedown", (e) => {
        e.preventDefault();
      });

      menu.addEventListener("click", (e) => {
        const btn = (e.target as Element).closest<HTMLButtonElement>("button[data-cmd]");
        const cmd = btn?.dataset.cmd;
        if (!cmd || btn?.disabled) return;
        if (OPENS_UI.has(cmd)) hide();
        editor.exec(cmd);
        if (OPENS_UI.has(cmd)) return;
        ctx.syncButtons(menu);
        scheduleUpdate();
      });

      function show() {
        if (surface.closest("dialog.ve-fullscreen[open]")) return hide();
        if (!visible) {
          visible = true;
          try {
            if (!menu.matches(":popover-open")) menu.showPopover();
          } catch {
            menu.hidden = false;
          }
        }
      }

      function hide() {
        if (visible) {
          visible = false;
          try {
            if (menu.matches(":popover-open")) menu.hidePopover();
          } catch {
            menu.hidden = true;
          }
        }
      }

      function update() {
        const imageSelected = Boolean(editor.getPlugin("image")?.getSelectedImage());
        if (empty || imageSelected || surface.closest("dialog.ve-fullscreen[open]")) {
          hide();
          return;
        }

        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
          hide();
          return;
        }

        const range = sel.getRangeAt(0);
        if (!surface.contains(range.commonAncestorContainer)) {
          hide();
          return;
        }

        const text = sel.toString();
        if (!text || !text.trim()) {
          hide();
          return;
        }

        const rect = range.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) {
          hide();
          return;
        }

        ctx.syncButtons(menu);

        const touch = window.matchMedia("(pointer: coarse)").matches;
        const viewport = window.visualViewport;
        const vpLeft = viewport?.offsetLeft ?? 0;
        const vpWidth = viewport?.width ?? window.innerWidth;
        const topEdge = (viewport?.offsetTop ?? 0) + 8;
        const bottomEdge =
          (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - 8;
        if (rect.bottom < topEdge || rect.top > bottomEdge) {
          hide();
          return;
        }

        let minTop = topEdge;
        if (!editorToolbar.hidden) {
          const tbRect = editorToolbar.getBoundingClientRect();
          if (tbRect.height > 0 && tbRect.bottom > minTop && tbRect.top < rect.top) {
            minTop = tbRect.bottom + 4;
          }
        }

        if (SUPPORTS_ANCHOR && !touch) {
          menu.style.setProperty("position-anchor", anchorName);
          menu.style.top = "";
          menu.style.left = "";
          anchor.style.top = `${rect.top}px`;
          anchor.style.left = `${rect.left}px`;
          anchor.style.width = `${Math.max(1, rect.width)}px`;
          anchor.style.height = `${Math.max(1, rect.height)}px`;
          show();
          const menuHeight = menu.getBoundingClientRect().height || 38;
          const wouldOverlapAbove = rect.top - menuHeight - 8 < minTop;
          const fitsBelow = rect.bottom + 8 + menuHeight <= bottomEdge;
          menu.classList.toggle("is-flipped", wouldOverlapAbove && fitsBelow);
        } else {
          menu.style.removeProperty("position-anchor");
          menu.classList.remove("is-flipped");
          show();
          const menuRect = menu.getBoundingClientRect();
          let top = touch ? rect.bottom + 32 : rect.top - menuRect.height - 8;
          if (!touch && top < minTop) top = rect.bottom + 8;
          if (top < topEdge) top = rect.bottom + 8;
          top = Math.max(topEdge, Math.min(top, bottomEdge - menuRect.height));
          const minLeft = vpLeft + 8;
          const maxLeft = Math.max(minLeft, vpLeft + vpWidth - menuRect.width - 8);
          let left = rect.left + rect.width / 2 - menuRect.width / 2;
          left = Math.max(minLeft, Math.min(left, maxLeft));
          menu.style.top = `${Math.round(top)}px`;
          menu.style.left = `${Math.round(left)}px`;
        }
      }

      function scheduleUpdate() {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(update);
      }

      const onBlur = () => hide();

      document.addEventListener("selectionchange", scheduleUpdate);
      window.addEventListener("scroll", scheduleUpdate, true);
      window.addEventListener("resize", scheduleUpdate);
      window.visualViewport?.addEventListener("resize", scheduleUpdate);
      window.visualViewport?.addEventListener("scroll", scheduleUpdate);
      squire.addEventListener("blur", onBlur);

      ctx.onAttributeChange("bubble-menu", refresh);
      ctx.onRefresh(refresh);

      const api: BubbleMenuPluginApi = {
        setItems(items: readonly ToolbarItem[]) {
          const joined = items.join(" ").trim();
          editor.setAttribute("bubble-menu", joined === "" ? "none" : joined);
          refresh();
        },
        unsetItems() {
          editor.removeAttribute("bubble-menu");
          refresh();
        },
        getItems,
        hide,
        update: scheduleUpdate,
      };

      return {
        api,
        destroy() {
          cancelAnimationFrame(rafId);
          hide();
          document.removeEventListener("selectionchange", scheduleUpdate);
          window.removeEventListener("scroll", scheduleUpdate, true);
          window.removeEventListener("resize", scheduleUpdate);
          window.visualViewport?.removeEventListener("resize", scheduleUpdate);
          window.visualViewport?.removeEventListener("scroll", scheduleUpdate);
          squire.removeEventListener("blur", onBlur);
          anchor.remove();
          menu.remove();
        },
      };
    },
  };
}
