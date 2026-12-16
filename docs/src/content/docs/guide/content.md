---
title: Content
slug: docs/content
sidebar:
  order: 13
---

Prefill the editor in HTML, then read or replace its current content from JavaScript.

## HTML: initial content [#initial-content]

To prefill the editor, put ordinary HTML in a `<template>` directly inside
`<vanilia-editor>`. The browser keeps the template hidden; Vanilia reads it when the
editor starts and shows its contents as editable rich text. No templating library is needed.

```html
<vanilia-editor name="content" placeholder="Start writing...">
  <template>
    <h2>Hello</h2>
    <p>Initial <strong>content</strong>.</p>
  </template>
</vanilia-editor>
<vanilia-editor name="summary" value="<p>Short and sweet.</p>"></vanilia-editor>
```

The template is optional. Use the [`value` attribute](/docs/attributes#attr-value)
for a short HTML string, or omit both to start empty. If you supply both, the attribute takes precedence.

Changing the attribute on a running editor updates the reset value. It replaces the live content only if that content still matches the previous default.

The [Script tag demo](/demos/script-tag) uses a template to prefill the editor.
Its **Client** tab shows the setup.

## JavaScript: live content [#reading]

The editor's HTML is its `value`. Inside a `<form>` it's submitted under its
`name` like any field (see [Forms](/docs/forms)); from JavaScript, read
[`editor.value`](/docs/api#prop-value) and listen for `input`
(see [Events](/docs/events)). Assign to the property to replace the current content:

```js
const editor = document.querySelector("vanilia-editor");
editor.value = "<p>A new draft.</p>";
editor.addEventListener("input", () => {
  console.log(editor.value);
});
```

On a mounted editor, assigning to `editor.value` leaves the form's reset value unchanged.

`getHTML()` returns the same HTML as `editor.value`.
Use `getFormattedHTML()` to pretty-print it, `getText()` for plain text, or
`setHTML(html, { silent: true })` to replace content without emitting an input event.

## Inserting at the selection [#inserting]

```js
const editor = document.querySelector("vanilia-editor");
const selection = editor.getSelectedText();
editor.insertText("— Alex");
editor.insertHTML("<p><strong>Note:</strong> edits are saved automatically.</p>");
```

## Showing saved HTML [#showing]

To show saved HTML elsewhere with the same typography and image alignment, add `class="ve-prose"`
to the container. It needs only the stylesheet, not the script:

```html
<article class="ve-prose">{{ .Body }}</article>
```

Sanitize the HTML on the server before you store or render it. See [Sanitizing on the server](/docs/sanitize).

Loading saved HTML keeps formatting allowed by the browser’s sanitizer. Inline styles, such as a custom image width, may be dropped. Browsers without the HTML Sanitizer API load the text only.
