---
title: Icons
slug: docs/icons
sidebar:
  order: 22
---

The built-in icons are inline SVGs, so there's no icon library to load. Resize them or change
their stroke width with `--ve-icon-size`, `--ve-icon-size-sm` and
`--ve-icon-stroke`, or replace any of them with your own markup (inline SVG, an icon-font
`<i>`, an `<img>`, or a server-rendered component).

## JavaScript setup [#javascript]

```js
import vanilia from "vanilia-editor";

// every editor on the page (mounted editors update too)
vanilia.setup({ icons: { undo: "<svg>...</svg>", redo: "<svg>...</svg>" } });

// one editor
const editor = document.querySelector("vanilia-editor");
editor.setup({ icons: { italic: '<i class="ph ph-text-italic"></i>' } });

// a new name, for a custom button's icon: "sparkles"
vanilia.setup({ icons: { sparkles: "<svg>...</svg>" } });
```

Lookup order: the editor's own icons, then `vanilia.setup()`, then the built-in SVG. `null`
restores one. See [Configuration](/docs/setup).

## Icon names [#names]

`bold` `italic` `underline` `strike` `code`
`paragraph` `h1` `h2` `h3` `bulletList`
`orderedList` `quote` `hr` `alignLeft` `alignCenter`
`alignRight` `link` `unlink` `image` `clear`
`undo` `redo` `search` `upload` `trash` `check`
`x` `copy` `text` `moon` `sun`. The list is
`vanilia.names.icons`.

Most match their button. The exceptions: `blockquote` uses `quote`,
`clearFormatting` uses `clear` and `find` uses `search`. See the
[icons example](/examples/icons).
