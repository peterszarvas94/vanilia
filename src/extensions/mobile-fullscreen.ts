import type { PluginContext } from "../plugins.js";
import type { Translate } from "../labels.js";
import { MOBILE_EDITOR_QUERY } from "./popup-position.js";

const INTERNAL_EVENTS = ["input", "change", "beforeinput", "submit", "invalid"] as const;

/** Reparent the existing editor chrome, never the form-associated custom element. */
export function createMobileFullscreenExtension({
  host,
  root,
  surface,
  saveSelection,
  setSelection,
  focusSurface,
  t,
  getHTML,
  withInternalFocus = (fn) => fn(),
  onClose,
  isDisabled,
  isReadOnly,
}: {
  host: HTMLElement;
  root: HTMLElement;
  surface: HTMLElement;
  t: Translate;
  getHTML: () => string;
  withInternalFocus?: <T>(fn: () => T) => T;
  onClose?: () => void;
  isDisabled?: () => boolean;
  isReadOnly?: () => boolean;
} & Pick<PluginContext, "saveSelection" | "setSelection" | "focusSurface">) {
  const mobile = window.matchMedia(MOBILE_EDITOR_QUERY);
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
  const toolbar = root.querySelector<HTMLElement>(".ve-toolbar");
  let slot: Comment | null = null;
  let destroyed = false;
  let openFrame = 0;
  let previewHTML: string | null = null;
  let previewPlaceholder = "";
  const viewport = window.visualViewport;

  const checkDisabled = () =>
    isDisabled ? isDisabled() : host.hasAttribute("disabled") || host.matches(":disabled");
  const checkReadOnly = () => (isReadOnly ? isReadOnly() : host.hasAttribute("readonly"));

  const enabled = () => mobile.matches && !checkDisabled() && !checkReadOnly();

  function syncToolbarScroll() {
    if (!toolbar) return;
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
    const range = saveSelection();
    if (!range) return () => {};
    // Ranges are live: even cloneRange() retargets its endpoints when an
    // ancestor is reparented. Keep the actual nodes and offsets instead.
    const { startContainer, startOffset, endContainer, endOffset } = range;
    return () => {
      if (!surface.contains(startContainer) || !surface.contains(endContainer)) return;
      const restored = document.createRange();
      restored.setStart(startContainer, startOffset);
      restored.setEnd(endContainer, endOffset);
      setSelection(restored);
    };
  }

  function refresh() {
    title.textContent = t("editor");
    dialog.setAttribute("aria-label", t("editor"));
    toggle.textContent = t("done");
    edit.textContent = t("edit");
    edit.setAttribute("aria-label", `${t("edit")}: ${t("editor")}`);
    edit.disabled = checkDisabled() || checkReadOnly();
    if (dialog.open && !enabled()) dialog.close();
    if (dialog.open) {
      position();
      syncToolbarScroll();
    } else {
      syncToolbarScroll();
      const html = getHTML();
      const placeholder = host.getAttribute("placeholder") || t("placeholder");
      if (html !== previewHTML || placeholder !== previewPlaceholder) {
        previewHTML = html;
        previewPlaceholder = placeholder;
        // The live surface already contains the editor's approved nodes.
        const fragment = surface.ownerDocument.createDocumentFragment();
        for (const node of surface.childNodes) fragment.appendChild(node.cloneNode(true));
        // This is static prose, not another editing surface or link destination.
        // Keep links styled as text, but never focusable or navigable.
        for (const link of fragment.querySelectorAll("a")) link.removeAttribute("href");
        const empty = !fragment.textContent?.trim() && !fragment.querySelector("img, hr");
        content.replaceChildren(empty ? document.createTextNode(placeholder) : fragment);
        content.classList.toggle("is-empty", empty);
      }
    }
  }

  function position() {
    if (!dialog.open) return;
    // Chrome normally resizes only the visual viewport for the keyboard.
    dialog.style.top = `${viewport?.offsetTop ?? 0}px`;
    dialog.style.left = `${viewport?.offsetLeft ?? 0}px`;
    dialog.style.width = `${viewport?.width ?? window.innerWidth}px`;
    dialog.style.height = `${viewport?.height ?? window.innerHeight}px`;
    syncToolbarScroll();
  }

  function open() {
    if (destroyed || dialog.open || !enabled() || root.parentElement === dialog) return;
    withInternalFocus(() => {
      const restoreSelection = bookmark();
      slot = document.createComment("editor");
      root.before(slot);
      // Moving a plain container keeps the engine and host's form owner.
      dialog.append(root);
      dialog.showModal();
      position();
      refresh();
      restoreSelection();
      focusSurface();
    });
    requestAnimationFrame(syncToolbarScroll);
    viewport?.addEventListener("resize", position);
    viewport?.addEventListener("scroll", position);
    window.addEventListener("resize", position);
  }

  function restore() {
    if (!slot) return;
    withInternalFocus(() => {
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
      // Focus the visible control: the preview button in mobile mode, the surface inline.
      if (!destroyed) {
        if (enabled()) edit.focus({ preventScroll: true });
        else if (!checkDisabled()) surface.focus({ preventScroll: true });
      }
    });
    if (!destroyed) onClose?.();
  }

  function onToggle() {
    if (dialog.open) dialog.close();
    else open();
  }

  const onFocus = () => {
    // Let the initial tap place the caret before moving its surface.
    cancelAnimationFrame(openFrame);
    openFrame = requestAnimationFrame(open);
  };
  let touch: { x: number; y: number } | null = null;
  const onTouchStart = (event: TouchEvent) => {
    const point = event.touches[0];
    touch = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
  };
  const onTouchMove = (event: TouchEvent) => {
    if (!touch || event.touches.length !== 1) return; // Keep pinch zoom native.
    const point = event.touches[0];
    const dx = point.clientX - touch.x;
    const dy = point.clientY - touch.y;
    touch = { x: point.clientX, y: point.clientY };
    if (Math.abs(dx) >= Math.abs(dy)) return; // Horizontal toolbar / input scrolling.
    // Older Android WebViews ignore overscroll-behavior on non-overflowing
    // containers. Block only a vertical gesture that no dialog child can
    // consume, rather than locking body overflow or interfering with editing.
    let node = event.target instanceof Element ? event.target : null;
    while (node && node !== dialog) {
      if (
        /auto|scroll/.test(getComputedStyle(node).overflowY) &&
        (dy > 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight - 1)
      ) {
        return;
      }
      node = node.parentElement;
    }
    event.preventDefault();
  };
  toggle.addEventListener("click", onToggle);
  edit.addEventListener("click", open);
  surface.addEventListener("focus", onFocus);
  dialog.addEventListener("close", restore);
  mobile.addEventListener("change", refresh);
  dialog.addEventListener("touchstart", onTouchStart, { passive: true });
  dialog.addEventListener("touchmove", onTouchMove, { passive: false });
  toolbar?.addEventListener("scroll", syncToolbarScroll, { passive: true });
  refresh();

  return {
    refresh,
    get validationAnchor() {
      return enabled() && !dialog.open ? edit : surface;
    },
    focus() {
      if (!enabled()) return false;
      open();
      focusSurface();
      return true;
    },
    open,
    close() {
      if (dialog.open) dialog.close();
    },
    isOpen() {
      return dialog.open;
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(openFrame);
      dialog.close();
      restore();
      toggle.removeEventListener("click", onToggle);
      edit.removeEventListener("click", open);
      surface.removeEventListener("focus", onFocus);
      mobile.removeEventListener("change", refresh);
      dialog.removeEventListener("close", restore);
      dialog.removeEventListener("touchstart", onTouchStart);
      dialog.removeEventListener("touchmove", onTouchMove);
      toolbar?.removeEventListener("scroll", syncToolbarScroll);
      for (const type of INTERNAL_EVENTS) {
        dialog.removeEventListener(type, stopInternal);
      }
      dialog.remove();
      bar.remove();
      preview.remove();
    },
  };
}
