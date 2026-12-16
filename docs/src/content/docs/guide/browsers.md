---
title: Browser support
slug: docs/browsers
sidebar:
  order: 27
---

## Supported browsers [#supported]

Vanilia supports Chrome / Edge 128+, Firefox 128+, and Safari 26.2+.

## Platform features [#platform]

| Feature                                      | Used for                                               | Without it                                                                     |
| -------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Custom elements, `ElementInternals`          | The element and form association                       | Required                                                                       |
| Popover API                                  | Link and image popovers, selection menu, image toolbar | Required                                                                       |
| CSS nesting, `light-dark()`, relative colors | Styles and dark mode                                   | Required                                                                       |
| CSS anchor positioning                       | Placing the selection menu                             | Positioned with JavaScript instead                                             |
| CSS Custom Highlight API                     | Highlighting find matches                              | Find & replace works, without highlights                                       |
| HTML Sanitizer API                           | Preserving formatting in pasted and loaded HTML        | HTML imports as plain text; the editor toolbar and image-file paste still work |
