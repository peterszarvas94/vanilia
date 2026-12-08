/**
 * Floating selection toolbar powered by native Popover API (`popover="manual"`)
 * and CSS Anchor Positioning (with automatic rect fallback).
 */

import { centerMobilePopup, popupGutter } from "./popup-position.js";

const SUPPORTS_ANCHOR =
  typeof CSS !== "undefined" &&
  CSS.supports(
    "(anchor-name: --a) and (position-area: block-start span-all) and (justify-self: anchor-center)",
  );
let anchorCounter = 0;

interface BubbleMenuOptions {
  /** The editable element the selection must be inside. */
  surface: HTMLElement;
  /** Where the menu and its anchor are mounted. */
  overlayHost: HTMLElement;
  /** The editor's main toolbar; the bubble menu flips below line 1 rather than covering it. */
  editorToolbar?: HTMLElement | null;
  isImageSelected?: () => boolean;
  /** Accessible name of the menu. */
  label?: string;
  /**
   * The menu's buttons as markup (`<button data-cmd="...">`). An empty string disables it.
   */
  renderButtons: () => string;
  runCommand: (name: string) => void;
  syncButtons: (menu: HTMLElement) => void;
}

export interface BubbleMenuExtension {
  name: "bubbleMenu";
  hide(): void;
  update(): void;
  /** Re-render the buttons (after a layout, label or icon change). */
  refresh(): void;
  destroy(): void;
}

/** Commands that open a popover or panel: the menu closes instead of following the selection. */
const OPENS_UI = new Set(["link", "image", "find"]);

export function createBubbleMenuExtension({
  surface,
  overlayHost,
  editorToolbar,
  isImageSelected,
  label = "Text formatting",
  renderButtons,
  runCommand,
  syncButtons,
}: BubbleMenuOptions): BubbleMenuExtension {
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
  menu.setAttribute("aria-label", label);
  if (SUPPORTS_ANCHOR) {
    menu.style.setProperty("position-anchor", anchorName);
  }

  let empty = false;
  let visible = false;
  let rafId = 0;
  function refresh() {
    const html = renderButtons().trim();
    empty = !html;
    menu.innerHTML = html;
    if (empty) hide();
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
    runCommand(cmd);
    if (OPENS_UI.has(cmd)) return;
    syncButtons(menu);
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
    // The fullscreen toolbar already sits above the keyboard.
    if (empty || isImageSelected?.() || surface.closest("dialog.ve-fullscreen[open]")) {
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

    syncButtons(menu);

    const touch = window.matchMedia("(pointer: coarse)").matches;
    const viewport = window.visualViewport;
    const vpLeft = viewport?.offsetLeft ?? 0;
    const vpWidth = viewport?.width ?? window.innerWidth;
    const gap = popupGutter(menu);
    const topEdge = (viewport?.offsetTop ?? 0) + gap;
    const bottomEdge = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - gap;
    if (rect.bottom < topEdge || rect.top > bottomEdge) {
      hide();
      return;
    }
    show();
    if (centerMobilePopup(menu, surface)) return;
    menu.style.maxWidth = "";
    menu.style.maxHeight = "";

    let minTop = topEdge;
    if (editorToolbar && !editorToolbar.hidden) {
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
      const menuHeight = menu.getBoundingClientRect().height || 38;
      const wouldOverlapAbove = rect.top - menuHeight - gap < minTop;
      const fitsBelow = rect.bottom + gap + menuHeight <= bottomEdge;
      menu.classList.toggle("is-flipped", wouldOverlapAbove && fitsBelow);
    } else {
      menu.style.removeProperty("position-anchor");
      menu.classList.remove("is-flipped");
      const menuRect = menu.getBoundingClientRect();
      // Leave room for Android's selection handles below, and its native
      // Cut / Copy menu above. Never scroll the page to reveal our toolbar.
      let top = touch ? rect.bottom + 32 : rect.top - menuRect.height - gap;
      if (!touch && top < minTop) top = rect.bottom + gap;
      if (top < topEdge) top = rect.bottom + gap;
      top = Math.max(topEdge, Math.min(top, bottomEdge - menuRect.height));
      const minLeft = vpLeft + gap;
      const maxLeft = Math.max(minLeft, vpLeft + vpWidth - menuRect.width - gap);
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
  surface.addEventListener("blur", onBlur);

  return {
    name: "bubbleMenu",
    hide,
    update: scheduleUpdate,
    refresh() {
      refresh();
      if (visible) syncButtons(menu);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      hide();
      document.removeEventListener("selectionchange", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate, true);
      window.removeEventListener("resize", scheduleUpdate);
      window.visualViewport?.removeEventListener("resize", scheduleUpdate);
      window.visualViewport?.removeEventListener("scroll", scheduleUpdate);
      surface.removeEventListener("blur", onBlur);
      anchor.remove();
      menu.remove();
    },
  };
}
