// Translate bookmarks from the former demo tabs to Starlight controls.
export function followDemoTab() {
  const page = location.pathname.split("/").filter(Boolean).at(-1);
  const id = location.hash.slice(1);
  const tab = id.replace(`${page}-`, "").replace(/-tab$/, "");
  const tabs = document.querySelectorAll("#editor [role=tab]");
  const index = { editor: 0, code: 1, server: 2, output: 0 }[tab];
  if (tabs[index]) {
    tabs[index].click();
    const output = document.querySelector("#output");
    output.open = tab === "output";
    (output.open ? output : tabs[index]).scrollIntoView();
  } else if (id.startsWith("reply-") || id === "signature-icon") {
    const frame = document.querySelector("#editor iframe");
    const target = frame?.contentDocument.getElementById(id);
    if (target) {
      tabs[0].click();
      (id === "signature-icon" ? frame : target).scrollIntoView({ block: "center" });
    }
  }
}
