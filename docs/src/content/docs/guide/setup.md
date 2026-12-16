---
title: Configuration
slug: docs/setup
sidebar:
  order: 12
---

Labels, icons, theme tokens, shortcuts, custom buttons and plugins are configured at two levels: for every
editor on the page with `vanilia.setup()`, and for one editor with `editor.setup()`.

```js
import vanilia from "vanilia-editor";

// Every editor on the page, including ones already mounted
vanilia.setup({
  labels: { bold: "Fett", italic: "Kursiv" },
  icons: { undo: "<svg>...</svg>" },
  theme: { accent: "#e11d48" },
  shortcuts: { strike: "Mod+Shift+S", find: [] },
  buttons: {
    signature: { label: "Insert signature", run: (editor) => editor.insertHTML("<p>— Peter</p>") },
  },
});

// One editor: same options, and they win over vanilia.setup()
const editor = document.querySelector("vanilia-editor");
editor.setup({ labels: { bold: "Dick" }, theme: { accent: "#0ea5e9" } });
```

With the [script tag](/docs/install#script-tag), the same object is `window.Vanilia`:
`Vanilia.setup({ ... })`.

## When to call it [#when]

`vanilia.setup()` works at any time: editors that start later use it, and editors already on the page
update. `editor.setup()` also works before or after the editor starts, but the method only exists once
the Vanilia script has run and defined `<vanilia-editor>`. Until then the tag is a plain element.
You never have to wait for the editor to finish starting.

What you need to wait for depends on how your code and the Vanilia file load:

- **Module script** (`<script type="module">` that imports `vanilia-editor`):
  nothing. Module scripts run after the page is parsed, and the import has defined the element, so
  `vanilia.setup()` and `editor.setup()` work right away.
- **Inline script, Vanilia loaded with `defer`**: wait for `DOMContentLoaded`.
  Inline scripts run while the page is still being parsed, before deferred scripts, so
  `window.Vanilia` doesn't exist yet.
- **Deferred or module script after the Vanilia script**: nothing. These run after the page is
  parsed, in order, so Vanilia has already run.
- **Inline script, Vanilia loaded without `defer`**: `Vanilia.setup()` works
  right away. `editor.setup()` works on editors that come before your script in the page; for the
  others, wait for `DOMContentLoaded`.
- **Code that may run before Vanilia**, like a bundle that loads separately:
  `await customElements.whenDefined("vanilia-editor")` before calling `editor.setup()`.

```html
<script
  src="https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.iife.js"
  defer
></script>
<script>
  // Inline: runs before the deferred script, so wait
  document.addEventListener("DOMContentLoaded", () => {
    Vanilia.setup({ labels: { bold: "Fett" } });
    document.querySelector("vanilia-editor").setup({ theme: { accent: "#e11d48" } });
  });
</script>
```

## Precedence [#precedence]

Each value comes from the editor's own `editor.setup()`, then `vanilia.setup()`, then the
built-in default.

HTML can override individual settings: [`placeholder`](/docs/labels),
[`shortcuts="none"`](/docs/shortcuts), and
[`plugins`](/docs/plugins).
The [`theme` attribute](/docs/styling#dark-mode) picks a color scheme;
`setup({ theme })` sets CSS tokens.

## Options [#options]

Every option is a map by name. Calls merge, so later calls only change the names they mention.

| Option      | Values                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| `labels`    | Text, or a function for plurals. See [Labels & translation](/docs/labels).                           |
| `icons`     | Trusted markup. New names add icons for custom buttons. See [Icons](/docs/icons).                    |
| `theme`     | `--ve-*` tokens in camelCase. See [Styling](/docs/styling#javascript).                               |
| `shortcuts` | A key combination or an array of them; `[]` removes them. See [Keyboard shortcuts](/docs/shortcuts). |
| `buttons`   | Custom buttons. See [Toolbar](/docs/toolbar#custom-buttons).                                         |
| `plugins`   | Enable with `true`, disable with `false`. See [Plugins](/docs/plugins).                              |

`null` for a name undoes that level's setting: `editor.setup({ labels: { bold: null } })` goes
back to the page's label, and `vanilia.setup({ labels: { bold: null } })` to the built-in one.
