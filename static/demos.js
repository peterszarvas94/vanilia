import { followDemoTab } from "./tabs.js";

// Wait for the isolated document as well as the surrounding page. Never
// register the module build in the classic demo's document.
window.addEventListener("load", () => {
  const panel = document.querySelector("#output");
  const code = panel.querySelector("code");
  const status = panel.querySelector("[role=status]");
  const copy = panel.querySelector("button");
  const frame = document.querySelector("#editor iframe");
  if (frame) {
    // srcdoc follows the OS by default, even with an explicit Starlight theme.
    const root = document.documentElement;
    const syncTheme = () => {
      frame.contentDocument.documentElement.style.colorScheme = root.dataset.theme;
    };
    syncTheme();
    new MutationObserver(syncTheme).observe(root, { attributeFilter: ["data-theme"] });
  }
  const editor = (frame?.contentDocument ?? document).querySelector("vanilia-editor");
  const endpoint = new URL("../api/format-html", import.meta.url);
  let timer;
  let pending;
  const refresh = () => {
    pending?.abort();
    clearTimeout(timer);
    if (!panel.open) return;
    const html = editor.value;
    code.textContent = html;
    copy.disabled = !html;
    status.textContent = html ? "" : "The editor is empty.";
    if (!html) return;
    pending = new AbortController();
    const { signal } = pending;
    timer = setTimeout(async () => {
      try {
        const response = await fetch(endpoint, { method: "POST", body: html, signal });
        if (!response.ok) throw new Error();
        const formatted = await response.text();
        if (!signal.aborted) code.textContent = formatted;
      } catch {
        if (!signal.aborted) status.textContent = "Showing unformatted HTML.";
      }
    }, 200);
  };
  if (!navigator.clipboard) copy.textContent = "Select HTML";
  copy.addEventListener("click", async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(code.textContent);
        status.textContent = "Copied!";
        return;
      }
    } catch {
      // The browser can deny clipboard access even on HTTPS.
    }
    window.getSelection().selectAllChildren(code);
    status.textContent = "Copy the selected HTML.";
  });
  editor.addEventListener("editorupdate", refresh);
  panel.addEventListener("toggle", refresh);
  window.addEventListener("hashchange", followDemoTab);
  followDemoTab();
});
