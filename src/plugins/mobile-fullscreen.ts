/**
 * Built-in Mobile Fullscreen plugin (opt-in via `mobile-fullscreen` attribute,
 * `plugins="mobileFullscreen"`, or `editor.enablePlugin("mobileFullscreen")`).
 * Shows a read-only preview on narrow touch screens and reparents the editor chrome
 * into a native `<dialog>` when editing.
 */
import type { VaniliaPlugin } from "../plugins.js";
import { sanitizeToDOMFragment } from "../sanitizer.js";

const INTERNAL_EVENTS = ["input", "change", "beforeinput", "submit", "invalid"] as const;

export interface MobileFullscreenPluginOptions {
  /** Media query that activates fullscreen mode (default: `"(width < 640px) and (pointer: coarse)"`). */
  mediaQuery?: string;
}

/** Public methods returned by `editor.getPlugin("mobileFullscreen")`. */
export interface MobileFullscreenPluginApi {
  open(): void;
  close(): void;
  isOpen(): boolean;
}

/** Create the built-in mobile fullscreen plugin. */
export function mobileFullscreenPlugin(
  options: MobileFullscreenPluginOptions = {},
): VaniliaPlugin<MobileFullscreenPluginApi> {
  const mediaQuery = options.mediaQuery ?? "(width < 640px) and (pointer: coarse)";

  return {
    name: "mobileFullscreen",
    defaultEnabled: false,
    setup(ctx) {
      const { editor: host, root, surface, squire, toolbar } = ctx;
      const mobile = window.matchMedia(mediaQuery);
      const dialog = document.createElement("dialog");
      dialog.className = "ve-fullscreen";
      dialog.setAttribute("data-ignore", "");
      const stopInternal = (event: Event) => event.stopPropagation();
      for (const type of INTERNAL_EVENTS) {
        dialog.addEventListener(type, stopInternal);
      }

      const bar = document.createElement("div");
      bar.className = "ve-fullscreen-bar";
      const title = document.createElement("h1");
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.setAttribute("form", "ve-no-form");
      toggle.className = "ve-btn ve-btn--text";
      bar.append(title, toggle);
      root.prepend(bar);

      const preview = document.createElement("div");
      preview.className = "ve-mobile-preview";
      preview.setAttribute("data-ignore", "");
      const content = document.createElement("div");
      content.className = "ve-prose ve-preview-content";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.setAttribute("form", "ve-no-form");
      edit.className = "ve-btn ve-btn--text ve-preview-edit";
      edit.setAttribute("aria-haspopup", "dialog");
      preview.append(content, edit);
      root.before(preview);
      host.append(dialog);

      // Ensure CSS attribute selector `[mobile-fullscreen]` applies even when enabled via JS/plugins
      const addedAttr = !host.hasAttribute("mobile-fullscreen");
      if (addedAttr) host.setAttribute("mobile-fullscreen", "");

      let slot: Comment | null = null;
      let destroyed = false;
      let openFrame = 0;
      let previewHTML: string | null = null;
      let previewPlaceholder = "";
      const viewport = window.visualViewport;

      const canStayOpen = () => !ctx.isDisabled() && !ctx.isReadOnly();
      const enabled = () => canStayOpen() && mobile.matches;

      function syncToolbarScroll() {
        if (!dialog.open) {
          toolbar.removeAttribute("data-scroll-left");
          toolbar.removeAttribute("data-scroll-right");
          return;
        }
        const overflow = toolbar.scrollWidth - toolbar.clientWidth > 1;
        toolbar.toggleAttribute("data-scroll-left", overflow && toolbar.scrollLeft > 1);
        toolbar.toggleAttribute(
          "data-scroll-right",
          overflow && toolbar.scrollLeft + toolbar.clientWidth < toolbar.scrollWidth - 1,
        );
      }

      function bookmark() {
        const range = squire.getSelection();
        const { startContainer, startOffset, endContainer, endOffset } = range;
        return () => {
          if (!surface.contains(startContainer) || !surface.contains(endContainer)) return;
          const restored = document.createRange();
          restored.setStart(startContainer, startOffset);
          restored.setEnd(endContainer, endOffset);
          squire.setSelection(restored);
        };
      }

      function refresh() {
        title.textContent = ctx.t("editor");
        dialog.setAttribute("aria-label", ctx.t("editor"));
        toggle.textContent = ctx.t("done");
        edit.textContent = ctx.t("edit");
        edit.setAttribute("aria-label", `${ctx.t("edit")}: ${ctx.t("editor")}`);
        edit.disabled = ctx.isDisabled() || ctx.isReadOnly();
        if (dialog.open && !canStayOpen()) dialog.close();
        if (dialog.open) {
          position();
          syncToolbarScroll();
        } else {
          syncToolbarScroll();
          const html = host.getHTML();
          const placeholder = host.getPlaceholder();
          if (html !== previewHTML || placeholder !== previewPlaceholder) {
            previewHTML = html;
            previewPlaceholder = placeholder;
            const fragment = sanitizeToDOMFragment(html);
            for (const link of fragment.querySelectorAll("a")) link.removeAttribute("href");
            const empty = !fragment.textContent?.trim() && !fragment.querySelector("img, hr");
            content.replaceChildren(empty ? document.createTextNode(placeholder) : fragment);
            content.classList.toggle("is-empty", empty);
          }
        }
      }

      function position() {
        if (!dialog.open) return;
        dialog.style.top = `${viewport?.offsetTop ?? 0}px`;
        dialog.style.left = `${viewport?.offsetLeft ?? 0}px`;
        dialog.style.width = `${viewport?.width ?? window.innerWidth}px`;
        dialog.style.height = `${viewport?.height ?? window.innerHeight}px`;
        syncToolbarScroll();
      }

      function open() {
        if (destroyed || dialog.open || !canStayOpen() || root.parentElement === dialog) return;
        ctx.withInternalFocus(() => {
          const restoreSelection = bookmark();
          slot = document.createComment("editor");
          root.before(slot);
          dialog.append(root);
          dialog.showModal();
          position();
          refresh();
          restoreSelection();
          squire.focus();
        });
        requestAnimationFrame(syncToolbarScroll);
        viewport?.addEventListener("resize", position);
        viewport?.addEventListener("scroll", position);
        window.addEventListener("resize", position);
      }

      function close() {
        if (dialog.open) dialog.close();
      }

      function restore() {
        if (!slot) return;
        ctx.withInternalFocus(() => {
          const restoreSelection = bookmark();
          for (const popover of root.querySelectorAll<HTMLElement>(":popover-open")) {
            popover.hidePopover();
          }
          slot!.replaceWith(root);
          slot = null;
          restoreSelection();
          viewport?.removeEventListener("resize", position);
          viewport?.removeEventListener("scroll", position);
          window.removeEventListener("resize", position);
          refresh();
          if (!destroyed) {
            if (enabled()) edit.focus({ preventScroll: true });
            else if (!ctx.isDisabled()) surface.focus({ preventScroll: true });
          }
        });
        if (!destroyed) ctx.commitChangeIfDirty();
      }

      function onToggle() {
        if (dialog.open) close();
        else if (enabled()) open();
      }

      const onFocus = () => {
        if (!enabled()) return;
        cancelAnimationFrame(openFrame);
        openFrame = requestAnimationFrame(open);
      };

      let touch: { x: number; y: number } | null = null;
      const onTouchStart = (event: TouchEvent) => {
        const point = event.touches[0];
        touch = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
      };
      const onTouchMove = (event: TouchEvent) => {
        if (!touch || event.touches.length !== 1) return;
        const point = event.touches[0];
        const dx = point.clientX - touch.x;
        const dy = point.clientY - touch.y;
        touch = { x: point.clientX, y: point.clientY };
        if (Math.abs(dx) >= Math.abs(dy)) return;
        let node = event.target instanceof Element ? event.target : null;
        while (node && node !== dialog) {
          if (
            /auto|scroll/.test(getComputedStyle(node).overflowY) &&
            (dy > 0
              ? node.scrollTop > 0
              : node.scrollTop + node.clientHeight < node.scrollHeight - 1)
          ) {
            return;
          }
          node = node.parentElement;
        }
        event.preventDefault();
      };

      toggle.addEventListener("click", onToggle);
      edit.addEventListener("click", () => {
        if (enabled()) open();
      });
      surface.addEventListener("focus", onFocus);
      dialog.addEventListener("close", restore);
      mobile.addEventListener("change", refresh);
      dialog.addEventListener("touchstart", onTouchStart, { passive: true });
      dialog.addEventListener("touchmove", onTouchMove, { passive: false });
      toolbar.addEventListener("scroll", syncToolbarScroll, { passive: true });

      ctx.onContentChange(refresh);
      ctx.onEditableChange(refresh);
      ctx.onRefresh(refresh);
      ctx.onAttributeChange("placeholder", refresh);
      ctx.onFocus(() => {
        if (!enabled()) return false;
        open();
        squire.focus();
        return true;
      });
      ctx.setValidationAnchor(() => (enabled() && !dialog.open ? edit : null));

      refresh();

      const api: MobileFullscreenPluginApi = {
        open,
        close,
        isOpen: () => dialog.open,
      };

      return {
        api,
        destroy() {
          destroyed = true;
          cancelAnimationFrame(openFrame);
          dialog.close();
          restore();
          ctx.setValidationAnchor(null);
          if (addedAttr) host.removeAttribute("mobile-fullscreen");
          toggle.removeEventListener("click", onToggle);
          surface.removeEventListener("focus", onFocus);
          mobile.removeEventListener("change", refresh);
          dialog.removeEventListener("close", restore);
          dialog.removeEventListener("touchstart", onTouchStart);
          dialog.removeEventListener("touchmove", onTouchMove);
          toolbar.removeEventListener("scroll", syncToolbarScroll);
          for (const type of INTERNAL_EVENTS) {
            dialog.removeEventListener(type, stopInternal);
          }
          dialog.remove();
          bar.remove();
          preview.remove();
        },
      };
    },
  };
}
