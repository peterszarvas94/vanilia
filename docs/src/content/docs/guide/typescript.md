---
title: TypeScript
slug: docs/typescript
sidebar:
  order: 26
---

Vanilia is written in TypeScript and ships its types. How you point TypeScript at them depends on how you load it.

## Setup [#setup]

### From npm [#npm]

Installed from npm, the package is typed with no setup.

### Hosted or copied files [#copied]

Keep [`vanilia-editor.d.ts`](/dist/vanilia-editor.d.ts) beside
`vanilia-editor.js` and a relative import is typed. When you import the bare
`"vanilia-editor"` through an import map, tell TypeScript where the types are, because it doesn't
read import maps:

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "paths": { "vanilia-editor": ["./static/vendor/vanilia-editor.d.ts"] },
  },
}
```

### Script tag [#script-tag]

The [script tag build](/docs/install#script-tag) puts the `vanilia` object on
`window.Vanilia`. To type it, declare the global from the module's types:

```ts
// globals.d.ts
declare global {
  const Vanilia: typeof import("./static/vendor/vanilia-editor.js").default;
}
export {};
```

## Typed element and events [#typed-usage]

Importing the module also types the element and its events, so there is nothing to cast. Label, icon, theme
token and built-in button names autocomplete and are checked:

```ts
import vanilia, { type ToolbarButton } from "vanilia-editor";

const editor = document.querySelector("vanilia-editor"); // VaniliaEditorElement | null

editor?.addEventListener("editorupdate", (event) => {
  console.log(event.detail.words, event.detail.active.bold);
});

vanilia.setup({
  labels: { bold: "Fett" }, // "bolt" would be a type error
  theme: { accent: "#e11d48" }, // so would "acent"
});

const signature: ToolbarButton = {
  label: "Insert signature",
  run: (editor) => editor.insertHTML("<p>— Peter</p>"),
};
editor?.setup({ buttons: { signature } });
editor?.exec("signature"); // exec takes commands and custom button names
```

## Exported types [#types]

The main ones are `VaniliaSetup`, `VaniliaEditorDetail`, `EditorCommand`,
`ToolbarButton`, `ToolbarItem`, `LabelName`, `IconName`,
`ThemeToken`, `ShortcutMap` and `UploadHandler`. The full list is under
[JavaScript API](/docs/api#types).
