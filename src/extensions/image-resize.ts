import type { PluginContext } from "../plugins.js";
import { icon, type IconRenderer } from "../icons.js";
import { isSafeUrl } from "../sanitizer.js";
import { defaultTranslate, type Translate } from "../labels.js";
import { getCaretRangeFromPoint, getDroppedUri } from "../engine/upstream/Clipboard.js";
import { centerMobilePopup, popupGutter } from "./popup-position.js";

/**
 * Image resize, alignment, alt text and uploads for the image plugin.
 *
 * Keeps all selection handles, live dimension badge, and floating toolbar OUTSIDE
 * the `contenteditable` root so `getHTML()` stays 100% clean.
 */

const MIN_WIDTH = 48;
const HANDLES = [
  { pos: "nw", cursor: "nwse-resize" },
  { pos: "ne", cursor: "nesw-resize" },
  { pos: "se", cursor: "nwse-resize" },
  { pos: "sw", cursor: "nesw-resize" },
  { pos: "w", cursor: "ew-resize" },
  { pos: "e", cursor: "ew-resize" },
];

const WIDTH_PRESETS = ["25%", "50%", "75%", "100%"];
const HANDLE_LABELS: Record<string, string> = {
  nw: "handleNorthWest",
  ne: "handleNorthEast",
  se: "handleSouthEast",
  sw: "handleSouthWest",
  w: "handleWest",
  e: "handleEast",
};

const handleLabel = (pos: string, t: Translate) => t(HANDLE_LABELS[pos] ?? "imageOptions");

export type ImageAlign = "left" | "center" | "right";

/** Uploads an image file and resolves to its public URL. */
export type UploadHandler = (file: File) => Promise<string>;

interface ImageResizeOptions extends Pick<
  PluginContext,
  "saveUndoState" | "focusSurface" | "setSelection" | "insertImage" | "onImagePaste" | "onHTMLPaste"
> {
  /** The editable element containing the images. */
  surface: HTMLElement;
  /** Where the selection box is mounted. */
  overlayHost: HTMLElement;
  /** The editor's main toolbar; its align buttons keep the image selected. */
  editorToolbar?: HTMLElement | null;
  onChange?: () => void;
  onSelectChange?: (img: HTMLImageElement | null) => void;
  getUploadHandler?: () => UploadHandler | null | undefined;
  onStatus?: (message: string) => void;
  renderIcon?: IconRenderer;
  /** Label lookup (defaults to English). */
  t?: Translate;
  /** Whether image selection and mutations are allowed (defaults to `true`). */
  isEditable?: () => boolean;
  /** Whether pasting or dropping image files is allowed (defaults to `true`). */
  canInsertImages?: () => boolean;
  /** Run an internal DOM/focus update without triggering an external blur/change. */
  withInternalFocus?: <T>(fn: () => T) => T;
  /** Capture the editor selection without relying on the document's global selection. */
  saveSelection?: () => Range | null;
}

export interface ImageResizeExtension {
  name: "imageResize";
  refreshLabels(): void;
  selectImage(img: HTMLImageElement): void;
  deselect(): void;
  applyAlignment(align: ImageAlign): void;
  applyWidth(width: string): void;
  getAlignment(): ImageAlign | null;
  insertImageFile(
    file: File,
    options?: { alt?: string; shouldInsert?: () => boolean },
  ): Promise<HTMLImageElement | null>;
  insertImageUrl(url: string, alt?: string): HTMLImageElement | null;
  getSelectedImage(): HTMLImageElement | null;
  destroy(): void;
}

interface DragState {
  handle: HTMLElement;
  pos: string;
  pointerId: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  maxWidth: number;
  ratio: number;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function isRemoteImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(url.pathname)
    );
  } catch {
    return false;
  }
}

