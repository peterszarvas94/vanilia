// Pages load the editor themselves, as a module or a classic script.

// The color-scheme <meta> is the one source of truth: CSS follows it, and the
// inline script in the layout sets it before first paint.
const schemeMeta = () => document.querySelector('meta[name="color-scheme"]');

function applyTheme(theme) {
  const meta = schemeMeta();
  if (meta) meta.content = theme === "light" || theme === "dark" ? theme : "light dark";
}

const NEXT_THEME = { "light dark": "light", light: "dark", dark: "system" };

document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
  // Start from the visible theme so changes from another tab are respected.
  const theme = NEXT_THEME[schemeMeta()?.content] ?? "system";
  applyTheme(theme);
  try {
    if (theme === "light" || theme === "dark") localStorage.setItem("vanilia-theme", theme);
    else localStorage.removeItem("vanilia-theme");
  } catch {}
});

window.addEventListener("storage", (e) => {
  if (e.key === "vanilia-theme") applyTheme(e.newValue);
});

for (const button of document.querySelectorAll(".code-block > .copy-btn")) {
  const code = button.parentElement.querySelector("code");
  let resetLabel;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy selection";
      getSelection()?.selectAllChildren(code);
    }
    clearTimeout(resetLabel);
    resetLabel = setTimeout(() => (button.textContent = "Copy"), 1500);
  });
}

function redirectOldHash(sidebar) {
  // Old single-page links like /docs#sanitize land on the first page with
  // the fragment kept; forward them to the page that is now /docs/sanitize.
  let slug;
  try {
    slug = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  if (!slug || document.getElementById(slug)) return;
  const docsPage = location.pathname.match(/\/docs\/([^/]+)$/)?.[1];
  let moved;
  if (docsPage === "api") {
    // Old /docs/element redirects here with its fragment intact.
    if (slug === "attributes" || slug.startsWith("attr-")) moved = "attributes" + location.hash;
    if (slug === "css" || slug.startsWith("css--")) moved = "styling" + location.hash;
    if (slug === "content") moved = "content#initial-content";
  } else if (docsPage === "credits" && slug === "migrating") {
    moved = "plugins#migrating";
  } else if (docsPage === "usage" && ["initial-content", "reading", "showing"].includes(slug)) {
    moved = "content" + location.hash;
  } else if (docsPage === "toolbar" && slug === "bubble-menu") {
    moved = "selection-menu#html";
  } else if (docsPage === "install" && ["attributes", "api", "commands"].includes(slug)) {
    moved = slug;
  }
  if (moved) {
    location.replace(new URL(moved, location.href));
    return;
  }
  const link = [...sidebar.querySelectorAll('a[href]:not([href^="#"])')].find((a) =>
    a.pathname.endsWith("/" + slug),
  );
  if (link && !link.ariaCurrent) location.replace(link.href);
}

const sidebar = document.querySelector("[data-hash-redirect]");
if (sidebar) {
  sidebar.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-sidebar]")) sidebar.hidePopover();
  });
  redirectOldHash(sidebar);
}

// Minimal syntax highlighting for code blocks. HTML gets its own tokenizer;
// everything else (JS, CSS, Go, JSON, shell) shares one generic C-like one.
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const span = (cls, s) => `<span class="tk-${cls}">${esc(s)}</span>`;

const CODE_RULES = [
  ["c", /\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/],
  ["s", /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`[^`]*`/],
  [
    "k",
    /\b(?:import|from|export|default|const|let|var|function|return|if|else|for|of|in|new|await|async|class|true|false|null|undefined|this|func|package|type|struct|range|nil)\b/,
  ],
  ["p", /--[\w-]+|[\w-]+(?=\s*:(?!=))/],
  ["f", /[A-Za-z_$][\w$]*(?=\()/],
  ["n", /#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|ms|s|%)?/],
];
const CODE_RE = new RegExp(CODE_RULES.map(([, re]) => `(${re.source})`).join("|"), "g");

function highlightCode(src) {
  let out = "";
  let last = 0;
  for (const m of src.matchAll(CODE_RE)) {
    const i = m.slice(1).findIndex((g) => g !== undefined);
    out += esc(src.slice(last, m.index)) + span(CODE_RULES[i][0], m[0]);
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

function highlightTag(tag) {
  return tag.replace(
    /^(<\/?)([\w-]+)|([\w:.@-]+)(=)("[^"]*"|'[^']*')|(\/?>)$|([^\s=]+|\s+|=)/g,
    (m, open, name, attr, eq, val, close) =>
      open
        ? esc(open) + span("t", name)
        : attr
          ? span("a", attr) + eq + span("s", val)
          : close
            ? esc(close)
            : m.trim()
              ? span("a", m)
              : m,
  );
}

export function highlightHTML(src) {
  let out = "";
  let last = 0;
  const re = /<!--[\s\S]*?-->|<\/?[\w-]+(?:\s+[^\s=>]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?>/g;
  for (const m of src.matchAll(re)) {
    const text = src.slice(last, m.index);
    // Text right before </script> or </style> is code, not markup
    out += /^<\/(script|style)/.test(m[0]) ? highlightCode(text) : esc(text);
    out += m[0].startsWith("<!--") ? span("c", m[0]) : highlightTag(m[0]);
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

for (const code of document.querySelectorAll("code[data-highlight]")) {
  const src = code.textContent;
  code.innerHTML = /^\s*</.test(src) ? highlightHTML(src) : highlightCode(src);
}
