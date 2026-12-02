/**
 * Built-in Image plugin: insert popover, file picker, upload (via `upload-url` or JS handler),
 * paste & drag-drop, TipTap-style resize handles, width presets, alignment, alt-text editing,
 * footer image count, and `IMG`/`FIGURE` sanitizer rules.
 */
import { applyLabels } from "../labels.js";
import type { VaniliaPlugin } from "../plugins.js";
import { isSafeUrl } from "../sanitizer.js";

const DEFAULT_MIN_WIDTH = 48;
const DEFAULT_WIDTH_PRESETS = ["25%", "50%", "75%", "100%"] as const;
const HANDLES = [
  { pos: "nw", cursor: "nwse-resize" },
  { pos: "ne", cursor: "nesw-resize" },
  { pos: "se", cursor: "nwse-resize" },
  { pos: "sw", cursor: "nesw-resize" },
  { pos: "w", cursor: "ew-resize" },
  { pos: "e", cursor: "ew-resize" },
] as const;

export type ImageAlign = "left" | "center" | "right";

/** Uploads an image file and resolves to its public URL. */
export type UploadHandler = (file: File) => Promise<string>;

export interface ImagePluginOptions {
  /** Custom upload handler `(file: File) => Promise<string>` returning an image URL. */
  upload?: UploadHandler;
  /** Default upload endpoint URL (can also be set with the `upload-url` attribute). */
  uploadUrl?: string;
  /** Preset width buttons in the floating image toolbar. */
  widthPresets?: readonly string[];
  /** Minimum image width in pixels while dragging handles. */
  minWidth?: number;
  /** Allow pasting image files from the clipboard (default: `true`). */
  allowPaste?: boolean;
  /** Allow dropping image files onto the editor (default: `true`). */
  allowDrop?: boolean;
}

/** Public methods returned by `editor.getPlugin("image")`. */
export interface ImagePluginApi {
  insertImage(url: string, alt?: string): HTMLImageElement | null;
  insertImageFile(file: File): Promise<HTMLImageElement | null>;
  openPopover(): void;
  closePopover(): void;
  selectImage(img: HTMLImageElement): void;
  deselect(): void;
  getSelectedImage(): HTMLImageElement | null;
  setAlignment(align: ImageAlign): void;
  getAlignment(): ImageAlign | null;
  setWidth(width: string): void;
  setUpload(handler: UploadHandler): void;
  unsetUpload(): void;
  getUpload(): UploadHandler | null;
  setUploadUrl(url: string): void;
  unsetUploadUrl(): void;
  getUploadUrl(): string | null;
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

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inferAlign(img: HTMLImageElement): ImageAlign {
  if (img.style.marginLeft === "auto" && img.style.marginRight === "auto") return "center";
  if (img.style.marginLeft === "auto") return "right";
  return "left";
}

function createUrlUploadHandler(uploadUrl: string): UploadHandler {
  return async (file: File) => {
    const resp = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`Upload failed (${resp.status})${text ? `: ${text}` : ""}`);
    }
    const data = (await resp.json()) as { url?: unknown } | null;
    if (typeof data?.url !== "string" || !data.url) {
      throw new Error("Upload endpoint did not return { url }");
    }
    return data.url;
  };
}

