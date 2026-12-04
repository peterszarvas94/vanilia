/**
 * Built-in Find & Replace plugin powered by the native CSS Custom Highlight API
 * (`CSS.highlights` + `::highlight(...)`). Highlights matches in the paint layer
 * without mutating `contenteditable`.
 */
import type { VaniliaPlugin } from "../plugins.js";
import { createFindReplaceExtension } from "../extensions/find-replace.js";

/**
 * Public methods returned by `editor.getPlugin("find")`.
 * @pluginApi find
 */
export interface FindPluginApi {
  /** Open the Find & Replace bar. */
  open(): void;
  /** Close the Find & Replace bar. */
  close(): void;
  /** Open or close the Find & Replace bar. */
  toggle(): void;
}

/** Create the built-in Find & Replace plugin. */
export function findPlugin(): VaniliaPlugin<FindPluginApi> {
  return {
    name: "find",
    defaultEnabled: true,
    shortcuts: {
      find: ["Mod+F"],
    },
    buttons: {
      find: {
        label: "find",
        icon: "search",
        run(editor) {
          editor.getPlugin("find")?.toggle();
        },
      },
    },
    commands: {
      find: {
        allowReadOnly: true,
        run(editor) {
          editor.getPlugin("find")?.toggle();
        },
        onShortcut(editor) {
          editor.getPlugin("find")?.open();
        },
      },
    },
    setup(ctx) {
      const extension = createFindReplaceExtension({
        surface: ctx.surface,
        barSlot: ctx.barSlot,
        saveUndoState: ctx.saveUndoState,
        focusSurface: ctx.focusSurface,
        onContentChange: ctx.onContentChange,
        onChange: () => ctx.notifyChange(),
        renderIcon: ctx.icon,
        t: ctx.t,
        isEditable: () => ctx.isEditable(),
        withInternalFocus: (fn) => ctx.withInternalFocus(fn),
      });

      ctx.onEditableChange(() => extension.syncEditable());
      ctx.onRefresh(() => extension.refresh());

      const api: FindPluginApi = {
        open: () => {
          if (!ctx.isDisabled()) extension.open();
        },
        close: () => extension.close(),
        toggle: () => {
          if (!ctx.isDisabled()) extension.toggle();
        },
      };

      return {
        api,
        destroy: () => extension.destroy(),
      };
    },
  };
}
