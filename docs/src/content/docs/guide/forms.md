---
title: Forms & validation
slug: docs/forms
sidebar:
  order: 14
---

`<vanilia-editor>` is a form-associated custom element, so it behaves like a native field: no
hidden input, no JavaScript to copy the value over.

## Submitting [#submitting]

It submits its HTML under its `name`, in regular form posts, `FormData` and libraries that
serialize forms (htmx, Datastar):

```html
<form method="post" action="/posts">
  <label for="body">Body</label>
  <vanilia-editor id="body" name="body"></vanilia-editor>
  <button type="submit">Publish</button>
</form>
```

An empty editor submits an empty string, not `<p><br></p>`.

### JavaScript [#form-javascript]

```js
const editor = document.querySelector("vanilia-editor");
editor.name = "body";
const body = new FormData(editor.form).get("body");
```

## Editor outside the form [#form-owner]

Use the [`form` attribute](/docs/attributes#attr-form) to associate an
editor outside the form by ID. Read the owner with [`editor.form`](/docs/api#prop-form).

```html
<form id="post" method="post" action="/posts">
  <button type="submit">Publish</button>
</form>
<label for="body">Body</label>
<vanilia-editor id="body" name="body" form="post"></vanilia-editor>
```

## Validation [#validation]

With `required`, an editor with no text and no image fails validation and blocks submission, with
the browser's usual message. Remove the attribute to turn it off; `required="false"` still enables it.

```html
<form method="post" action="/posts">
  <label for="body">Body</label>
  <vanilia-editor id="body" name="body" required></vanilia-editor>
  <button type="submit">Publish</button>
</form>
```

### JavaScript [#validation-javascript]

```js
const editor = document.querySelector("vanilia-editor");
editor.required = true;
editor.checkValidity(); // false while empty and required
editor.reportValidity(); // shows the message
editor.setCustomValidity("Too short"); // custom error message ("" clears it)
editor.willValidate;
editor.validity.valueMissing;
editor.validationMessage; // the "valueMissing" label, translatable
```

## Disabled and reset [#disabled-reset]

`disabled`, on the editor or a parent `<fieldset>`, prevents edits and excludes the editor
from submission. Use `readonly` when the editor should remain focusable and submit its value.

```html
<vanilia-editor name="draft" disabled></vanilia-editor>
<vanilia-editor name="terms" readonly></vanilia-editor>
```

### JavaScript [#editing-javascript]

```js
const editor = document.querySelector("vanilia-editor");
editor.disabled = false;
editor.readOnly = true;
editor.form?.reset();
```

Reset restores the [initial content](/docs/content#initial-content).

See the [form example](/examples/form).
