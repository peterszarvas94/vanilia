---
title: Installation
slug: docs/install
sidebar:
  order: 10
---

Vanilia is a stylesheet plus one script. Pick how you load it: a plain `<script>` tag, an ES module with an import map, or npm.
They're the same editor.

## Files [#files]

| File                                                     | Size (gzip) | What                                                                                                      |
| -------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| [`vanilia-editor.css`](/dist/vanilia-editor.css)         | ~6 kB       | All styles, in cascade layers. Always needed.                                                             |
| [`vanilia-editor.iife.js`](/dist/vanilia-editor.iife.js) | ~68 kB      | Classic script for a plain `<script>` tag. Registers the element and exposes the API as `window.Vanilia`. |
| [`vanilia-editor.js`](/dist/vanilia-editor.js)           | ~68 kB      | ES module, for import maps and bundlers.                                                                  |
| [`vanilia-editor.d.ts`](/dist/vanilia-editor.d.ts)       |             | TypeScript types for the ES module (optional).                                                            |

Both scripts include the editing engine. Load only one.

## Script tag [#script-tag]

The simplest setup: no import map, no module script, no build step. Put this in your page's `<head>` (the files come from [jsDelivr](https://www.jsdelivr.com/package/npm/vanilia-editor)):

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.css"
/>
<script
  src="https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.iife.js"
  defer
></script>
```

and use the element anywhere in the body:

```html
<vanilia-editor name="content"></vanilia-editor>
```

### Using the API [#script-api]

The [vanilia object](/docs/api#vanilia) is `window.Vanilia`, and editors get their
methods, once the script has run. A `defer` script runs after the page is parsed, but an inline
`<script>` runs while it's still being parsed, before that. So in an inline script, wait for
`DOMContentLoaded`:

```html
<script>
  document.addEventListener("DOMContentLoaded", () => {
    Vanilia.setup({ labels: { placeholder: "Write a reply..." } });

    const editor = document.querySelector("vanilia-editor");
    editor.addEventListener("input", () => console.log(editor.value));
  });
</script>
```

A `<script src defer>` or `<script type="module">` placed after the Vanilia script
doesn't need to wait. See [When to call it](/docs/setup#when) for every case.

### Versions and unpkg [#cdn]

`@CDN_VERSION` gets every CDN_VERSION.x fix. Pin an exact version like
`@PACKAGE_VERSION` to stay on it. The same files are on unpkg:

```html
<link rel="stylesheet" href="https://unpkg.com/vanilia-editor@VERSION/dist/vanilia-editor.css" />
<script src="https://unpkg.com/vanilia-editor@VERSION/dist/vanilia-editor.iife.js" defer></script>
```

## ES module with an import map [#import-map]

If your pages already use modules, map the bare `"vanilia-editor"` name once in your base layout, then
import it from any module script:

```html
<script type="importmap">
  {
    "imports": {
      "vanilia-editor": "https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.js"
    }
  }
</script>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.css"
/>
<script type="module">
  import vanilia from "vanilia-editor";
  vanilia.setup({ labels: { placeholder: "Write a reply..." } });
</script>
```

:::note
The import map has to come before any module script that imports Vanilia. Put it once in your base layout.
:::

Module scripts run after the page is parsed, and the import defines the element first, so
`vanilia.setup()` and `editor.setup()` work right away. No need to wait for
`DOMContentLoaded`.

Without an import map, a module script can import the file by URL instead:
`import "https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.js"`, or
`<script type="module" src="...">`.

## Self-hosting the files [#self-host]

To serve the files yourself, download them into your static folder (for example `/static/vendor/`) and
use the snippets above with local paths:

```sh
curl -LO https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.css
curl -LO https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.iife.js   # for a script tag
curl -LO https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.js        # for modules
curl -LO https://cdn.jsdelivr.net/npm/vanilia-editor@VERSION/dist/vanilia-editor.d.ts      # optional, types for the module
```

## npm and bundlers [#npm]

### From npm [#npm-install]

```sh
npm install vanilia-editor
```

```js
import "vanilia-editor"; // registers <vanilia-editor>
import "vanilia-editor/vanilia-editor.css";

const editor = document.querySelector("vanilia-editor"); // typed: VaniliaEditorElement | null
```

Vanilia includes TypeScript types.

### Copied files with a bundler [#bundler-copied]

The module has no imports of its own, so a bundler needs nothing extra: import the copied files, and keep
`vanilia-editor.d.ts` next to the module for types.

```ts
// main.ts
import "./vendor/vanilia-editor.js";
import "./vendor/vanilia-editor.css";

const editor = document.querySelector("vanilia-editor"); // VaniliaEditorElement | null
```
