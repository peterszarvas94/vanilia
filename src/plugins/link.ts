/**
 * Built-in Link plugin: toolbar button, `Mod+K` shortcut, link popover,
 * click-on-link editing, Ctrl/Cmd+click opening, and `makeLink` / `removeLink` commands.
 */
import { applyLabels } from "../labels.js";
import type { VaniliaPlugin } from "../plugins.js";
import { isSafeUrl, LINK_SANITIZE } from "../sanitizer.js";

export interface LinkPluginOptions {
  /** Link `target` attribute applied on creation (default: `"_blank"`). */
  target?: string;
  /** Link `rel` attribute applied on creation (default: `"noopener noreferrer"`). */
  rel?: string;
}

/**
 * Public methods returned by `editor.getPlugin("link")`.
 * @pluginApi link
 */
export interface LinkPluginApi {
  /** Open the link editor at the selection. */
  openPopover(): void;
  /** Close the link editor. */
  closePopover(): void;
  /** Create or update a link at the selection. */
  makeLink(url: string): void;
  /** Remove the link formatting at the selection. */
  removeLink(): void;
  /** Get the link at the selection, or `null`. */
  getSelectedLink(): HTMLAnchorElement | null;
}

/** Create the built-in link plugin. */
export function linkPlugin(options: LinkPluginOptions = {}): VaniliaPlugin<LinkPluginApi> {
  const target = options.target ?? "_blank";
  const rel = options.rel ?? "noopener noreferrer";

  return {
    name: "link",
    defaultEnabled: true,
    sanitize: LINK_SANITIZE,
    shortcuts: {
      link: ["Mod+K"],
    },
    buttons: {
      link: {
        label: "link",
        icon: "link",
        isActive(editor) {
          return Boolean(editor.squire?.hasFormat("A"));
        },
        run(editor) {
          editor.getPlugin("link")?.openPopover();
        },
      },
    },
    commands: {
      makeLink: {
        run(editor, arg) {
          if (typeof arg === "string") editor.getPlugin("link")?.makeLink(arg);
        },
      },
      removeLink: {
        run(editor) {
          editor.getPlugin("link")?.removeLink();
        },
      },
    },
    setup(ctx) {
      const { squire, surface, root, toolbar } = ctx;

      let savedRange: Range | null = null;
      let linkRange: Range | null = null;
      let stopOutsideClose: (() => void) | null = null;

      const linkPopover = document.createElement("div");
      linkPopover.className = "ve-popover ve-form-popover";
      linkPopover.setAttribute("popover", "auto");
      linkPopover.setAttribute("data-link-popover", "");
      linkPopover.innerHTML = `
        <div role="group" class="ve-popover-form" data-link-form>
          <label class="ve-field">
            <span data-ve-text="linkUrl"></span>
            <input type="url" form="ve-no-form" class="ve-input" name="href" data-ve-placeholder="linkUrlPlaceholder" required />
          </label>
          <div class="ve-popover-actions">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--danger ve-btn--text" data-remove-link data-ve-text="removeLink" hidden></button>
            <span class="ve-spacer"></span>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-apply-link data-ve-text="apply"></button>
          </div>
        </div>
      `;
      applyLabels(linkPopover, ctx.t);
      root.append(linkPopover);

      const linkGroup = linkPopover.querySelector<HTMLElement>("[data-link-form]")!;
      const hrefInput = linkGroup.querySelector<HTMLInputElement>('input[name="href"]')!;
      const applyLinkBtn = linkPopover.querySelector<HTMLButtonElement>("[data-apply-link]")!;
      const removeLinkBtn = linkPopover.querySelector<HTMLButtonElement>("[data-remove-link]")!;

      function getSelectedLink(): HTMLAnchorElement | null {
        const node = squire.getSelection()?.commonAncestorContainer;
        const el = node instanceof Element ? node : node?.parentElement;
        const anchor = el?.closest("a");
        return anchor && surface.contains(anchor) ? anchor : null;
      }

      function restoreLinkRange() {
        const range = linkRange;
        linkRange = null;
        if (range) {
          savedRange = null;
          try {
            squire.setSelection(range).focus();
            return;
          } catch {
            // Link is gone: fall back to savedRange
          }
        }
        ctx.restoreSelection(savedRange);
        savedRange = null;
      }

      function makeLink(url: string) {
        if (!ctx.isEditable()) return;
        const href = url.trim();
        if (!href || !isSafeUrl(href, "link")) return;
        const attrs: Record<string, string> = {};
        if (target) attrs.target = target;
        if (rel) attrs.rel = rel;
        squire.makeLink(href, attrs);
        ctx.notifyChange();
      }

      function removeLink() {
        if (!ctx.isEditable()) return;
        squire.removeLink();
        ctx.notifyChange();
      }

      function closeLinkPopoverOutside(anchor: HTMLAnchorElement) {
        stopOutsideClose?.();
        const onSelectionChange = () => {
          if (linkPopover.contains(document.activeElement)) return;
          const node = squire.getSelection()?.startContainer;
          if (!node || !anchor.isConnected || !anchor.contains(node)) {
            ctx.hidePopover(linkPopover);
          }
        };
        const onToggle = (e: Event) => {
          if ((e as ToggleEvent).newState !== "closed") return;
          cleanup();
        };
        const cleanup = () => {
          document.removeEventListener("selectionchange", onSelectionChange);
          linkPopover.removeEventListener("toggle", onToggle);
          stopOutsideClose = null;
        };
        stopOutsideClose = cleanup;
        document.addEventListener("selectionchange", onSelectionChange);
        linkPopover.addEventListener("toggle", onToggle);
      }

      function openPopoverInternal({
        anchor,
        focus = true,
      }: { anchor?: HTMLAnchorElement; focus?: boolean } = {}) {
        if (!ctx.isEditable()) return;
        stopOutsideClose?.();
        const selection = squire.getSelection();
        savedRange = focus ? selection?.cloneRange() || null : null;

        const link = anchor ?? getSelectedLink();
        linkRange = null;
        if (link && (anchor || !selection || selection.collapsed)) {
          const range = document.createRange();
          range.selectNodeContents(link);
          linkRange = range;
        }

        const existingHref = link?.getAttribute("href") || "";
        hrefInput.value = existingHref;
        removeLinkBtn.hidden = !existingHref;

        ctx.showPopover(linkPopover, anchor ?? toolbar.querySelector('[data-cmd="link"]'));
        if (focus) {
          requestAnimationFrame(() => {
            hrefInput.focus({ preventScroll: true });
            hrefInput.select();
          });
        } else if (anchor) {
          closeLinkPopoverOutside(anchor);
        }
      }

      function closePopover() {
        stopOutsideClose?.();
        ctx.withInternalFocus(() => {
          ctx.hidePopover(linkPopover);
          linkRange = null;
          ctx.restoreSelection(savedRange);
          savedRange = null;
        });
      }

      const submitLink = () => {
        if (!hrefInput.reportValidity()) return;
        const href = hrefInput.value.trim();
        if (!isSafeUrl(href, "link")) return;
        ctx.withInternalFocus(() => {
          ctx.hidePopover(linkPopover);
          restoreLinkRange();
        });
        makeLink(href);
      };

      applyLinkBtn.addEventListener("click", submitLink);
      hrefInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (e.isComposing || e.keyCode === 229) return;
          submitLink();
        }
      });

      removeLinkBtn.addEventListener("click", () => {
        ctx.withInternalFocus(() => {
          ctx.hidePopover(linkPopover);
          restoreLinkRange();
        });
        removeLink();
      });

      linkPopover.querySelector("[data-close-popover]")!.addEventListener("click", closePopover);

      const onSurfaceClick = (e: MouseEvent) => {
        if (e.button !== 0 || ctx.isDisabled()) return;
        const anchor = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
        if (!anchor || !surface.contains(anchor)) return;
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const href = anchor.getAttribute("href") || "";
          if (isSafeUrl(href, "link")) window.open(href, "_blank", "noopener,noreferrer");
          return;
        }
        if (ctx.isReadOnly()) return;
        requestAnimationFrame(() => {
          const selection = document.getSelection();
          const node = selection?.anchorNode;
          if (!selection?.isCollapsed || !node || !anchor.isConnected || !anchor.contains(node)) {
            return;
          }
          openPopoverInternal({ anchor, focus: false });
        });
      };

      surface.addEventListener("click", onSurfaceClick);

      ctx.onEditableChange(() => {
        if (!ctx.isEditable()) {
          stopOutsideClose?.();
          ctx.hidePopover(linkPopover);
        }
      });

      const api: LinkPluginApi = {
        openPopover: () => openPopoverInternal(),
        closePopover,
        makeLink,
        removeLink,
        getSelectedLink,
      };

      return {
        api,
        destroy() {
          stopOutsideClose?.();
          ctx.hidePopover(linkPopover);
          surface.removeEventListener("click", onSurfaceClick);
          linkPopover.remove();
        },
      };
    },
  };
}
