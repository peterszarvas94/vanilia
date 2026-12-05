/**
 * Built-in Image plugin: insert popover, file picker, upload (via `upload-url` or a JS
 * handler), paste & drag-drop, TipTap-style resize handles, width presets, alignment,
 * alt-text editing and footer image count.
 */
import { applyLabels } from "../labels.js";
import type { VaniliaPlugin } from "../plugins.js";
import { isSafeUrl } from "../sanitizer.js";
import { bindResourceControls, labelResourcePopover } from "./resource-popover.js";
import {
  createImageResizeExtension,
  type ImageAlign,
  type UploadHandler,
} from "../extensions/image-resize.js";

/**
 * Public methods returned by `editor.getPlugin("image")`.
 * @pluginApi image
 */
export interface ImagePluginApi {
  /** Insert an image by URL at the cursor. */
  insertImage(url: string, alt?: string): HTMLImageElement | null;
  /** Upload or inline a file, then insert it. */
  insertImageFile(file: File): Promise<HTMLImageElement | null>;
  /** Open the image insertion popover. */
  openPopover(): void;
  /** Close the image insertion popover. */
  closePopover(): void;
  /** Select an image for editing. */
  selectImage(img: HTMLImageElement): void;
  /** Clear the image selection. */
  deselect(): void;
  /** Get the selected image, or `null`. */
  getSelectedImage(): HTMLImageElement | null;
  /** Set the selected image's alignment. */
  setAlignment(align: ImageAlign): void;
  /** Get the selected image's alignment, or `null` if none is selected. */
  getAlignment(): ImageAlign | null;
  /** Set the selected image's width. */
  setWidth(width: string): void;
  /** Set an upload handler that takes priority over `editor.onImageUpload` and `upload-url`. */
  setUpload(handler: UploadHandler): void;
  /** Remove the plugin's upload override. */
  unsetUpload(): void;
  /** Get the effective upload handler, or `null` when files are inlined. */
  getUpload(): UploadHandler | null;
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

/** Create the built-in image plugin. */
export function imagePlugin(): VaniliaPlugin<ImagePluginApi> {
  return {
    name: "image",
    defaultEnabled: true,
    buttons: {
      image: {
        label: "image",
        icon: "image",
        run(editor) {
          editor.getPlugin("image")?.openPopover();
        },
      },
    },
    setup(ctx) {
      const { editor, surface, root, toolbar } = ctx;

      let uploadOverride: UploadHandler | null = null;
      let savedRange: Range | null = null;
      let uploadAttempt = 0;
      let uploading = false;
      let statusLabel: "uploading" | "uploadFailed" | null = null;
      let statusVars: { name?: string } = {};

      const resolveUpload = (): UploadHandler | null => {
        if (uploadOverride) return uploadOverride;
        if (typeof editor.onImageUpload === "function") return editor.onImageUpload;
        const uploadUrl = editor.getAttribute("upload-url");
        return uploadUrl ? createUrlUploadHandler(uploadUrl) : null;
      };

      const extension = createImageResizeExtension({
        saveUndoState: ctx.saveUndoState,
        focusSurface: ctx.focusSurface,
        saveSelection: ctx.saveSelection,
        setSelection: ctx.setSelection,
        insertImage: ctx.insertImage,
        onImagePaste: ctx.onImagePaste,
        onHTMLPaste: ctx.onHTMLPaste,
        surface,
        overlayHost: ctx.overlayHost,
        editorToolbar: toolbar,
        onChange: () => ctx.notifyChange(),
        onSelectChange: () => ctx.syncUI(),
        getUploadHandler: () => resolveUpload(),
        isEditable: () => ctx.isEditable(),
        canInsertImages: () => {
          if (ctx.isDisabled() || ctx.isReadOnly()) return false;
          if (editor.getAttribute("toolbar")?.trim() === "none") return true;
          return (
            editor.toolbar.includes("image") ||
            (editor.getPlugins().includes("bubbleMenu") && editor.bubbleMenu.includes("image"))
          );
        },
        withInternalFocus: (fn) => ctx.withInternalFocus(fn),
        renderIcon: ctx.icon,
        t: ctx.t,
        onStatus: (msg) => {
          if (!uploading) ctx.setStatus(msg);
        },
      });
      ctx.onRefresh(() => extension.refreshLabels());

      const popover = document.createElement("dialog");
      popover.className = "ve-popover ve-form-popover";
      popover.setAttribute("popover", "auto");
      popover.setAttribute("data-image-popover", "");
      popover.innerHTML = `
        <div class="ve-popover-form" data-image-form>
          <h2 class="ve-popover-title" data-ve-text="insertImage"></h2>
          <fieldset class="ve-popover-fields">
            <label class="ve-field">
              <span data-ve-text="chooseImageFile"></span>
              <span class="ve-input ve-file-control">
                <span class="ve-file-button" data-ve-text="chooseFile"></span>
                <span class="ve-file-name" aria-hidden="true"></span>
                <input type="file" form="ve-no-form" class="ve-file-input" accept="image/*" />
              </span>
            </label>
            <div class="ve-divider-label" data-ve-text="orPasteUrl"></div>
            <label class="ve-field">
              <span data-ve-text="imageUrl"></span>
              <input type="text" form="ve-no-form" inputmode="url" class="ve-input" name="src" data-ve-placeholder="imageUrlPlaceholder" />
            </label>
            <label class="ve-field">
              <span data-ve-text="altText"></span>
              <input type="text" form="ve-no-form" class="ve-input" name="alt" data-ve-placeholder="altTextPlaceholder" />
            </label>
          </fieldset>
          <div class="ve-popover-status" role="status"></div>
          <div class="ve-popover-actions">
            <span class="ve-spacer"></span>
            <button type="button" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-insert-image data-ve-text="insert"></button>
          </div>
        </div>
      `;
      applyLabels(popover, ctx.t);
      labelResourcePopover(popover, popover.querySelector("h2")!);
      root.append(popover);

      const fields = popover.querySelector("fieldset")!;
      const fileInput = popover.querySelector<HTMLInputElement>('input[type="file"]')!;
      const fileName = popover.querySelector<HTMLElement>(".ve-file-name")!;
      const srcInput = popover.querySelector<HTMLInputElement>('input[name="src"]')!;
      const altInput = popover.querySelector<HTMLInputElement>('input[name="alt"]')!;
      const insertBtn = popover.querySelector<HTMLButtonElement>("[data-insert-image]")!;
      const status = popover.querySelector<HTMLElement>("[role=status]")!;

      function syncFileName() {
        fileName.textContent = fileInput.files?.[0]?.name ?? ctx.t("noFileChosen");
      }

      function setStatusLabel(
        label: "uploading" | "uploadFailed" | null,
        vars: { name?: string } = {},
      ) {
        statusLabel = label;
        statusVars = vars;
        status.textContent = label ? ctx.t(label, vars) : "";
      }

      ctx.onRefresh(() => {
        applyLabels(popover, ctx.t);
        syncFileName();
        if (statusLabel) status.textContent = ctx.t(statusLabel, statusVars);
        if (srcInput.validity.customError) srcInput.setCustomValidity(ctx.t("invalidImageUrl"));
        if (fileInput.validity.customError) fileInput.setCustomValidity(ctx.t("invalidImageFile"));
      });

      function resetUpload() {
        uploadAttempt++;
        uploading = fields.disabled = insertBtn.disabled = false;
        setStatusLabel(null);
      }

      function closePopover() {
        if (!popover.matches(":popover-open")) return;
        resetUpload();
        ctx.withInternalFocus(() => {
          ctx.hidePopover(popover);
          ctx.restoreSelection(savedRange);
          savedRange = null;
        });
      }

      bindResourceControls(popover, insertBtn, closePopover, async () => {
        if (uploading || !ctx.isEditable()) return;
        const file = fileInput.files?.[0];
        const src = srcInput.value.trim();
        const alt = altInput.value.trim();
        if (!file) {
          if (!isSafeUrl(src, "image") || !URL.canParse(src, surface.ownerDocument.baseURI)) {
            srcInput.setCustomValidity(ctx.t("invalidImageUrl"));
            srcInput.reportValidity();
            return;
          }
          closePopover();
          extension.insertImageUrl(src, alt);
          return;
        }

        if (!file.type.startsWith("image/")) {
          fileInput.setCustomValidity(ctx.t("invalidImageFile"));
          fileInput.reportValidity();
          return;
        }
        const attempt = ++uploadAttempt;
        const isCurrent = () => attempt === uploadAttempt && popover.matches(":popover-open");
        uploading = fields.disabled = insertBtn.disabled = true;
        setStatusLabel("uploading", { name: file.name });
        ctx.withInternalFocus(() => {
          if (savedRange) ctx.setSelection(savedRange);
        });
        const image = await extension.insertImageFile(file, { alt, shouldInsert: isCurrent });
        if (!isCurrent()) return;
        if (image) {
          savedRange = null;
          closePopover();
        } else {
          resetUpload();
          setStatusLabel("uploadFailed");
        }
      });
      popover.addEventListener("toggle", () => {
        if (!popover.matches(":popover-open")) {
          resetUpload();
          savedRange = null;
        }
      });

      fileInput.addEventListener("change", () => {
        fileInput.setCustomValidity("");
        srcInput.setCustomValidity("");
        if (fileInput.files?.length) srcInput.value = "";
        syncFileName();
        setStatusLabel(null);
      });
      srcInput.addEventListener("input", () => {
        srcInput.setCustomValidity("");
        fileInput.setCustomValidity("");
        if (srcInput.value) fileInput.value = "";
        syncFileName();
        setStatusLabel(null);
      });

      function openPopover() {
        if (!ctx.isEditable()) return;
        savedRange = ctx.saveSelection();
        resetUpload();
        fileInput.value = srcInput.value = altInput.value = "";
        syncFileName();
        fileInput.setCustomValidity("");
        srcInput.setCustomValidity("");
        ctx.showPopover(popover, toolbar.querySelector('[data-cmd="image"]'));
        fileInput.focus({ preventScroll: true });
      }

      // A single image alone in its block aligns the image itself rather than the text.
      const findImageOnlyBlock = (): HTMLImageElement | null => {
        const node = ctx.saveSelection()?.commonAncestorContainer;
        const el = node instanceof Element ? node : node?.parentElement;
        const block = el?.closest("p, div, figure");
        if (!block || block === surface || !surface.contains(block)) return null;
        const imgs = block.querySelectorAll("img");
        if (imgs.length === 1 && !(block.textContent || "").trim()) return imgs[0];
        return null;
      };

      const alignImage = (align: ImageAlign): boolean => {
        const target = extension.getSelectedImage() || findImageOnlyBlock();
        if (!target) return false;
        if (!extension.getSelectedImage()) extension.selectImage(target);
        extension.applyAlignment(align);
        ctx.syncUI();
        return true;
      };
      ctx.onBeforeExec((command) => {
        if (!editor.getPlugins().includes("alignment")) return false;
        if (command === "alignLeft") return alignImage("left");
        if (command === "alignCenter") return alignImage("center");
        if (command === "alignRight") return alignImage("right");
        return false;
      });
      ctx.onActiveState(() => {
        if (!editor.getPlugins().includes("alignment")) return;
        const align = extension.getAlignment();
        if (align) {
          return {
            alignLeft: align === "left",
            alignCenter: align === "center",
            alignRight: align === "right",
          };
        }
      });

      ctx.onEditableChange(() => {
        if (!ctx.isEditable()) {
          resetUpload();
          extension.deselect();
          ctx.hidePopover(popover);
        }
      });

      const api: ImagePluginApi = {
        insertImage: (url, alt) => extension.insertImageUrl(url, alt),
        insertImageFile: (file) => extension.insertImageFile(file),
        openPopover,
        closePopover,
        selectImage: (img) => extension.selectImage(img),
        deselect: () => extension.deselect(),
        getSelectedImage: () => extension.getSelectedImage(),
        setAlignment: (align) => {
          if (extension.getSelectedImage()) extension.applyAlignment(align);
        },
        getAlignment: () => extension.getAlignment(),
        setWidth: (width) => extension.applyWidth(width),
        setUpload(handler) {
          uploadOverride = typeof handler === "function" ? handler : null;
        },
        unsetUpload() {
          uploadOverride = null;
        },
        getUpload: () => resolveUpload(),
      };

      return {
        api,
        destroy() {
          resetUpload();
          ctx.hidePopover(popover);
          extension.destroy();
          popover.remove();
        },
      };
    },
  };
}
