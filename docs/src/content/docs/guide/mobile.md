---
title: Mobile editing
slug: docs/mobile
sidebar:
  order: 20
---

Add `mobile-fullscreen` to show a compact preview that opens the same editor in a fullscreen
dialog. It works in narrow windows with any pointer and on phones in landscape.

## HTML [#html]

```html
<vanilia-editor name="body" mobile-fullscreen></vanilia-editor>
```

Try the [framework demos](/demos) on a phone.

## JavaScript [#configuration]

The [`mobile-fullscreen` attribute](/docs/attributes#attr-mobile-fullscreen)
opts in when no plugin setting overrides it. Use `plugins="mobileFullscreen"` in HTML for an explicit
override, or configure the plugin in JavaScript:

```js
vanilia.setup({ plugins: { mobileFullscreen: true } }); // All editors
const editor = document.querySelector("vanilia-editor");
editor.setup({ plugins: { mobileFullscreen: false } }); // This editor
```

To control it after activation, see the [mobile fullscreen API](/docs/api#plugin-mobileFullscreen).

## How it works [#how]

The preview shows the current content or, when empty, the placeholder.
Select **Edit** to open the editor fullscreen, with the toolbar
pinned to the bottom and a **Done** button up top that returns to the preview.

The dialog moves the existing editor rather than rebuilding it, so the selection, undo history and form
value all survive. **Done** keeps the preview and the form in sync. When the editor is
`disabled` or `readonly`, the preview still shows but **Edit** is
disabled.

The preview appears below 640px wide, even with a mouse or trackpad. It also appears below
500px high when the primary pointer is coarse, so rotating a phone keeps the editor fullscreen.
Outside those sizes the editor returns inline. The dialog adjusts to the on-screen keyboard and
safe-area insets.

## Labels [#labels]

The dialog title and the **Edit** / **Done** buttons use the `editor`,
`edit` and `done` labels, and the empty preview uses the `placeholder`
label, so they translate with `setup()` like everything else. See
[Labels & translation](/docs/labels).

## Styling [#styling]

The preview and dialog reuse the editor's `--ve-*` tokens, so your theme carries over. The parts
you can target directly are `.ve-mobile-preview`, `.ve-fullscreen`,
`.ve-fullscreen-bar` and `.ve-preview-edit` (see
[Styling & themes](/docs/styling#classes)).
