let resourceTitleId = 0;

export function labelResourcePopover(popover: HTMLDialogElement, title: HTMLElement) {
  title.id = `ve-resource-title-${++resourceTitleId}`;
  popover.setAttribute("aria-labelledby", title.id);
}

/** Keep popover controls independent of the form that contains the editor. */
export function bindResourceControls(
  panel: HTMLElement,
  button: HTMLButtonElement,
  close: () => void,
  submit: () => void,
) {
  button.addEventListener("click", submit);
  panel.querySelector("[data-close-popover]")!.addEventListener("click", close);
  panel.addEventListener("keydown", (event) => {
    const composing = event.isComposing || event.keyCode === 229;
    if (event.key === "Escape" && !composing) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
    if (event.target.type === "file") return;
    event.preventDefault();
    if (!composing && !button.disabled) submit();
  });
}
