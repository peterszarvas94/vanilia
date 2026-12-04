/**
 * Built-in Bubble Menu plugin: floating selection toolbar powered by native
 * Popover API (`popover="manual"`) and CSS Anchor Positioning (with rect fallback).
 */
import type { VaniliaPlugin } from "../plugins.js";
import { createBubbleMenuExtension } from "../extensions/bubble-menu.js";
import type { ToolbarItem } from "../toolbar.js";

/**
 * Public methods returned by `editor.getPlugin("bubbleMenu")`.
 * @pluginApi bubbleMenu
 */
export interface BubbleMenuPluginApi {
  /** Override the menu layout until `unsetItems()` is called. */
  setItems(items: readonly ToolbarItem[]): void;
  /** Restore the layout from `editor.bubbleMenu`. */
  unsetItems(): void;
  /** Read the current menu layout. */
  getItems(): ToolbarItem[];
  /** Hide the menu. */
  hide(): void;
  /** Refresh the menu for the current selection. */
  update(): void;
}

/** Create the built-in selection bubble menu plugin. */
export function bubbleMenuPlugin(): VaniliaPlugin<BubbleMenuPluginApi> {
  return {
    name: "bubbleMenu",
    defaultEnabled: true,
    setup(ctx) {
      const getItems = () => ctx.editor.bubbleMenu;

      const extension = createBubbleMenuExtension({
        squire: ctx.squire,
        surface: ctx.surface,
        overlayHost: ctx.overlayHost,
        editorToolbar: ctx.toolbar,
        isImageSelected: () => Boolean(ctx.editor.getPlugin("image")?.getSelectedImage()),
        renderIcon: ctx.icon,
        label: ctx.t("bubbleMenu"),
        renderButtons: () => ctx.renderToolbarItems(getItems(), 14),
        runCommand: (name) => ctx.editor.exec(name),
        syncButtons: (menu) => ctx.syncButtons(menu),
      });

      const refresh = () => {
        extension.refresh();
        const menu = ctx.overlayHost.querySelector<HTMLElement>(".ve-bubble-menu");
        menu?.setAttribute("aria-label", ctx.t("bubbleMenu"));
      };
      ctx.onAttributeChange("bubble-menu", refresh);
      ctx.onRefresh(refresh);

      const api: BubbleMenuPluginApi = {
        setItems(items) {
          ctx.editor.bubbleMenu = items;
        },
        unsetItems() {
          ctx.editor.bubbleMenu = null;
        },
        getItems,
        hide: () => extension.hide(),
        update: () => extension.update(),
      };

      return {
        api,
        destroy: () => extension.destroy(),
      };
    },
  };
}
