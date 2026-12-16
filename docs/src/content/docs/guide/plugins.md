---
title: Plugins
slug: docs/plugins
sidebar:
  order: 17
---

Enable or disable features with the [`plugins` attribute](/docs/attributes#attr-plugins)
or [`setup({ plugins })`](/docs/setup#options).
See the [built-in plugin APIs](/docs/api#plugin-apis) for their JavaScript methods.

## Built-in plugins [#built-in]

Enabled by default unless marked as opt-in.

- `inlineFormatting`: bold, italic, underline, strike, code, subscript and superscript.
- `headings`: heading and paragraph commands.
- `lists`: bullet and numbered lists, indent and outdent, and list indentation with Tab.
- `blockquote`: block quotes.
- `horizontalRule`: horizontal rules.
- `alignment`: text and image alignment.
- `clearFormatting`: clear formatting on the selection.
- `history`: Undo and Redo controls and commands.
- `image`: insert, upload and resize images.
- `link`: insert and edit links.
- `find`: find and replace text.
- `bubbleMenu`: show formatting controls on selection.
- `mobileFullscreen`: open fullscreen in narrow windows and on landscape phones. Opt in with `mobile-fullscreen` or plugin configuration.

## HTML [#html]

```html
<vanilia-editor plugins="-image -find"></vanilia-editor>
<vanilia-editor plugins="none inlineFormatting link"></vanilia-editor>
<vanilia-editor plugins="none"></vanilia-editor>
```

Prefix a name with `-` to disable it. Use `none` to enable only explicitly listed names.

With no plugins, you can still type, paste, undo typing, load HTML and submit the editor in a form.

## JavaScript [#javascript]

```js
vanilia.setup({ plugins: { find: false } });
const editor = document.querySelector("vanilia-editor");
editor.setup({ plugins: { find: true, image: false } });
editor.setup({ plugins: { find: null } }); // Inherit the page setting again
```

The attribute wins over editor setup, then page setup, then built-in defaults.
Disabling a plugin removes its controls and commands without rewriting the mounted document.

## Custom plugins [#custom]

Register a plugin with [`vanilia.definePlugin()`](/docs/api#vanilia.definePlugin).
Once registered, enable it in JavaScript as below or in HTML with `plugins="signature"`.

```js
import vanilia from "vanilia-editor";

vanilia.definePlugin({
  name: "signature",
  icons: {
    signature:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<path d="m4 20 4-1L20 7l-3-3L5 16l-1 4Z M14 7l3 3"/></svg>',
  },
  buttons: {
    signature: {
      label: "Insert signature",
      icon: "signature",
      text: "Signature",
      run: (editor) => editor.insertText("— Alex"),
    },
  },
  setup(ctx) {
    const update = () =>
      ctx.setMetric(
        "characters",
        ctx.t("signature.characters", { count: ctx.editor.getText().length }),
      );
    ctx.editor.addEventListener("ve:update", update, { signal: ctx.signal });
    const stopRefresh = ctx.onRefresh(update);
    update();
    return {
      api: { count: () => ctx.editor.getText().length },
      destroy: stopRefresh,
    };
  },
});

vanilia.setup({
  labels: {
    "button.signature.label": "Insert signature",
    "button.signature.text": "Signature",
    "signature.characters": ({ count }) =>
      count + " " + (new Intl.PluralRules().select(count) === "one" ? "character" : "characters"),
  },
});
vanilia.setup({ plugins: { signature: true } });
const editor = document.querySelector("vanilia-editor");
console.log(editor.getPlugin("signature")?.count());
```

`setup(ctx)` runs once per activation on each editor. Return `{ api, destroy }`
to expose methods and clean up when the plugin is disabled or the editor disconnects.
List active plugins with `editor.getPlugins()`. In TypeScript, extend
`VaniliaPluginMap` to type a custom plugin's API.

Use the editor's public methods for common commands. `PluginContext` also provides
selection, undo, link, image and paste helpers for plugins that edit content directly.

Plugins can contribute buttons, commands, shortcuts, labels and icons.
Rich imports use the browser’s sanitizer.

### Button icons [#button-icons]

Use a built-in icon name, a name from the plugin’s `icons` map, or trusted markup such as inline
SVG or `<img src="/icons/signature.png" alt="">`. To show only text, keep `text`
and omit `icon`. Keep `label` for the accessible name and tooltip.

```js
// Replace the plugin's named icon with a PNG for every editor.
vanilia.setup({
  icons: { signature: '<img src="/icons/signature.png" alt="">' },
});
```

To keep the SVG in HTML, put it in `<template id="signature-icon">` and read its markup
when you register the plugin. Try **Sign** in the
[Script tag demo](/demos/script-tag).

```js
icons: {
  signature: document.getElementById("signature-icon").innerHTML.trim(),
}
```

## Migrating older plugins [#migrating]

- Replace `editor.squire` calls with [editor methods](/docs/api#methods) such as `editor.exec("bold")` and `editor.insertText()`.
- Use `PluginContext` helpers instead of `ctx.squire`. Inside a command handler, use `ctx.runEditingCommand()`. Calling `editor.exec()` with the same name would call the handler again.
- Replace `createImageResizeExtension`, `createBubbleMenuExtension` and `createFindReplaceExtension` with the built-in `image`, `bubbleMenu` and `find` plugins. Access them with [`editor.getPlugin()`](/docs/api#plugin-apis).
- Call `vanilia.sanitizeToDOMFragment(html)` or pass a `Document` as the second argument.
- Remove custom plugin `sanitize` rules. The browser handles HTML sanitization.
