---
title: Commands
slug: docs/commands
sidebar:
  order: 31
---

Pass these to `editor.exec()`. The built-in toolbar buttons have the same names, so a name that
works in `exec()` also works in a `toolbar` layout, except `makeLink`, `removeLink`,
`subscript`, `superscript`, `indent` and `outdent`, which have no button.
A command is available when its [plugin](/docs/plugins) is enabled.

## Command list [#list]

| Command                                | What it does                                                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `bold` `italic` `underline`            | Toggle the format on the selection.                                                                       |
| `strike`                               | Toggle strikethrough (`<s>`).                                                                             |
| `code`                                 | Inline code, or a code block across several lines.                                                        |
| `subscript` `superscript`              | Toggle sub- or superscript (no button).                                                                   |
| `clearFormatting`                      | Remove inline formatting from the selection.                                                              |
| `paragraph`                            | Turn the blocks into plain paragraphs, taking them out of lists, quotes and code blocks.                  |
| `h1` `h2` `h3`                         | Toggle a heading.                                                                                         |
| `bulletList` `orderedList`             | Toggle a list.                                                                                            |
| `blockquote`                           | Toggle a quote.                                                                                           |
| `indent` `outdent`                     | List level inside lists, quote level elsewhere (no button).                                               |
| `hr`                                   | Insert a horizontal rule.                                                                                 |
| `alignLeft` `alignCenter` `alignRight` | Align text; with an image selected, align the image.                                                      |
| `link`                                 | Insert a link or edit the link at the cursor. Click an existing link to edit it; Ctrl/Cmd+click opens it. |
| `makeLink` + URL `removeLink`          | Link the selection to a URL, or unlink it (no button).                                                    |
| `image`                                | Choose an image file or URL and add alt text before inserting it.                                         |
| `find`                                 | Toggle find & replace.                                                                                    |
| `undo` `redo`                          | Step through the undo history.                                                                            |
| _custom name_                          | Runs a [custom button](/docs/toolbar#custom-buttons)'s `run()`.                                           |

Drop a web link into the editor to insert it at the drop point.

## Running commands [#running]

```js
const editor = document.querySelector("vanilia-editor");
editor.exec("h2");
editor.exec("makeLink", "https://example.com");
editor.exec("signature"); // a custom button
```

## Keyboard shortcuts [#shortcuts]

Most formatting commands have a shortcut (`Ctrl`/`⌘`+`B` for bold, ...), and any command
can get one. See [Keyboard shortcuts](/docs/shortcuts) for the defaults and how to change
or remove them.
