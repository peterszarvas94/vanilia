/**
 * Built-in Image plugin: insert popover, file picker, upload (via `upload-url` or a JS
 * handler), paste & drag-drop, TipTap-style resize handles, width presets, alignment,
 * alt-text editing and footer image count.
 */
import { applyLabels } from "../labels.js";
import type { VaniliaPlugin } from "../plugins.js";
import { isSafeUrl } from "../sanitizer.js";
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

      const resolveUpload = (): UploadHandler | null => {
        if (uploadOverride) return uploadOverride;
        if (typeof editor.onImageUpload === "function") return editor.onImageUpload;
        const uploadUrl = editor.getAttribute("upload-url");
        return uploadUrl ? createUrlUploadHandler(uploadUrl) : null;
      };

      const extension = createImageResizeExtension({
        saveUndoState: ctx.saveUndoState,
        focusSurface: ctx.focusSurface,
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
        onStatus: (msg) => ctx.setStatus(msg),
      });

      // Insert popover (file picker + URL + alt)
      const popover = document.createElement("div");
      popover.className = "ve-popover ve-form-popover";
      popover.setAttribute("popover", "auto");
      popover.setAttribute("data-image-popover", "");
      popover.innerHTML = `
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
      applyLabels(popover, ctx.t);
      root.append(popover);

      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.setAttribute("form", "ve-no-form");
      fileInput.accept = "image/*";
      fileInput.hidden = true;
      root.append(fileInput);

      const imageGroup = popover.querySelector<HTMLElement>("[data-image-form]")!;
      const srcInput = imageGroup.querySelector<HTMLInputElement>('input[name="src"]')!;
      const altInput = imageGroup.querySelector<HTMLInputElement>('input[name="alt"]')!;
      const insertBtn = popover.querySelector<HTMLButtonElement>("[data-insert-image]")!;

      function closePopover() {
        ctx.withInternalFocus(() => {
          ctx.hidePopover(popover);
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
          ctx.hidePopover(popover);
          ctx.restoreSelection(savedRange);
          savedRange = null;
        });
        extension.insertImageUrl(src, alt);
        srcInput.value = "";
        altInput.value = "";
      };

      insertBtn.addEventListener("click", submitImage);
      imageGroup.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.target === srcInput || e.target === altInput)) {
          e.preventDefault();
          if (e.isComposing || e.keyCode === 229) return;
          submitImage();
        }
      });

      popover.querySelector("[data-pick-file]")!.addEventListener("click", () => {
        ctx.withInternalFocus(() => {
          ctx.hidePopover(popover);
          fileInput.value = "";
          fileInput.click();
        });
      });

      popover.querySelector("[data-close-popover]")!.addEventListener("click", closePopover);

      fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        ctx.restoreSelection(savedRange);
        savedRange = null;
        void extension.insertImageFile(file);
      });

      function openPopover() {
        if (!ctx.isEditable()) return;
        savedRange = ctx.saveSelection();
        srcInput.value = "";
        altInput.value = "";
        ctx.showPopover(popover, toolbar.querySelector('[data-cmd="image"]'));
        requestAnimationFrame(() => srcInput.focus({ preventScroll: true }));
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
          ctx.hidePopover(popover);
          extension.destroy();
          popover.remove();
          fileInput.remove();
        },
      };
    },
  };
}
