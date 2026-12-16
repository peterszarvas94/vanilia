// Old single-page links arrive at a section's first page after an HTTP
// redirect. Fragments never reach Echo, so resolve them in the browser.
function followBookmark() {
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  if (!id) return;
  const path = location.pathname.replace(/\/$/, "");
  const page = path.split("/").pop();
  const base = new URL("../", import.meta.url);
  const local = (target) => {
    const url = new URL(target, base);
    url.search = location.search;
    location.replace(url);
  };
  if (document.getElementById(id)) return;
  if (id === "main" || id === "sidebar") {
    document.querySelector(id === "main" ? "main" : ".sidebar")?.scrollIntoView();
    return;
  }
  if (path.endsWith("/docs/api")) {
    if (id === "attributes" || id.startsWith("attr-"))
      return local("docs/attributes" + location.hash);
    if (id === "css" || id.startsWith("css--")) return local("docs/styling" + location.hash);
    if (id === "content") return local("docs/content#initial-content");
  }
  if (page === "credits" && id === "migrating") return local("docs/plugins#migrating");
  if (page === "usage" && ["initial-content", "reading", "showing"].includes(id)) {
    return local("docs/content" + location.hash);
  }
  if (page === "toolbar" && id === "bubble-menu") return local("docs/selection-menu#html");
  // Several examples share their slug with a guide or reference page.
  const section = path.split("/").at(-2);
  const links = [...document.querySelectorAll(".sidebar a[href]")].filter((a) =>
    a.pathname.replace(/\/$/, "").endsWith("/" + id),
  );
  const link = links.find((a) => a.pathname.endsWith(`/${section}/${id}/`)) ?? links[0];
  if (link && !link.ariaCurrent) local(link.href);
}

window.addEventListener("load", followBookmark, { once: true });
window.addEventListener("hashchange", followBookmark);
