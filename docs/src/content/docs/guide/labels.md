---
title: Labels & translation
slug: docs/labels
sidebar:
  order: 23
---

Every piece of text the editor shows has a name: button tooltips, popovers, find & replace, the word count,
status and validation messages. Override any of them for one editor or for the whole page. Names you leave out
keep the English default.

## HTML: placeholder [#placeholder]

```html
<label for="reply">Reply</label>
<vanilia-editor id="reply" placeholder="Write a reply..."></vanilia-editor>
```

A nonempty `placeholder` attribute overrides the label set in JavaScript.

## JavaScript setup [#javascript]

```js
import vanilia from "vanilia-editor";

// every editor on the page (mounted editors update too)
vanilia.setup({ labels: { bold: "Fett", italic: "Kursiv" } });

// one editor; null goes back to the page's label
const editor = document.querySelector("vanilia-editor");
editor.setup({ labels: { placeholder: "Antwort schreiben...", bold: null } });
```

Lookup order: the editor's own labels, then `vanilia.setup()`, then English.
See [Configuration](/docs/setup).

## Placeholders and plurals [#placeholders]

Some labels contain values in braces, like `{count}`. A label can also be a function that gets
those values, for plural rules and grammar a template string can't express:

```js
const plural = new Intl.PluralRules("pl");
const forms = { one: "słowo", few: "słowa", many: "słów", other: "słowa" };

const editor = document.querySelector("vanilia-editor");
editor.setup({
  labels: {
    wordCount: ({ count }) => count + " " + forms[plural.select(count)],
    imageCount: "{count} obr.",
  },
});
```

## Label names [#names]

Use `widthPresetText` to change the caption on a preset width button and `widthPreset` to change its tooltip. Use `shortcutTitle` to format a tooltip containing a button’s `{label}` and `{shortcut}`.

The full list with the English defaults is `vanilia.defaults.labels`; `vanilia.names.labels` lists the names.

| Where          | Names                                                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Buttons        | Same as the [commands](/docs/commands): `bold` `italic` `underline` `strike` `code` `paragraph` `h1` `h2` `h3` `bulletList` `orderedList` `blockquote` `hr` `alignLeft` `alignCenter` `alignRight` `link` `image` `clearFormatting` `undo` `redo` `find`                                                     |
| Editor         | `toolbar` `bubbleMenu` `editor` (accessible names), `placeholder`, `edit` `done` (`mobile-fullscreen`)                                                                                                                                                                                                       |
| Link popover   | `insertLink` `editLink` `linkUrl` `linkUrlPlaceholder` `linkText` `invalidLinkUrl` `removeLink` `cancel` `apply`                                                                                                                                                                                             |
| Image popover  | `insertImage` `chooseImageFile` `chooseFile` `noFileChosen` `orPasteUrl` `imageUrl` `imageUrlPlaceholder` `invalidImageFile` `invalidImageUrl` `altText` `altTextPlaceholder` `insert`                                                                                                                       |
| Selected image | `imageOptions` `imageWidth` `imageAlignment` `widthPreset` ({width}) `resizeImage` ({handle}) `handleNorthWest` `handleNorthEast` `handleSouthEast` `handleSouthWest` `handleWest` `handleEast` `imageSize` ({width} {height} {percent}) `editAlt` `altButton` `altInputPlaceholder` `saveAlt` `deleteImage` |
| Find & replace | `findPlaceholder` `findLabel` `previousMatch` `nextMatch` `replacePlaceholder` `replaceLabel` `replace` `replaceAll` `close` `matchCount` ({current} {total})                                                                                                                                                |
| Status         | `wordCount` ({count}) `imageCount` ({count}) `uploading` ({name}) `uploadFailed` `valueMissing` `shortcutCtrl` `shortcutAlt` `shortcutShift` `shortcutMeta`                                                                                                                                                  |

Custom buttons resolve `button.<name>.label` and, when they have visible
`text`, `button.<name>.text`. For example:
`labels: { "button.signature.label": "Podpis", "button.signature.text": "Podpisz" }`.
Missing entries keep the button's configured `label` and `text`.
See the [translated editor example](/examples/labels).