export function createImageResizeExtension({
  saveUndoState,
  focusSurface,
  setSelection,
  insertImage,
  onImagePaste,
  onHTMLPaste,
  surface,
  overlayHost,
  editorToolbar,
  onChange,
  onSelectChange,
  getUploadHandler,
  onStatus,
  renderIcon = icon,
  t = defaultTranslate,
  isEditable = () => true,
  canInsertImages = () => true,
  withInternalFocus = (fn) => fn(),
  saveSelection,
}: ImageResizeOptions): ImageResizeExtension {
  let selectedImg: HTMLImageElement | null = null;
  let dragState: DragState | null = null;
  let altEditing = false;
  let destroyed = false;
  let statusTimer: ReturnType<typeof setTimeout> | undefined;
  let uploadStatus: "uploading" | "uploadFailed" | undefined;
  let uploadName = "";

  function showUploadStatus(status?: typeof uploadStatus) {
    uploadStatus = status;
    onStatus?.(status ? t(status, { name: uploadName || t("image") }) : "");
  }
  let latestUpload = 0;
  let draggingFromSurface = false;

  // Selection box & handles (inside overlayHost, outside contenteditable)
  const box = document.createElement("div");
  box.className = "ve-img-selection";
  box.hidden = true;

  const dimBadge = document.createElement("div");
  dimBadge.className = "ve-img-badge";
  dimBadge.hidden = true;
  box.appendChild(dimBadge);

  for (const { pos, cursor } of HANDLES) {
    const h = document.createElement("button");
    h.type = "button";
    h.setAttribute("form", "ve-no-form");
    h.tabIndex = -1;
    h.className = `ve-img-handle ve-img-handle--${pos}`;
    h.dataset.handle = pos;
    h.style.cursor = cursor;
    h.setAttribute("aria-label", t("resizeImage", { handle: handleLabel(pos, t) }));
    h.addEventListener("pointerdown", onHandlePointerDown);
    h.addEventListener("touchstart", preventTouchScroll, { passive: false });
    box.appendChild(h);
  }
  overlayHost.appendChild(box);

  // Floating image toolbar (native Popover API, top-layer)
  const toolbar = document.createElement("div");
  toolbar.className = "ve-popover ve-img-toolbar";
  toolbar.setAttribute("popover", "manual");
  toolbar.setAttribute("role", "toolbar");
  toolbar.setAttribute("aria-label", t("imageOptions"));
  overlayHost.appendChild(toolbar);

  function renderToolbar() {
    if (!selectedImg) return;

    if (altEditing) {
      toolbar.innerHTML = `
        <div role="group" class="ve-img-alt-form">
          <input type="text" form="ve-no-form" class="ve-input ve-input--sm" name="alt" placeholder="${escapeAttr(t("altInputPlaceholder"))}" value="${escapeAttr(selectedImg.getAttribute("alt") || "")}" />
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary" data-action="save-alt" title="${escapeAttr(t("saveAlt"))}">${renderIcon("check", 14)}</button>
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-action="cancel-alt" title="${escapeAttr(t("cancel"))}">${renderIcon("x", 14)}</button>
        </div>
      `;
      const input = toolbar.querySelector<HTMLInputElement>("input")!;
      const saveAlt = () => {
        if (!selectedImg || !isEditable()) return;
        saveUndoState();
        const val = input.value.trim();
        if (val) selectedImg.setAttribute("alt", val);
        else selectedImg.removeAttribute("alt");
        withInternalFocus(() => {
          altEditing = false;
          renderToolbar();
          positionOverlay();
          focusSurface();
        });
        onChange?.();
      };
      const cancelAlt = () => {
        withInternalFocus(() => {
          altEditing = false;
          renderToolbar();
          positionOverlay();
          focusSurface();
        });
      };
      toolbar.querySelector('[data-action="save-alt"]')!.addEventListener("click", saveAlt);
      toolbar.querySelector('[data-action="cancel-alt"]')!.addEventListener("click", cancelAlt);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (e.isComposing || e.keyCode === 229) return;
          saveAlt();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cancelAlt();
        }
      });
      requestAnimationFrame(() => input.focus());
      return;
    }

    const currentAlign = selectedImg.getAttribute("data-align") || inferAlign(selectedImg);
    const currentStyleWidth = selectedImg.style.width || "";

    toolbar.innerHTML = `
      <div class="ve-btn-group" role="group" aria-label="${escapeAttr(t("imageWidth"))}">
        ${WIDTH_PRESETS.map(
          (w) => `
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${currentStyleWidth === w ? "is-active" : ""}" data-width="${w}" title="${escapeAttr(t("widthPreset", { width: w }))}">${escapeAttr(t("widthPresetText", { width: w }))}</button>
        `,
        ).join("")}
      </div>
      <span class="ve-sep"></span>
      <div class="ve-btn-group" role="group" aria-label="${escapeAttr(t("imageAlignment"))}">
        <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "left" ? "is-active" : ""}" data-align="left" title="${escapeAttr(t("alignLeft"))}">${renderIcon("alignLeft", 14)}</button>
        <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "center" ? "is-active" : ""}" data-align="center" title="${escapeAttr(t("alignCenter"))}">${renderIcon("alignCenter", 14)}</button>
        <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "right" ? "is-active" : ""}" data-align="right" title="${escapeAttr(t("alignRight"))}">${renderIcon("alignRight", 14)}</button>
      </div>
      <span class="ve-sep"></span>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${selectedImg.getAttribute("alt") ? "is-active" : ""}" data-action="edit-alt" title="${escapeAttr(t("editAlt"))}">${escapeAttr(t("altButton"))}</button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--danger" data-action="delete" title="${escapeAttr(t("deleteImage"))}">${renderIcon("trash", 14)}</button>
    `;
  }

  toolbar.addEventListener("mousedown", (e) => {
    // Allow focusing the alt input, prevent stealing focus on buttons
    if ((e.target as Element).closest("input")) return;
    e.preventDefault();
  });

  toolbar.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest("button");
    if (!btn || !selectedImg) return;

    if (btn.dataset.width) {
      applyWidth(btn.dataset.width);
    } else if (btn.dataset.align) {
      applyAlignment(btn.dataset.align as ImageAlign);
    } else if (btn.dataset.action === "edit-alt") {
      altEditing = true;
      renderToolbar();
      positionOverlay();
    } else if (btn.dataset.action === "delete") {
      deleteSelectedImage();
    }
  });

  function inferAlign(img: HTMLImageElement): ImageAlign {
    if (img.style.marginLeft === "auto" && img.style.marginRight === "auto") return "center";
    if (img.style.marginLeft === "auto") return "right";
    return "left";
  }

  function applyWidth(widthValue: string) {
    if (!selectedImg || !isEditable()) return;
    saveUndoState();
    selectedImg.style.width = widthValue;
    selectedImg.style.height = "auto";
    selectedImg.removeAttribute("width");
    selectedImg.removeAttribute("height");
    renderToolbar();
    positionOverlay();
    onChange?.();
  }

  function applyAlignment(align: ImageAlign) {
    if (!selectedImg || !isEditable()) return;
    saveUndoState();
    selectedImg.setAttribute("data-align", align);
    selectedImg.style.display = "block";
    if (align === "center") {
      selectedImg.style.marginLeft = "auto";
      selectedImg.style.marginRight = "auto";
    } else if (align === "right") {
      selectedImg.style.marginLeft = "auto";
      selectedImg.style.marginRight = "0";
    } else {
      selectedImg.style.marginLeft = "0";
      selectedImg.style.marginRight = "auto";
    }
    renderToolbar();
    positionOverlay();
    onChange?.();
  }

  function deleteSelectedImage() {
    if (!selectedImg || !isEditable()) return;
    const img = selectedImg;
    saveUndoState();
    const parent = img.parentNode;
    deselect();
    img.remove();
    // Ensure empty paragraph still has a <br> sentinel
    if (
      parent instanceof Element &&
      parent !== surface &&
      !parent.textContent &&
      !parent.querySelector("img, br")
    ) {
      parent.appendChild(document.createElement("br"));
    }
    focusSurface();
    onChange?.();
  }

  function selectImage(img: HTMLImageElement) {
    if (destroyed || !isEditable() || !img || !surface.contains(img)) return;
    selectedImg = img;
    altEditing = false;
    box.hidden = false;
    renderToolbar();
    try {
      if (!toolbar.matches(":popover-open")) toolbar.showPopover();
    } catch {
      toolbar.hidden = false;
    }
    positionOverlay();
    requestAnimationFrame(() => {
      if (selectedImg) positionOverlay();
    });
    onSelectChange?.(selectedImg);
  }

  function deselect() {
    if (!selectedImg) return;
    endDrag({ commit: false });
    selectedImg = null;
    altEditing = false;
    box.hidden = true;
    dimBadge.hidden = true;
    try {
      if (toolbar.matches(":popover-open")) toolbar.hidePopover();
    } catch {
      toolbar.hidden = true;
    }
    onSelectChange?.(null);
  }

  function positionOverlay() {
    if (!selectedImg || !surface.contains(selectedImg)) {
      deselect();
      return;
    }
    const hostRect = overlayHost.getBoundingClientRect();
    const imgRect = selectedImg.getBoundingClientRect();

    // The box is absolutely positioned inside the scrollable stage, so add its scroll offset
    box.style.top = `${imgRect.top - hostRect.top - overlayHost.clientTop + overlayHost.scrollTop}px`;
    box.style.left = `${imgRect.left - hostRect.left - overlayHost.clientLeft + overlayHost.scrollLeft}px`;
    box.style.width = `${imgRect.width}px`;
    box.style.height = `${imgRect.height}px`;
    if (centerMobilePopup(toolbar, surface)) {
      if (!altEditing) keepResizeHandlesReachable();
      return;
    }
    toolbar.style.maxHeight = "";

    // Position top-layer popover cleanly above image, below if near top edge, or clamped inside visualViewport
    const viewport = window.visualViewport;
    const vpTop = viewport?.offsetTop ?? 0;
    const vpLeft = viewport?.offsetLeft ?? 0;
    const vpWidth = viewport?.width ?? window.innerWidth;
    const vpHeight = viewport?.height ?? window.innerHeight;
    const gap = popupGutter(toolbar);
    toolbar.style.maxWidth = `${Math.max(0, vpWidth - 2 * gap)}px`;
    const tbRect = toolbar.getBoundingClientRect();
    const minTop = vpTop + gap;
    const maxTop = Math.max(minTop, vpTop + vpHeight - tbRect.height - gap);
    let top = imgRect.top - tbRect.height - gap;
    if (top < minTop) {
      const below = imgRect.bottom + gap;
      top = below <= maxTop ? below : Math.max(minTop, Math.min(maxTop, imgRect.top + gap));
    } else if (top > maxTop) {
      top = maxTop;
    }
    const minLeft = vpLeft + gap;
    const maxLeft = Math.max(minLeft, vpLeft + vpWidth - tbRect.width - gap);
    let left = imgRect.left + imgRect.width / 2 - tbRect.width / 2;
    left = Math.max(minLeft, Math.min(left, maxLeft));

    toolbar.style.top = `${Math.round(top)}px`;
    toolbar.style.left = `${Math.round(left)}px`;
  }

  // Keep the mobile toolbar centered horizontally, but move it just far enough
  // vertically to leave the image handles available for a touch drag.
  function keepResizeHandlesReachable() {
    const top = Number.parseFloat(toolbar.style.top);
    const left = Number.parseFloat(toolbar.style.left);
    const height = toolbar.offsetHeight;
    const right = left + toolbar.offsetWidth;
    const handles = Array.from(box.querySelectorAll(".ve-img-handle"), (handle) =>
      handle.getBoundingClientRect(),
    ).filter((rect) => rect.right > left && rect.left < right);
    const gap = popupGutter(toolbar);
    const blocked = (y: number) =>
      handles.filter((rect) => rect.bottom > y - gap && rect.top < y + height + gap).length;
    let best = top;
    let fewest = blocked(top);
    if (!fewest) return;
    const viewport = window.visualViewport;
    const min = (viewport?.offsetTop ?? 0) + gap;
    const max = min + (viewport?.height ?? window.innerHeight) - height - 2 * gap;
    for (const rect of handles) {
      for (const y of [rect.top - height - gap, rect.bottom + gap]) {
        if (y < min || y > max) continue;
        const count = blocked(y);
        if (count < fewest || (count === fewest && Math.abs(y - top) < Math.abs(best - top))) {
          best = y;
          fewest = count;
        }
      }
    }
    toolbar.style.top = `${best}px`;
  }

  function onHandlePointerDown(e: PointerEvent) {
    if (!selectedImg || !isEditable()) return;
    e.preventDefault();
    e.stopPropagation();

    const handle = e.currentTarget as HTMLElement;
    const pos = handle.dataset.handle ?? "";
    const imgRect = selectedImg.getBoundingClientRect();
    const surfaceStyle = getComputedStyle(surface);
    const maxWidth = Math.max(
      MIN_WIDTH,
      surface.clientWidth -
        parseFloat(surfaceStyle.paddingLeft) -
        parseFloat(surfaceStyle.paddingRight),
    );
    const ratio =
      selectedImg.naturalWidth && selectedImg.naturalHeight
        ? selectedImg.naturalWidth / selectedImg.naturalHeight
        : imgRect.width / (imgRect.height || 1);

    // Record pre-resize state so Ctrl+Z reverts the resize.
    saveUndoState();

    dragState = {
      handle,
      pos,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: imgRect.width,
      startHeight: imgRect.height,
      maxWidth,
      ratio,
    };

    overlayHost.classList.add("is-resizing");
    toolbar.style.visibility = "hidden";
    window.addEventListener("touchmove", preventTouchScroll, { passive: false });
    handle.setPointerCapture(e.pointerId);
    handle.addEventListener("pointermove", onHandlePointerMove);
    handle.addEventListener("pointerup", onHandlePointerUp);
    handle.addEventListener("pointercancel", onHandlePointerUp);

    dimBadge.hidden = false;
    updateBadge(imgRect.width, imgRect.height, maxWidth);
  }

  function onHandlePointerMove(e: PointerEvent) {
    if (!dragState || !selectedImg) return;
    e.preventDefault();
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    const { pos, startWidth, startHeight, maxWidth, ratio } = dragState;

    let nextWidth = startWidth;
    if (pos.includes("e")) nextWidth = startWidth + dx;
    else if (pos.includes("w")) nextWidth = startWidth - dx;
    else if (pos === "s") nextWidth = (startHeight + dy) * ratio;
    else if (pos === "n") nextWidth = (startHeight - dy) * ratio;

    // Corner handles: respect whichever axis moved more noticeably
    if (pos === "se" || pos === "ne" || pos === "sw" || pos === "nw") {
      const xDelta = pos.includes("e") ? dx : -dx;
      const yDelta = pos.includes("s") ? dy : -dy;
      const wFromX = startWidth + xDelta;
      const wFromY = (startHeight + yDelta) * ratio;
      nextWidth = Math.abs(xDelta) >= Math.abs(yDelta * ratio) ? wFromX : wFromY;
    }

    nextWidth = Math.round(Math.max(MIN_WIDTH, Math.min(nextWidth, maxWidth)));
    const nextHeight = Math.round(nextWidth / ratio);

    selectedImg.style.width = `${nextWidth}px`;
    selectedImg.style.height = "auto";
    selectedImg.removeAttribute("width");
    selectedImg.removeAttribute("height");

    updateBadge(nextWidth, nextHeight, maxWidth);
    positionOverlay();
  }

  function preventTouchScroll(e: Event) {
    e.preventDefault();
  }

  function endDrag({ commit = true } = {}) {
    if (!dragState) return;
    const { handle, pointerId } = dragState;
    try {
      handle.releasePointerCapture(pointerId);
    } catch {
      // ignore if already released
    }
    handle.removeEventListener("pointermove", onHandlePointerMove);
    handle.removeEventListener("pointerup", onHandlePointerUp);
    handle.removeEventListener("pointercancel", onHandlePointerUp);
    window.removeEventListener("touchmove", preventTouchScroll);
    overlayHost.classList.remove("is-resizing");
    toolbar.style.visibility = "";
    dragState = null;
    dimBadge.hidden = true;
    if (commit) {
      renderToolbar();
      positionOverlay();
      onChange?.();
    }
  }

  function onHandlePointerUp() {
    endDrag({ commit: true });
  }

  function updateBadge(w: number, h: number, maxWidth: number) {
    const pct = Math.min(100, Math.round((w / maxWidth) * 100));
    dimBadge.textContent = t("imageSize", {
      width: Math.round(w),
      height: Math.round(h),
      percent: pct,
    });
  }

  // Click selection & outside dismissal
  function onSurfaceClick(e: MouseEvent) {
    if (!isEditable()) {
      if (selectedImg) deselect();
      return;
    }
    const img = (e.target as Element).closest("img");
    if (img && surface.contains(img)) {
      e.preventDefault();
      selectImage(img);
    } else if (selectedImg) {
      deselect();
    }
  }

  function onDocPointerDown(e: PointerEvent) {
    if (!selectedImg) return;
    const path = e.composedPath();
    if (path.includes(selectedImg) || path.includes(box) || path.includes(toolbar)) return;
    // Keep image selected when clicking alignment controls in the main editor toolbar
    if (editorToolbar && path.includes(editorToolbar)) {
      const alignBtn = (e.target as Element | null)?.closest("button[data-cmd^=align]");
      if (alignBtn) return;
    }
    deselect();
  }

  function onDocKeyDown(e: KeyboardEvent) {
    if (!selectedImg || altEditing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      deselect();
      focusSurface();
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      deleteSelectedImage();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const img = selectedImg;
      const range = document.createRange();
      if (e.key === "ArrowLeft") range.setStartBefore(img);
      else range.setStartAfter(img);
      range.collapse(true);
      deselect();
      setSelection(range);
      focusSurface();
    }
  }

  // Image upload / paste / drag-and-drop
  async function insertImageFile(
    file: File,
    options?: { alt?: string; shouldInsert?: () => boolean },
  ): Promise<HTMLImageElement | null> {
    if (destroyed || !isEditable() || !file || !file.type.startsWith("image/")) return null;
    const range =
      saveSelection?.() ??
      (() => {
        const selection = surface.ownerDocument.getSelection();
        return selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
      })();
    if (!range || !surface.contains(range.commonAncestorContainer)) return null;
    const initialContent = surface.innerHTML;
    const upload = ++latestUpload;
    const clearStatus = () => {
      if (upload === latestUpload) showUploadStatus();
    };
    clearTimeout(statusTimer);
    uploadName = file.name;
    showUploadStatus("uploading");
    try {
      const uploader = getUploadHandler?.();
      const src = uploader ? await uploader(file) : await fileToDataUrl(file);
      if (destroyed || options?.shouldInsert?.() === false) {
        if (!destroyed) clearStatus();
        return null;
      }
      if (!isEditable()) {
        clearStatus();
        return null;
      }
      if (
        !range.startContainer.isConnected ||
        !surface.contains(range.startContainer) ||
        surface.innerHTML !== initialContent
      ) {
        clearStatus();
        return null;
      }
      if (!src || !isSafeUrl(src, "image")) {
        throw new Error("Invalid image URL");
      }
      const alt = options?.alt ?? (file.name || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      setSelection(range);
      saveUndoState();
      const img = insertImage(src, { alt, style: "width: 75%; height: auto;" });
      clearStatus();
      onChange?.();
      if (img) {
        const selectNow = () => selectImage(img);
        if (img.complete) requestAnimationFrame(selectNow);
        else img.addEventListener("load", selectNow, { once: true });
      }
      return img;
    } catch {
      if (destroyed || upload !== latestUpload) return null;
      if (options?.shouldInsert?.() === false || surface.innerHTML !== initialContent) {
        clearStatus();
        return null;
      }
      showUploadStatus("uploadFailed");
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => showUploadStatus(), 3000);
      return null;
    }
  }

  function insertImageUrl(url: string, alt = ""): HTMLImageElement | null {
    if (destroyed || !isEditable() || !isSafeUrl(url, "image")) return null;
    saveUndoState();
    const img = insertImage(url.trim(), {
      alt: alt.trim(),
      style: "width: 75%; height: auto;",
    });
    onChange?.();
    if (img) {
      const selectNow = () => selectImage(img);
      if (img.complete) requestAnimationFrame(selectNow);
      else img.addEventListener("load", selectNow, { once: true });
    }
    return img;
  }

  const stopImagePaste = onImagePaste((file) => {
    if (!isEditable() || !canInsertImages()) return;
    void insertImageFile(file);
  });

  const stopHTMLPaste = onHTMLPaste((fragment) => {
    if (canInsertImages()) return;
    for (const img of fragment.querySelectorAll("img")) img.remove();
  });

  function onDragOver(e: DragEvent) {
    if (!isEditable() || !canInsertImages() || !e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    surface.classList.add("ve-drag-over");
  }

  function onDragLeave(e: DragEvent) {
    if (!surface.contains(e.relatedTarget as Node | null)) {
      surface.classList.remove("ve-drag-over");
    }
  }

  const onDragStart = () => {
    draggingFromSurface = true;
  };
  const onDragEnd = () => {
    draggingFromSurface = false;
  };

  function onDrop(e: DragEvent) {
    if (!(e.target instanceof Node) || !surface.contains(e.target)) return;
    surface.classList.remove("ve-drag-over");
    const dataTransfer = e.dataTransfer;
    if (!dataTransfer || draggingFromSurface) return;
    const files = Array.from(dataTransfer.files).filter((file) => file.type.startsWith("image/"));
    const html = dataTransfer.getData("text/html");
    const droppedText = getDroppedUri(dataTransfer) || dataTransfer.getData("text/plain").trim();
    const imageUrl = !files.length && !html.trim() && isRemoteImageUrl(droppedText);
    if (!files.length && !imageUrl) return;
    if (imageUrl && (!isEditable() || !canInsertImages())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!isEditable() || !canInsertImages()) return;
    const dropRange = getCaretRangeFromPoint(e.clientX, e.clientY, surface);
    if (dropRange) setSelection(dropRange);
    if (imageUrl) {
      insertImageUrl(droppedText);
      return;
    }
    deselect();
    void (async () => {
      for (const file of files) await insertImageFile(file);
    })();
  }

  const onViewportChange = () => {
    if (selectedImg) positionOverlay();
  };

  const ro = new ResizeObserver(() => {
    if (selectedImg) positionOverlay();
  });
  ro.observe(surface);

  surface.addEventListener("click", onSurfaceClick);
  surface.addEventListener("dragover", onDragOver);
  surface.addEventListener("dragstart", onDragStart);
  surface.addEventListener("dragend", onDragEnd);
  surface.addEventListener("dragleave", onDragLeave);
  // Capture before the engine's own listener on the editing surface.
  overlayHost.addEventListener("drop", onDrop, true);
  document.addEventListener("pointerdown", onDocPointerDown, true);
  document.addEventListener("keydown", onDocKeyDown, true);
  window.addEventListener("scroll", onViewportChange, true);
  window.addEventListener("resize", onViewportChange);
  window.visualViewport?.addEventListener("resize", onViewportChange);
  window.visualViewport?.addEventListener("scroll", onViewportChange);

  return {
    name: "imageResize",
    refreshLabels() {
      if (uploadStatus) showUploadStatus(uploadStatus);
      toolbar.setAttribute("aria-label", t("imageOptions"));
      for (const handle of box.querySelectorAll<HTMLButtonElement>("[data-handle]")) {
        handle.setAttribute(
          "aria-label",
          t("resizeImage", { handle: handleLabel(handle.dataset.handle ?? "", t) }),
        );
      }
      if (!selectedImg) return;
      if (!altEditing) {
        toolbar
          .querySelector<HTMLElement>('[role="group"]')
          ?.setAttribute("aria-label", t("imageWidth"));
        toolbar
          .querySelectorAll<HTMLElement>('[role="group"]')[1]
          ?.setAttribute("aria-label", t("imageAlignment"));
        for (const button of toolbar.querySelectorAll<HTMLButtonElement>("button")) {
          const width = button.dataset.width;
          const align = button.dataset.align;
          const action = button.dataset.action;
          if (width) {
            button.title = t("widthPreset", { width });
            button.textContent = t("widthPresetText", { width });
          } else if (align) button.title = t(`align${align[0].toUpperCase()}${align.slice(1)}`);
          else if (action === "edit-alt") button.title = t("editAlt");
          else if (action === "delete") button.title = t("deleteImage");
          if (action === "edit-alt") button.textContent = t("altButton");
        }
        return;
      }
      const input = toolbar.querySelector<HTMLInputElement>("input");
      if (input) input.placeholder = t("altInputPlaceholder");
      const save = toolbar.querySelector<HTMLElement>('[data-action="save-alt"]');
      const cancel = toolbar.querySelector<HTMLElement>('[data-action="cancel-alt"]');
      if (save) save.title = t("saveAlt");
      if (cancel) cancel.title = t("cancel");
    },
    selectImage,
    deselect,
    applyAlignment,
    applyWidth,
    getAlignment: () =>
      selectedImg
        ? (selectedImg.getAttribute("data-align") as ImageAlign | null) || inferAlign(selectedImg)
        : null,
    insertImageFile,
    insertImageUrl,
    getSelectedImage: () => selectedImg,
    destroy() {
      destroyed = true;
      clearTimeout(statusTimer);
      onStatus?.("");
      surface.classList.remove("ve-drag-over");
      deselect();
      ro.disconnect();
      surface.removeEventListener("click", onSurfaceClick);
      surface.removeEventListener("dragover", onDragOver);
      surface.removeEventListener("dragstart", onDragStart);
      surface.removeEventListener("dragend", onDragEnd);
      surface.removeEventListener("dragleave", onDragLeave);
      overlayHost.removeEventListener("drop", onDrop, true);
      stopImagePaste();
      stopHTMLPaste();
      document.removeEventListener("pointerdown", onDocPointerDown, true);
      document.removeEventListener("keydown", onDocKeyDown, true);
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
      window.visualViewport?.removeEventListener("resize", onViewportChange);
      window.visualViewport?.removeEventListener("scroll", onViewportChange);
      box.remove();
      toolbar.remove();
    },
  };
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
