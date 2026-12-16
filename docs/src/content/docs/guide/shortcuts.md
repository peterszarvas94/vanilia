---
title: Keyboard shortcuts
slug: docs/shortcuts
sidebar:
  order: 18
---

Every shortcut maps a key combination to a [command](/docs/commands) or a
[custom button](/docs/toolbar#custom-buttons). Change, add or remove any of them for one
editor or for the whole page. Button tooltips and `aria-keyshortcuts` follow the shortcuts in effect.

## Defaults [#defaults]

| Command                         | Shortcuts                                                    |
| ------------------------------- | ------------------------------------------------------------ |
| `bold` / `italic` / `underline` | `Mod+B` / `Mod+I` / `Mod+U`                                  |
| `strike`                        | `Mod+Shift+X` or `Mod+Shift+7`                               |
| `code`                          | `Mod+D`                                                      |
| `subscript` / `superscript`     | `Mod+Shift+5` / `Mod+Shift+6`                                |
| `bulletList` / `orderedList`    | `Mod+Shift+8` / `Mod+Shift+9`                                |
| `outdent` / `indent`            | `Mod+[` / `Mod+]` (list level, or quote level outside lists) |
| `link`                          | `Mod+K`                                                      |
| `find`                          | `Mod+F`                                                      |
| `undo` / `redo`                 | `Mod+Z` / `Mod+Shift+Z`, `Mod+Y`                             |

`Mod` is `⌘` on macOS and `Ctrl` elsewhere. The list is
`vanilia.defaults.shortcuts`. Enter, Tab, Backspace and the other editing keys aren't shortcuts and can't be
changed here.

With the `lists` plugin enabled, `Tab` and `Shift`+`Tab` indent and outdent list items.
When no indentation change is possible, or when the plugin is disabled, Tab moves focus as usual.

## HTML [#html]

```html
<vanilia-editor shortcuts="none"></vanilia-editor>
```

`shortcuts="none"` turns off all Vanilia shortcuts, including those configured in JavaScript.

## JavaScript [#javascript]

```js
import vanilia from "vanilia-editor";

// every editor on the page (mounted editors update too)
vanilia.setup({ shortcuts: { bold: "Mod+Shift+B", find: [] } });

// one editor
const editor = document.querySelector("vanilia-editor");
editor.setup({
  shortcuts: {
    h2: "Mod+Alt+2",
    signature: "Mod+Alt+1",
    underline: [], // remove
    bold: null, // back to the page's shortcut
  },
});

editor.getShortcuts(); // { bold: ["Mod+Shift+B"], italic: ["Mod+I"], ... }
```

A shortcut is a key combination or an array of them. `[]` removes a command's shortcuts, and
`null` undoes that level's setting: an editor goes back to the page's shortcut, the page to the button's
own `shortcut` or the default. See [Configuration](/docs/setup).

Lookup order: the editor's own shortcuts, then `vanilia.setup()`, then a custom button's own
`shortcut`, then the defaults. Any command can get a shortcut, including ones without a toolbar button
(`h1`, `paragraph`, `alignCenter`, `clearFormatting`, `indent`,
...).

## Syntax [#syntax]

Modifiers and a key joined with `+`. Modifiers: `Mod`, `Ctrl`,
`Meta` (`Cmd`), `Alt` (`Option`) and `Shift`. The key is a letter,
a digit, or any [`KeyboardEvent.key`](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_key_values)
value such as `[`, `Enter` or `F2`. Letters are case-insensitive. On macOS, Option changes the character a letter key types, so
combine `Alt` with digits or other modifiers rather than letters (`Mod+Alt+2` works everywhere).

`vanilia.formatShortcut("Mod+Shift+X")` returns the platform's display form (`⇧⌘X` or
`Ctrl+Shift+X`), for showing shortcuts in your own UI.

## What a removed shortcut does [#removed]

Keys the browser would use to edit the content itself (`Ctrl`+`B`, `I`,
`U`, `Z`, `Y`) are swallowed, so the browser doesn't apply its own formatting and the
undo history stays intact. Every other removed shortcut goes back to the browser: after `editor.setup({ shortcuts: { find: [] } })`,
`Ctrl`+`F` opens the browser's find. The keydown event still bubbles out of the editor, so
your page can handle a freed combination itself.

See the [keyboard shortcuts example](/examples/shortcuts).