/** Create the built-in image plugin, optionally configured with upload and resize options. */
export function imagePlugin(options: ImagePluginOptions = {}): VaniliaPlugin<ImagePluginApi> {
  const minWidth = options.minWidth ?? DEFAULT_MIN_WIDTH;
  const widthPresets = options.widthPresets?.length
    ? [...options.widthPresets]
    : [...DEFAULT_WIDTH_PRESETS];
  const allowPaste = options.allowPaste ?? true;
  const allowDrop = options.allowDrop ?? true;

  return {
    name: "image",
    sanitize: {
      tags: ["IMG", "FIGURE", "FIGCAPTION"],
      attrs: {
        IMG: ["src", "alt", "title", "width", "height", "data-align", "data-width"],
      },
    },
    buttons: [
      {
        name: "image",
        labelKey: "image",
        icon: "image",
        run(editor) {
          editor.getPlugin("image")?.openPopover();
        },
      },
    ],
    commands: {
      insertImage: {
        run(editor, arg) {
          const api = editor.getPlugin("image");
          if (!api) return;
          if (typeof arg === "string") {
            api.insertImage(arg);
          } else if (arg && typeof arg === "object" && "url" in arg) {
            const { url, alt } = arg as { url: string; alt?: string };
            if (typeof url === "string") api.insertImage(url, typeof alt === "string" ? alt : "");
          }
        },
      },
    },
    setup(ctx) {
      const { editor, squire, root, surface, overlayHost, toolbar: editorToolbar } = ctx;

      // Disable Squire's built-in DOM-polluting image resizer cleanly
      if (squire._imageResizer && typeof squire._imageResizer.destroy === "function") {
        squire._imageResizer.destroy();
      }

      let uploadHandler: UploadHandler | null = options.upload ?? null;
      let defaultUploadUrl: string | null = options.uploadUrl ?? null;
      let selectedImg: HTMLImageElement | null = null;
      let dragState: DragState | null = null;
      let altEditing = false;
      let savedRange: Range | null = null;

      // Hidden file input & insert image popover
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.setAttribute("form", "ve-no-form");
      fileInput.accept = "image/*";
      fileInput.hidden = true;
      fileInput.setAttribute("data-file-input", "");

      const imagePopover = document.createElement("div");
      imagePopover.className = "ve-popover ve-form-popover";
      imagePopover.setAttribute("popover", "auto");
      imagePopover.setAttribute("data-image-popover", "");
      imagePopover.innerHTML = `
        <div role="group" class="ve-popover-form" data-image-form>
          <div class="ve-upload-row">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--text ve-btn--upload" data-pick-file>
              ${ctx.icon("upload", 15)}
              <span data-ve-text="chooseImageFile"></span>
            </button>
          </div>
          <div class="ve-divider-label"><span data-ve-text="orPasteUrl"></span></div>
          <label class="ve-field">
            <span data-ve-text="imageUrl"></span>
            <input type="url" form="ve-no-form" class="ve-input" name="src" data-ve-placeholder="imageUrlPlaceholder" required />
          </label>
          <label class="ve-field">
            <span data-ve-text="altText"></span>
            <input type="text" form="ve-no-form" class="ve-input" name="alt" data-ve-placeholder="altTextPlaceholder" />
          </label>
          <div class="ve-popover-actions">
            <span class="ve-spacer"></span>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-insert-image data-ve-text="insert"></button>
          </div>
        </div>
      `;
      applyLabels(imagePopover, ctx.t);
      root.append(fileInput, imagePopover);

      // Selection box & handles (inside overlayHost, outside contenteditable)
      const box = document.createElement("div");
      box.className = "ve-img-selection";
      box.hidden = true;

      const dimBadge = document.createElement("div");
      dimBadge.className = "ve-img-badge";
      dimBadge.hidden = true;
      box.appendChild(dimBadge);

      const handleButtons: HTMLButtonElement[] = [];
      for (const { pos, cursor } of HANDLES) {
        const h = document.createElement("button");
        h.type = "button";
        h.setAttribute("form", "ve-no-form");
        h.tabIndex = -1;
        h.className = `ve-img-handle ve-img-handle--${pos}`;
        h.dataset.handle = pos;
        h.style.cursor = cursor;
        h.setAttribute("aria-label", ctx.t("resizeImage", { handle: pos }));
        h.addEventListener("pointerdown", onHandlePointerDown);
        h.addEventListener("touchstart", preventTouchScroll, { passive: false });
        box.appendChild(h);
        handleButtons.push(h);
      }
      overlayHost.appendChild(box);

      // Floating image toolbar (native Popover API, top-layer)
      const imgToolbar = document.createElement("div");
      imgToolbar.className = "ve-popover ve-img-toolbar";
      imgToolbar.setAttribute("popover", "manual");
      imgToolbar.setAttribute("role", "toolbar");
      imgToolbar.setAttribute("aria-label", ctx.t("imageOptions"));
      overlayHost.appendChild(imgToolbar);

      function getEffectiveUploadUrl(): string | null {
        const attr = editor.getAttribute("upload-url")?.trim();
        return attr || defaultUploadUrl;
      }

      function resolveUploadHandler(): UploadHandler | null {
        if (uploadHandler) return uploadHandler;
        const url = getEffectiveUploadUrl();
        return url ? createUrlUploadHandler(url) : null;
      }

      function syncImageMetric() {
        const count = surface.querySelectorAll("img").length;
        ctx.setMetric("images", count ? ctx.t("imageCount", { count }) : "");
      }

      function renderToolbar() {
        if (!selectedImg) return;

        if (altEditing) {
          imgToolbar.innerHTML = `
            <div role="group" class="ve-img-alt-form">
              <input type="text" form="ve-no-form" class="ve-input ve-input--sm" name="alt" placeholder="${escapeAttr(ctx.t("altInputPlaceholder"))}" value="${escapeAttr(selectedImg.getAttribute("alt") || "")}" />
              <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary" data-action="save-alt" title="${escapeAttr(ctx.t("saveAlt"))}">${ctx.icon("check", 14)}</button>
              <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-action="cancel-alt" title="${escapeAttr(ctx.t("cancel"))}">${ctx.icon("x", 14)}</button>
            </div>
          `;
          const input = imgToolbar.querySelector<HTMLInputElement>("input")!;
          const saveAlt = () => {
            if (!selectedImg || !ctx.isEditable()) return;
            squire.saveUndoState();
            const val = input.value.trim();
            if (val) selectedImg.setAttribute("alt", val);
            else selectedImg.removeAttribute("alt");
            ctx.withInternalFocus(() => {
              altEditing = false;
              renderToolbar();
              positionOverlay();
              squire.focus();
            });
            ctx.notifyChange();
          };
          const cancelAlt = () => {
            ctx.withInternalFocus(() => {
              altEditing = false;
              renderToolbar();
              positionOverlay();
              squire.focus();
            });
          };
          imgToolbar.querySelector('[data-action="save-alt"]')!.addEventListener("click", saveAlt);
          imgToolbar
            .querySelector('[data-action="cancel-alt"]')!
            .addEventListener("click", cancelAlt);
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

        imgToolbar.innerHTML = `
          <div class="ve-btn-group" role="group" aria-label="${escapeAttr(ctx.t("imageWidth"))}">
            ${widthPresets
              .map(
                (w) => `
              <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${currentStyleWidth === w ? "is-active" : ""}" data-width="${w}" title="${escapeAttr(ctx.t("widthPreset", { width: w }))}">${w}</button>
            `,
              )
              .join("")}
          </div>
          <span class="ve-sep"></span>
          <div class="ve-btn-group" role="group" aria-label="${escapeAttr(ctx.t("imageAlignment"))}">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "left" ? "is-active" : ""}" data-align="left" title="${escapeAttr(ctx.t("alignLeft"))}">${ctx.icon("alignLeft", 14)}</button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "center" ? "is-active" : ""}" data-align="center" title="${escapeAttr(ctx.t("alignCenter"))}">${ctx.icon("alignCenter", 14)}</button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "right" ? "is-active" : ""}" data-align="right" title="${escapeAttr(ctx.t("alignRight"))}">${ctx.icon("alignRight", 14)}</button>
          </div>
          <span class="ve-sep"></span>
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${selectedImg.getAttribute("alt") ? "is-active" : ""}" data-action="edit-alt" title="${escapeAttr(ctx.t("editAlt"))}">${escapeAttr(ctx.t("altButton"))}</button>
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--danger" data-action="delete" title="${escapeAttr(ctx.t("deleteImage"))}">${ctx.icon("trash", 14)}</button>
        `;
      }

      imgToolbar.addEventListener("mousedown", (e) => {
        if ((e.target as Element).closest("input")) return;
        e.preventDefault();
      });

      imgToolbar.addEventListener("click", (e) => {
        const btn = (e.target as Element).closest<HTMLButtonElement>("button");
        if (!btn || !selectedImg) return;

        if (btn.dataset.width) {
          setWidth(btn.dataset.width);
        } else if (btn.dataset.align) {
          setAlignment(btn.dataset.align as ImageAlign);
        } else if (btn.dataset.action === "edit-alt") {
          altEditing = true;
          renderToolbar();
          positionOverlay();
        } else if (btn.dataset.action === "delete") {
          deleteSelectedImage();
        }
      });

      function setWidth(widthValue: string) {
        if (!selectedImg || !ctx.isEditable()) return;
        squire.saveUndoState();
        selectedImg.style.width = widthValue;
        selectedImg.style.height = "auto";
        selectedImg.removeAttribute("width");
        selectedImg.removeAttribute("height");
        renderToolbar();
        positionOverlay();
        ctx.notifyChange();
      }

      function setAlignment(align: ImageAlign) {
        if (!selectedImg || !ctx.isEditable()) return;
        squire.saveUndoState();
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
        ctx.notifyChange();
      }

      function getAlignment(): ImageAlign | null {
        if (!selectedImg) return null;
        return (
          (selectedImg.getAttribute("data-align") as ImageAlign | null) || inferAlign(selectedImg)
        );
      }

      function deleteSelectedImage() {
        if (!selectedImg || !ctx.isEditable()) return;
        const img = selectedImg;
        squire.saveUndoState();
        const parent = img.parentNode;
        deselect();
        img.remove();
        if (
          parent instanceof Element &&
          parent !== surface &&
          !parent.textContent &&
          !parent.querySelector("img, br")
        ) {
          parent.appendChild(document.createElement("br"));
        }
        squire.focus();
        ctx.notifyChange();
      }

      function selectImage(img: HTMLImageElement) {
        if (!ctx.isEditable() || !img || !surface.contains(img)) return;
        selectedImg = img;
        altEditing = false;
        box.hidden = false;
        renderToolbar();
        try {
          if (!imgToolbar.matches(":popover-open")) imgToolbar.showPopover();
        } catch {
          imgToolbar.hidden = false;
        }
        positionOverlay();
        requestAnimationFrame(() => {
          if (selectedImg) positionOverlay();
        });
        ctx.syncUI();
      }

      function deselect() {
        if (!selectedImg) return;
        endDrag({ commit: false });
        selectedImg = null;
        altEditing = false;
        box.hidden = true;
        dimBadge.hidden = true;
        try {
          if (imgToolbar.matches(":popover-open")) imgToolbar.hidePopover();
        } catch {
          imgToolbar.hidden = true;
        }
        ctx.syncUI();
      }

      function positionOverlay() {
        if (!selectedImg || !surface.contains(selectedImg)) {
          deselect();
          return;
        }
        const hostRect = overlayHost.getBoundingClientRect();
        const imgRect = selectedImg.getBoundingClientRect();

        box.style.top = `${imgRect.top - hostRect.top - overlayHost.clientTop + overlayHost.scrollTop}px`;
        box.style.left = `${imgRect.left - hostRect.left - overlayHost.clientLeft + overlayHost.scrollLeft}px`;
        box.style.width = `${imgRect.width}px`;
        box.style.height = `${imgRect.height}px`;

        const viewport = window.visualViewport;
        const vpTop = viewport?.offsetTop ?? 0;
        const vpLeft = viewport?.offsetLeft ?? 0;
        const vpWidth = viewport?.width ?? window.innerWidth;
        const vpHeight = viewport?.height ?? window.innerHeight;
        imgToolbar.style.maxWidth = `${Math.max(0, Math.round(vpWidth - 16))}px`;
        const tbRect = imgToolbar.getBoundingClientRect();
        const gap = 8;
        const minTop = vpTop + 8;
        const maxTop = Math.max(minTop, vpTop + vpHeight - tbRect.height - 8);
        let top = imgRect.top - tbRect.height - gap;
        if (top < minTop) {
          const below = imgRect.bottom + gap;
          top = below <= maxTop ? below : Math.max(minTop, Math.min(maxTop, imgRect.top + 8));
        } else if (top > maxTop) {
          top = maxTop;
        }
        const minLeft = vpLeft + 8;
        const maxLeft = Math.max(minLeft, vpLeft + vpWidth - tbRect.width - 8);
        let left = imgRect.left + imgRect.width / 2 - tbRect.width / 2;
        left = Math.max(minLeft, Math.min(left, maxLeft));

        imgToolbar.style.top = `${Math.round(top)}px`;
        imgToolbar.style.left = `${Math.round(left)}px`;
      }

      function onHandlePointerDown(e: PointerEvent) {
        if (!selectedImg || !ctx.isEditable()) return;
        e.preventDefault();
        e.stopPropagation();

        const handle = e.currentTarget as HTMLElement;
        const pos = handle.dataset.handle ?? "";
        const imgRect = selectedImg.getBoundingClientRect();
        const surfaceStyle = getComputedStyle(surface);
        const maxWidth = Math.max(
          minWidth,
          surface.clientWidth -
            parseFloat(surfaceStyle.paddingLeft) -
            parseFloat(surfaceStyle.paddingRight),
        );
        const ratio =
          selectedImg.naturalWidth && selectedImg.naturalHeight
            ? selectedImg.naturalWidth / selectedImg.naturalHeight
            : imgRect.width / (imgRect.height || 1);

        squire.saveUndoState();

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
        imgToolbar.style.visibility = "hidden";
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

        if (pos === "se" || pos === "ne" || pos === "sw" || pos === "nw") {
          const xDelta = pos.includes("e") ? dx : -dx;
          const yDelta = pos.includes("s") ? dy : -dy;
          const wFromX = startWidth + xDelta;
          const wFromY = (startHeight + yDelta) * ratio;
          nextWidth = Math.abs(xDelta) >= Math.abs(yDelta * ratio) ? wFromX : wFromY;
        }

        nextWidth = Math.round(Math.max(minWidth, Math.min(nextWidth, maxWidth)));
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
        imgToolbar.style.visibility = "";
        dragState = null;
        dimBadge.hidden = true;
        if (commit) {
          renderToolbar();
          positionOverlay();
          ctx.notifyChange();
        }
      }

      function onHandlePointerUp() {
        endDrag({ commit: true });
      }

      function updateBadge(w: number, h: number, maxWidth: number) {
        const pct = Math.min(100, Math.round((w / maxWidth) * 100));
        dimBadge.textContent = ctx.t("imageSize", {
          width: Math.round(w),
          height: Math.round(h),
          percent: pct,
        });
      }

      // Insert image helpers
      async function insertImageFile(file: File): Promise<HTMLImageElement | null> {
        if (!ctx.isEditable() || !file || !file.type.startsWith("image/")) return null;
        ctx.setStatus(ctx.t("uploading", { name: file.name || "image" }));
        try {
          const uploader = resolveUploadHandler();
          const src = uploader ? await uploader(file) : await fileToDataUrl(file);
          if (!src || !isSafeUrl(src, "image")) {
            throw new Error("Image URL rejected by sanitizer");
          }
          const alt = (file.name || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
          const img = squire.insertImage(src, { alt, style: "width: 75%; height: auto;" });
          ctx.setStatus("");
          ctx.notifyChange();
          if (img) {
            selectImage(img);
            if (!img.complete) {
              img.addEventListener(
                "load",
                () => {
                  if (selectedImg === img) positionOverlay();
                },
                { once: true },
              );
            }
          }
          return img;
        } catch (err) {
          ctx.setStatus((err instanceof Error && err.message) || ctx.t("uploadFailed"));
          setTimeout(() => ctx.setStatus(""), 3000);
          return null;
        }
      }

      function insertImage(url: string, alt = ""): HTMLImageElement | null {
        if (!ctx.isEditable() || !isSafeUrl(url, "image")) return null;
        const img = squire.insertImage(url.trim(), {
          alt: alt.trim(),
          style: "width: 75%; height: auto;",
        });
        ctx.notifyChange();
        if (img) {
          selectImage(img);
          if (!img.complete) {
            img.addEventListener(
              "load",
              () => {
                if (selectedImg === img) positionOverlay();
              },
              { once: true },
            );
          }
        }
        return img;
      }

      // Popover handlers
      const imageGroup = imagePopover.querySelector<HTMLElement>("[data-image-form]")!;
      const srcInput = imageGroup.querySelector<HTMLInputElement>('input[name="src"]')!;
      const altInput = imageGroup.querySelector<HTMLInputElement>('input[name="alt"]')!;
      const insertImageBtn = imagePopover.querySelector<HTMLButtonElement>("[data-insert-image]")!;

      function openPopover() {
        if (!ctx.isEditable()) return;
        savedRange = ctx.saveSelection();
        srcInput.value = "";
        altInput.value = "";
        ctx.showPopover(imagePopover, editorToolbar.querySelector('[data-cmd="image"]'));
        requestAnimationFrame(() => srcInput.focus({ preventScroll: true }));
      }

      function closePopover() {
        ctx.withInternalFocus(() => {
          ctx.hidePopover(imagePopover);
          ctx.restoreSelection(savedRange);
          savedRange = null;
        });
      }

      const submitImage = () => {
        if (!srcInput.reportValidity()) return;
        const src = srcInput.value.trim();
        const alt = altInput.value.trim();
        if (!isSafeUrl(src, "image")) return;
        ctx.withInternalFocus(() => {
          ctx.hidePopover(imagePopover);
          ctx.restoreSelection(savedRange);
          savedRange = null;
        });
        insertImage(src, alt);
        srcInput.value = "";
        altInput.value = "";
      };

      insertImageBtn.addEventListener("click", submitImage);
      imageGroup.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.target === srcInput || e.target === altInput)) {
          e.preventDefault();
          if (e.isComposing || e.keyCode === 229) return;
          submitImage();
        }
      });

      imagePopover.querySelector("[data-pick-file]")!.addEventListener("click", () => {
        ctx.withInternalFocus(() => {
          ctx.hidePopover(imagePopover);
          fileInput.value = "";
          fileInput.click();
        });
      });

      imagePopover.querySelector("[data-close-popover]")!.addEventListener("click", closePopover);

      fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        ctx.restoreSelection(savedRange);
        savedRange = null;
        void insertImageFile(file);
      });

      // Surface, document, paste & drop listeners
      function findImageOnlyBlock(): HTMLImageElement | null {
        const node = squire.getSelection()?.commonAncestorContainer;
        const el = node instanceof Element ? node : node?.parentElement;
        const block = el?.closest("p, div, figure");
        if (!block || block === surface || !surface.contains(block)) return null;
        const imgs = block.querySelectorAll("img");
        if (imgs.length === 1 && !(block.textContent || "").trim()) return imgs[0];
        return null;
      }

      function onSurfaceClick(e: MouseEvent) {
        if (!ctx.isEditable()) {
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
        if (path.includes(selectedImg) || path.includes(box) || path.includes(imgToolbar)) return;
        if (path.includes(editorToolbar)) {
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
          squire.focus();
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
          squire.setSelection(range).focus();
        }
      }

      function onPasteImage(e: Event) {
        if (!allowPaste || !ctx.isEditable()) return;
        const items = (e as CustomEvent<{ clipboardData?: DataTransfer }>).detail?.clipboardData
          ?.items;
        if (!items) return;
        for (const item of items) {
          if (item.type && item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              void insertImageFile(file);
              return;
            }
          }
        }
      }

      function onDragOver(e: DragEvent) {
        if (!allowDrop || !ctx.isEditable() || !e.dataTransfer?.types?.includes("Files")) return;
        e.preventDefault();
        surface.classList.add("ve-drag-over");
      }

      function onDragLeave(e: DragEvent) {
        if (!surface.contains(e.relatedTarget as Node | null)) {
          surface.classList.remove("ve-drag-over");
        }
      }

      function onDrop(e: DragEvent) {
        surface.classList.remove("ve-drag-over");
        const files = Array.from(e.dataTransfer?.files || []).filter((f) =>
          f.type.startsWith("image/"),
        );
        if (!files.length) return;
        e.preventDefault();
        e.stopPropagation();
        if (!allowDrop || !ctx.isEditable()) return;
        deselect();
        for (const file of files) {
          void insertImageFile(file);
        }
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
      surface.addEventListener("dragleave", onDragLeave);
      surface.addEventListener("drop", onDrop);
      squire.addEventListener("pasteImage", onPasteImage);
      document.addEventListener("pointerdown", onDocPointerDown, true);
      document.addEventListener("keydown", onDocKeyDown, true);
      window.addEventListener("scroll", onViewportChange, true);
      window.addEventListener("resize", onViewportChange);
      window.visualViewport?.addEventListener("resize", onViewportChange);
      window.visualViewport?.addEventListener("scroll", onViewportChange);

      // Plugin context hooks (auto-cleaned on destroy)
      ctx.onBeforeExec((command) => {
        if (command === "alignLeft" || command === "alignCenter" || command === "alignRight") {
          const align: ImageAlign =
            command === "alignCenter" ? "center" : command === "alignRight" ? "right" : "left";
          const targetImg = selectedImg || findImageOnlyBlock();
          if (targetImg) {
            if (!selectedImg) selectImage(targetImg);
            setAlignment(align);
            return true;
          }
        }
        return false;
      });

      ctx.onActiveState(() => {
        const align = getAlignment();
        if (!align) return;
        return {
          alignLeft: align === "left",
          alignCenter: align === "center",
          alignRight: align === "right",
        };
      });

      ctx.onEditableChange(() => {
        if (!ctx.isEditable()) deselect();
      });

      ctx.onContentChange(() => {
        if (selectedImg && !surface.contains(selectedImg)) deselect();
        syncImageMetric();
      });

      ctx.onRefresh(() => {
        applyLabels(imagePopover, ctx.t);
        imgToolbar.setAttribute("aria-label", ctx.t("imageOptions"));
        for (const h of handleButtons) {
          h.setAttribute("aria-label", ctx.t("resizeImage", { handle: h.dataset.handle ?? "" }));
        }
        if (selectedImg) renderToolbar();
        syncImageMetric();
      });

      syncImageMetric();

      const api: ImagePluginApi = {
        insertImage,
        insertImageFile,
        openPopover,
        closePopover,
        selectImage,
        deselect,
        getSelectedImage: () => selectedImg,
        setAlignment,
        getAlignment,
        setWidth,
        setUpload(handler: UploadHandler) {
          if (typeof handler !== "function") {
            throw new TypeError("setUpload() requires a function. Use unsetUpload() to clear.");
          }
          uploadHandler = handler;
        },
        unsetUpload() {
          uploadHandler = null;
        },
        getUpload: () => uploadHandler,
        setUploadUrl(url: string) {
          editor.setAttribute("upload-url", url);
        },
        unsetUploadUrl() {
          defaultUploadUrl = null;
          editor.removeAttribute("upload-url");
        },
        getUploadUrl: () => getEffectiveUploadUrl(),
      };

      return {
        api,
        destroy() {
          deselect();
          ctx.hidePopover(imagePopover);
          ctx.setMetric("images", "");
          ro.disconnect();
          surface.removeEventListener("click", onSurfaceClick);
          surface.removeEventListener("dragover", onDragOver);
          surface.removeEventListener("dragleave", onDragLeave);
          surface.removeEventListener("drop", onDrop);
          squire.removeEventListener("pasteImage", onPasteImage);
          document.removeEventListener("pointerdown", onDocPointerDown, true);
          document.removeEventListener("keydown", onDocKeyDown, true);
          window.removeEventListener("scroll", onViewportChange, true);
          window.removeEventListener("resize", onViewportChange);
          window.visualViewport?.removeEventListener("resize", onViewportChange);
          window.visualViewport?.removeEventListener("scroll", onViewportChange);
          box.remove();
          imgToolbar.remove();
          imagePopover.remove();
          fileInput.remove();
        },
      };
    },
  };
}
