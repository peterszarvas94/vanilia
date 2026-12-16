---
title: Selection menu
slug: docs/selection-menu
sidebar:
  order: 16
---

Selecting text opens a menu with bold, italic, underline, strike, code, and link by default.
The menu uses the same layout syntax and button names as the [Toolbar](/docs/toolbar).

## HTML [#html]

```html
<vanilia-editor bubble-menu="bold italic | link"></vanilia-editor>
```

Set `bubble-menu="none"` to hide it. Omit or remove the attribute to use the default menu.

## JavaScript [#javascript]

```js
const editor = document.querySelector("vanilia-editor");
editor.bubbleMenu = ["bold", "italic", "|", "link"];
editor.bubbleMenu = "none"; // hide the menu
editor.bubbleMenu = null; // restore the default
```

To override the layout temporarily, use the
[selection-menu plugin API](/docs/api#plugin-bubbleMenu).
To register a new button for either menu, see [Custom buttons](/docs/toolbar#custom-buttons).
