/**
 * Built-in Mobile Fullscreen plugin (opt-in via the `mobile-fullscreen` attribute or
 * `setup({ plugins: { mobileFullscreen: true } })`). Shows a read-only preview on narrow
 * touch screens and reparents the editor chrome into a native `<dialog>` when editing.
 */
import type { VaniliaPlugin } from "../plugins.js";
import { createMobileFullscreenExtension } from "../extensions/mobile-fullscreen.js";

/**
 * Public methods returned by `editor.getPlugin("mobileFullscreen")`.
 * @pluginApi mobileFullscreen
 */
export interface MobileFullscreenPluginApi {
  /** Open the fullscreen editor when available. */
  open(): void;
  /** Close the fullscreen editor. */
  close(): void;
  /** Return whether the fullscreen editor is open. */
  isOpen(): boolean;
}

/** Create the built-in mobile fullscreen plugin. */
export function mobileFullscreenPlugin(): VaniliaPlugin<MobileFullscreenPluginApi> {
  return {
    name: "mobileFullscreen",
    setup(ctx) {
      const extension = createMobileFullscreenExtension({
        host: ctx.editor,
        root: ctx.root,
        surface: ctx.surface,
        saveSelection: ctx.saveSelection,
        setSelection: ctx.setSelection,
        focusSurface: ctx.focusSurface,
        t: ctx.t,
        getHTML: () => ctx.editor.getHTML(),
        withInternalFocus: (fn) => ctx.withInternalFocus(fn),
        onClose: () => ctx.commitChangeIfDirty(),
        isDisabled: () => ctx.isDisabled(),
        isReadOnly: () => ctx.isReadOnly(),
      });

      ctx.onContentChange(() => extension.refresh());
      ctx.onEditableChange(() => extension.refresh());
      ctx.onRefresh(() => extension.refresh());
      ctx.onAttributeChange("placeholder", () => extension.refresh());
      ctx.onFocus(() => extension.focus());
      ctx.setValidationAnchor(() => extension.validationAnchor);

      const api: MobileFullscreenPluginApi = {
        open: () => extension.open(),
        close: () => extension.close(),
        isOpen: () => extension.isOpen(),
      };

      return {
        api,
        destroy() {
          ctx.setValidationAnchor(null);
          extension.destroy();
        },
      };
    },
  };
}
