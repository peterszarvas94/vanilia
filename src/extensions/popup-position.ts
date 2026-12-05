import { positionEditorPopup } from "../shared/position-editor-popup.js";

/** Registered as a CSS length so rem and calc() theme overrides resolve to pixels. */
export function popupGutter(panel: HTMLElement): number {
  const value = Number.parseFloat(getComputedStyle(panel).getPropertyValue("--ve-popup-gutter"));
  return Number.isFinite(value) ? Math.max(0, value) : 8;
}

/** Center top-layer controls over the portion of this editor visible above the keyboard. */
export function centerMobilePopup(panel: HTMLElement, editor: HTMLElement): boolean {
  const win = editor.ownerDocument.defaultView;
  if (!win?.matchMedia("(width < 640px), (pointer: coarse) and (height < 500px)").matches) {
    return false;
  }
  const frame = editor.closest("dialog.ve-fullscreen[open]") ?? editor.closest(".ve-root");
  if (!frame) return false;
  positionEditorPopup(panel, frame, popupGutter(panel));
  return true;
}
