---
title: Image uploads
slug: docs/uploads
sidebar:
  order: 19
---

Paste or drop an image into the editor, or open **Image** to pick a file or enter a URL. Add alt text before choosing **Insert**.

Dragging a hosted image into the editor inserts its URL without uploading a file.

## Without a server [#default]

With no setup, images are inlined as `data:` URLs in the HTML. That's fine for demos and small images;
for anything else, store them on your server.

## HTML: upload URL [#upload-url]

Set [`upload-url`](/docs/attributes#attr-upload-url). Each image is POSTed as the raw file with its `Content-Type`; respond with
the image's URL as JSON:

```html
<vanilia-editor upload-url="/api/upload"></vanilia-editor>
<!-- POST /api/upload, body: the file -->
<!-- response: { "url": "/uploads/abc.png" } -->
```

## JavaScript: upload handler [#upload-function]

For anything else (form data, signed URLs, a storage SDK), assign an async function that returns the URL:

```js
const editor = document.querySelector("vanilia-editor");
editor.onImageUpload = async (file) => {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/my/upload", { method: "POST", body });
  return (await res.json()).url;
};
```

[`editor.onImageUpload`](/docs/api#prop-onImageUpload) overrides
`upload-url`. The [image plugin's
`setUpload()`](/docs/api#plugin-image-setUpload) overrides both. Upload progress appears in the image popup or, for paste and drop, in the footer.

## Editing images [#editing]

To insert an existing image by URL, call `insertImage()` with a description for its alt text:

```js
const editor = document.querySelector("vanilia-editor");
editor.insertImage("/uploads/diagram.png", "Steps for publishing a draft");
```

Click an inserted image to resize it with the handles, pick a preset width, align it, edit its alt text or delete it.

See the [image uploads example](/examples/uploads).
