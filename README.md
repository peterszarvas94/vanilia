# Vanilia

A drop-in, framework-agnostic `<vanilia-editor>` Web Component with an editing engine adapted from [Fastmail Squire](https://github.com/fastmail/Squire) (MIT), plus a lightweight Go + Datastar demo backend.

**Live demo:** https://vanilia.peterszarvas.hu

## Features

- **No Build Step for Users**: One readable ES module with types and modern CSS (`@layer`, native CSS Nesting, `@container`, `light-dark()`, `oklch()`, `@starting-style`, `::highlight()`).
- **Drop-In Form-Associated Custom Element (`ElementInternals`)**: `<vanilia-editor name="content" upload-url="/api/upload">` works natively with `<form>` / `FormData` as well as hypermedia frameworks like **Datastar** (`data-on:editorupdate`, `data-effect`, `data-ignore` on internal surface mutations).
- **Custom TipTap-style Image Resize & Upload Plugin** ([`src/extensions/image-resize.ts`](./src/extensions/image-resize.ts)):
  - 6 aspect-ratio drag handles (desktop & touch-scroll-locked mobile) + live pixel/percent dimension badge.
  - Floating native `popover="manual"` toolbar with `25%` / `50%` / `75%` / `100%` presets, Left / Center / Right alignment, inline Alt-text editor, and Delete.
  - Full Undo/Redo integration, drag-and-drop image upload, clipboard image paste, and file picker (`POST /api/upload`).
- **Configurable Toolbar & Custom Buttons**: `toolbar` / `bubble-menu` layouts, custom buttons with icons, shortcuts and active state.
- **One Setup API**: labels, icons, theme tokens, shortcuts and buttons through `vanilia.setup()` for the page and `editor.setup()` for one editor.
- **Floating Selection Bubble Toolbar** ([`src/extensions/bubble-menu.ts`](./src/extensions/bubble-menu.ts)): Native Popover API + CSS Anchor Positioning.
- **Non-Destructive Find & Replace** ([`src/extensions/find-replace.ts`](./src/extensions/find-replace.ts)): Native CSS Custom Highlight API (`CSS.highlights`).
- **HTML Sanitization**: The browser’s HTML Sanitizer API handles rich imports. Browsers without it import plain text. The demo server uses `bluemonday` when saving HTML.
- **Go Demo Server** ([`cmd/server/`](./cmd/server/)): Hosts the docs, generic examples and interactive stack demos (script tag, Datastar SSE, htmx, Alpine.js), plus server-side HTML sanitization and bounded in-memory image uploads (`POST /api/upload`, `GET /uploads/:id`).

## Install from npm

```sh
npm install vanilia-editor
```

```js
import "vanilia-editor"; // registers <vanilia-editor>
import "vanilia-editor/vanilia-editor.css";
```

## Script tag

No import map, no module, no build step: one stylesheet and one classic script, [`dist/vanilia-editor.iife.js`](./dist/vanilia-editor.iife.js). It registers `<vanilia-editor>` and puts the API on `window.Vanilia`. Link it from jsDelivr (or unpkg), or copy the files into your project:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/vanilia-editor@0.6/dist/vanilia-editor.css"
/>
<script
  src="https://cdn.jsdelivr.net/npm/vanilia-editor@0.6/dist/vanilia-editor.iife.js"
  defer
></script>

<form method="POST" action="/save">
  <vanilia-editor name="content" placeholder="Start writing..."></vanilia-editor>
  <button type="submit">Save</button>
</form>

<script>
  document.addEventListener("DOMContentLoaded", () => {
    Vanilia.setup({ labels: { placeholder: "Write a reply..." } });
  });
</script>
```

The inline script needs `DOMContentLoaded` because it runs while the page is parsed, before the deferred Vanilia script. A `<script defer>` or `<script type="module">` placed after the Vanilia script can call `Vanilia.setup()` and `editor.setup()` directly.

## ES module with an import map

The same editor as one ES module: [`dist/vanilia-editor.js`](./dist/vanilia-editor.js) (~52 kB gzipped, no imports of its own) with optional types in [`dist/vanilia-editor.d.ts`](./dist/vanilia-editor.d.ts), next to [`dist/vanilia-editor.css`](./dist/vanilia-editor.css) (~4 kB gzipped). Map the module once in your base layout:

```html
<script type="importmap">
  {
    "imports": {
      "vanilia-editor": "https://cdn.jsdelivr.net/npm/vanilia-editor@0.6/dist/vanilia-editor.js"
    }
  }
</script>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/vanilia-editor@0.6/dist/vanilia-editor.css"
/>
<script type="module">
  import vanilia from "vanilia-editor";
  vanilia.setup({ labels: { placeholder: "Write a reply..." } });
</script>
```

Module scripts run after the page is parsed, so `vanilia.setup()` and `editor.setup()` work right away, with no `DOMContentLoaded` needed.

With a bundler (Vite, esbuild, ...) no import map is needed: import the copied `vanilia-editor.js` and `vanilia-editor.css` directly.

## Using the editor

- **Forms:** `<vanilia-editor>` is form-associated (`ElementInternals`), so `name`, `required`, `disabled`, `FormData`, and `form.reset()` work natively.
- **Mobile fullscreen:** add `mobile-fullscreen` to open a touch-friendly dialog below 640px. The same editor keeps its selection, undo history, and form value. **Done** returns to the form; desktop editing stays inline ([mobile editing docs](https://vanilia.peterszarvas.hu/docs/mobile)).
- **Events & API:** emits `input`, `change`, `editorupdate` and `ve:update`; `.value`, `.getHTML()`, `.setHTML(html)`, `.getText()`, `.insertHTML(html)`, `.insertText(text)`, `.exec(cmd)`, `.setup(options)` and more ([JavaScript API](https://vanilia.peterszarvas.hu/docs/api)).
- **Images:** works out of the box with no backend (falls back to inline `data:` URLs). For server uploads, set `upload-url="/api/upload"` (raw binary `POST` returning `{ "url": "..." }`) or assign `editor.onImageUpload = async (file) => url`.
- **Rendered output:** add `class="ve-prose"` to any container rendering saved HTML to match the editor's typography and image alignment.

## Configuration

### Setup

Labels, icons, theme tokens, keyboard shortcuts and custom buttons all use one options object, at two levels. `vanilia.setup()` configures every editor on the page, and `editor.setup()` configures one editor and wins over it. Values resolve from the editor's setup, then the page's, then the built-in default. Calls merge, and `null` for a name undoes that level's setting.

```js
import vanilia from "vanilia-editor"; // window.Vanilia with the script tag

vanilia.setup({
  labels: { bold: "Fett", italic: "Kursiv" },
  icons: { undo: "<svg>…</svg>" },
  theme: { accent: "#e11d48", fontSans: "Inter, sans-serif" },
  shortcuts: { strike: "Mod+Shift+S", find: [] }, // [] removes a shortcut
});

const editor = document.querySelector("vanilia-editor");
editor.setup({
  labels: { bold: null }, // back to the page's label
  theme: { accent: user.brandColor },
});
```

The package's only runtime export is that `vanilia` object (`setup`, `defaults`, `names` and a few helpers); everything else is a TypeScript type. Details: [configuration docs](https://vanilia.peterszarvas.hu/docs/setup).

### Toolbar

Pick and order the buttons with `toolbar` (`|` separates groups), configure the selection menu with `bubble-menu`, or turn either off with `"none"`. Both are also properties that take a string or an array.

```html
<vanilia-editor
  toolbar="bold italic link | h2 h3 | bulletList orderedList | undo redo"
  bubble-menu="bold italic | link"
></vanilia-editor>
```

Add your own buttons under `buttons`, keyed by name. They can be used in layouts, run with `editor.exec(name)`, and bind a keyboard shortcut:

```js
vanilia.setup({
  buttons: {
    signature: {
      label: "Insert signature",
      icon: "<svg>…</svg>", // or the name of an icon
      shortcut: "Mod+Shift+S", // ⌘ on macOS, Ctrl elsewhere
      run: (editor) => editor.insertHTML("<p>— Peter</p>"),
      isActive: (editor) => false, // optional pressed state
    },
  },
});
```

With `toolbar="none"` you can build your own toolbar from plain buttons that call `editor.exec("bold")` and read the active state from `ve:update` / `editorupdate` (`evt.detail.active.bold`, `canUndo`, …).

### Styling and themes

All editor styles live inside `@layer ve-tokens, ve-base, ve-chrome, ve-surface, ve-popovers`, so any unlayered CSS in your project overrides them. Set `--ve-*` tokens globally on `:root` or per editor:

```css
vanilia-editor {
  --ve-accent: #e11d48; /* derives soft/ring/hover states automatically */
  --ve-radius: 8px;
  --ve-max-height: 520px; /* scroll inside the editor beyond this */
}
```

Colors use `light-dark()` and follow the page's `color-scheme`; `theme="dark"` / `"light"` pins one editor. From JavaScript, the `theme` option of `setup()` writes the same tokens with typed camelCase names (`accentSoft` is `--ve-accent-soft`).

Tokens: `--ve-accent`, `--ve-accent-contrast`, `--ve-accent-soft`, `--ve-accent-ring`, `--ve-accent-border`, `--ve-accent-hover`, `--ve-button-pressed-bg`, `--ve-button-pressed-text`, `--ve-button-pressed-border`, `--ve-danger`, `--ve-danger-soft`, `--ve-bg`, `--ve-surface-bg`, `--ve-chrome-bg`, `--ve-popover-bg`, `--ve-border`, `--ve-border-strong`, `--ve-text`, `--ve-text-muted`, `--ve-hover-bg`, `--ve-code-bg`, `--ve-shadow`, `--ve-radius`, `--ve-radius-sm`, `--ve-min-height`, `--ve-max-height`, `--ve-padding-x`, `--ve-padding-y`, `--ve-font-size`, `--ve-line-height`, `--ve-font-sans`, `--ve-font-mono`, `--ve-highlight-bg`, `--ve-highlight-active-bg`, `--ve-highlight-active-text`, `--ve-icon-size`, `--ve-icon-size-sm`, `--ve-icon-stroke`, and for the content (in the editor and `.ve-prose`) `--ve-h1-size`, `--ve-h2-size`, `--ve-h3-size`, `--ve-h1-weight`, `--ve-h2-weight`, `--ve-h3-weight`, `--ve-block-gap`, `--ve-list-indent`, `--ve-item-gap`, `--ve-link-color`. The stable classes for direct styling (`.ve-toolbar`, `.ve-btn`, `.ve-surface`, …) are listed in the [styling docs](https://vanilia.peterszarvas.hu/docs/styling#classes).

Names and defaults: [labels](https://vanilia.peterszarvas.hu/docs/labels), [icons](https://vanilia.peterszarvas.hu/docs/icons) and [keyboard shortcuts](https://vanilia.peterszarvas.hu/docs/shortcuts). See the [Attribute Reference](https://vanilia.peterszarvas.hu/docs/attributes) and [JavaScript API](https://vanilia.peterszarvas.hu/docs/api).

## Credits

The logo and favicon use the [Vanilla outline icon](https://www.svgrepo.com/svg/447094/vanilla) from SVG Repo, listed under [CC0](https://creativecommons.org/publicdomain/zero/1.0/), with rounded strokes and a blue rounded-square background. The header and standalone demo reuse the favicon SVG. Squire is MIT-licensed by Neil Jenkins and Fastmail.

## Credits

The logo and favicon use the [vanilla flower](https://game-icons.net/1x1/lorc/vanilla-flower.html) icon by [Lorc](https://lorcblog.blogspot.com) from [game-icons.net](https://game-icons.net), licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (placed on a rounded square). Squire is MIT-licensed by Neil Jenkins and Fastmail.

## Local Development

The Go server also hosts the project website: home (`/`), docs (`/docs`), generic code-only examples (`/examples`) and interactive stack demos (`/demos`: script tag, Datastar, htmx and Alpine.js — each live alongside its code and Go server handler). Pages live in `templates/` with shared layout in `templates/_layout.html` and site styles in `static/site.css`. Snippets live in `templates/examples/` and are registered in `cmd/server/pages.go` (`exampleIndex` for generic examples, `demoIndex` for interactive demos). Optional extras: `<slug>.notes.html` is shown under the code, and a `// region <slug>` block in `cmd/server/integrations.go` is shown as the server code.

Start the Go + Datastar server:

```bash
go run ./cmd/server
# or persistently on :4173:
./scripts/dev-server.sh start
```

The editor is TypeScript in `src/`, built with [Vite+](https://viteplus.dev) (`vp`): `vp pack` bundles it into `dist/`, `vp check` formats, lints and type-checks, and `vp test` runs Vitest. The [private editing engine](./src/engine/upstream/README.md) tracks its Squire source and license. See [the migration guide](https://vanilia.peterszarvas.hu/docs/squire#migrating) if you used the raw Squire instance.

```bash
npm install
npm run build   # vp pack: dist/vanilia-editor.{js,iife.js,d.ts,css}
npm run check   # vp check
npm test        # vp test
go test ./...
```

See [`DOCKER.md`](./DOCKER.md) for container deployment and [`PLAN.md`](./PLAN.md) for the prior-art architecture research.
