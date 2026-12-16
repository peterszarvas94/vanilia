---
title: Toolbar
slug: docs/toolbar
sidebar:
  order: 15
---

Choose which buttons appear and in what order. Use `|` to separate groups.
To change the buttons over selected text, see [Selection menu](/docs/selection-menu).

## HTML [#layout]

```html
<vanilia-editor toolbar="bold italic | link"></vanilia-editor>
```

Set `toolbar="none"` to hide it. Omit or remove the attribute to use the default layout.

## JavaScript [#javascript]

```js
const editor = document.querySelector("vanilia-editor");
editor.toolbar = ["bold", "italic", "|", "link"];
editor.toolbar; // ["bold", "italic", "|", "link"]
editor.toolbar = "none"; // hide the toolbar
editor.toolbar = null; // restore the default
```

`editor.toolbar` also accepts a layout string like `"bold italic | link"`.
To extend the default, start with `vanilia.defaults.toolbar`.

## Built-in buttons [#buttons]

| Group     | Buttons                                      |
| --------- | -------------------------------------------- |
| Inline    | `bold` `italic` `underline` `strike` `code`  |
| Blocks    | `paragraph` `h1` `h2` `h3`                   |
| Lists     | `bulletList` `orderedList` `blockquote` `hr` |
| Alignment | `alignLeft` `alignCenter` `alignRight`       |
| Insert    | `link` `image` `clearFormatting`             |
| History   | `undo` `redo` `find`                         |

A name with no button yet is skipped, and shows up once a custom button with that name is added, so a layout can list buttons you add later. Keyboard shortcuts work whether or not their button is shown.

## Custom buttons [#custom-buttons]

A custom button has a name, a label and a `run()` function. Set it under `buttons` in
`editor.setup()` for one editor, or in `vanilia.setup()` for every editor on the page:

```js
const editor = document.querySelector("vanilia-editor");

editor.setup({
  buttons: {
    signature: {
      label: "Insert signature",
      icon: '<svg viewBox="0 0 24 24">...</svg>', // or the name of an icon
      text: "Sign", // optional visible text
      shortcut: "Mod+Shift+S", // Mod is ⌘ on macOS, Ctrl elsewhere
      run: (editor) => editor.insertHTML("<p>— Peter</p>"),
    },
  },
});

editor.setup({ buttons: { signature: null } }); // remove it
```

The name is the key: letters, digits, `_` and `-`, and not a built-in name. Use it in layouts
and with `editor.exec(name)`. Setting a name again replaces the button.

| Field               | Description                                                                                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label`             | Required. Tooltip and accessible name.                                                                                                                                                                                         |
| `run(editor)`       | Required. Runs on click, on the shortcut and on `exec(name)`.                                                                                                                                                                  |
| `icon`              | A built-in icon name, a name set under `icons`, or trusted markup (anything containing `<`).                                                                                                                                   |
| `text`              | Visible text, after the icon or on its own.                                                                                                                                                                                    |
| `shortcut`          | Default keyboard shortcut, like `"Mod+Shift+S"` or `"Mod+Alt+1"`, or an array of them. Shown in the tooltip; `shortcuts` in `setup()` can change or remove it by the button's name. See [Keyboard shortcuts](/docs/shortcuts). |
| `isActive(editor)`  | Pressed state, re-checked whenever the selection or content changes.                                                                                                                                                           |
| `isEnabled(editor)` | Return `false` to disable the button. Re-checked like `isActive`.                                                                                                                                                              |

Where a custom button shows up: with the default toolbar, in a group at the end; with a `toolbar`
or `bubble-menu` layout, wherever its name appears. Inside `run()` you have the whole
[editor methods](/docs/api#methods) (`insertHTML`, `insertText`,
`getSelectedText`, `exec`, ...). A custom button for the `superscript` command:

```js
import vanilia from "vanilia-editor";

vanilia.setup({
  icons: { superscript: "<svg>...</svg>" },
  buttons: {
    sup: {
      label: "Superscript",
      icon: "superscript", // the icon set above
      shortcut: "Mod+.",
      isActive: (editor) => editor.isActive("superscript"),
      run: (editor) => editor.exec("superscript"),
    },
  },
});
```

Formatting and inserted markup only keep the tags the editor knows (headings, lists, `b`, `i`,
`u`, `s`, `code`, `sub`, `sup`, links, images, ...); anything else is
stripped.

## Your own toolbar [#your-own]

`toolbar="none"` hides the built-in toolbar. Your buttons call `editor.exec()` and read
the active state from `ve:update`. The selection menu, image handles, link and image popovers and
find & replace keep working.

```html
<div id="toolbar">
  <button type="button" data-cmd="bold">Bold</button>
  <button type="button" data-cmd="h2">Heading</button>
</div>
<vanilia-editor id="editor" toolbar="none"></vanilia-editor>
<script type="module">
  const editor = document.getElementById("editor");
  const toolbar = document.getElementById("toolbar");

  toolbar.onmousedown = (e) => e.preventDefault(); // keep the selection
  toolbar.onclick = (e) => {
    const btn = e.target.closest("[data-cmd]");
    if (btn) editor.exec(btn.dataset.cmd);
  };
  editor.addEventListener("ve:update", ({ detail }) => {
    for (const btn of toolbar.querySelectorAll("[data-cmd]")) {
      btn.setAttribute("aria-pressed", detail.active[btn.dataset.cmd]);
    }
  });
</script>
```

With Datastar, the same thing is a few attributes:

```html
<button
  data-on:mousedown="evt.preventDefault()"
  data-on:click="document.getElementById('editor').exec('bold')"
  data-class:is-active="$bold"
>
  Bold
</button>
<vanilia-editor
  id="editor"
  toolbar="none"
  data-on:editorupdate="$bold = evt.detail.active.bold"
></vanilia-editor>
```

See the [toolbar layout example](/examples/toolbar) and the
[your own toolbar example](/examples/headless).
