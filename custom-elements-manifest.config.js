// Builds dist/custom-elements.json, the API reference of <vanilia-editor> and the
// `vanilia` object, from the JSDoc in src/. The docs site renders its reference pages
// from it, and editors and IDEs read it through package.json's `customElements`.
import { readFileSync } from "node:fs";

const SITE = JSON.parse(readFileSync("package.json", "utf8")).homepage;
const CSS = readFileSync("src/styles/editor.css", "utf8");

/** Stop the build with a clear message. */
function fail(message) {
  throw new Error(`custom-elements.json: ${message}`);
}

const declarations = (manifest) => manifest.modules.flatMap((m) => m.declarations ?? []);

/**
 * Class members as the TypeScript source declares them. The analyzer also reads any
 * `a.b = ...` in a constructor as a field (`this.#internals.role =` becomes `role`), so
 * members the class doesn't declare are dropped. Members marked `@squire` pass straight
 * through to Squire; the site badges them.
 */
function classMembers() {
  return {
    name: "vanilia-class-members",
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node)) return;
      const classDoc = moduleDoc.declarations?.find((d) => d.name === node.name?.getText());
      const declared = new Set(node.members.map((m) => m.name?.getText()).filter(Boolean));
      if (classDoc?.members)
        classDoc.members = classDoc.members.filter((m) => declared.has(m.name));
      for (const member of node.members) {
        const doc = classDoc?.members?.find((m) => m.name === member.name?.getText());
        if (!doc) continue;
        if (ts.isSetAccessorDeclaration(member)) {
          const type = member.parameters[0]?.type?.getText();
          if (type && type !== doc.type?.text) doc.setterType = type;
        }
        const tagged = ts.getJSDocTags(member).some((tag) => tag.tagName.getText() === "squire");
        if (tagged) doc.squire = true;
      }
    },
  };
}

/** Collect the typed handles exposed by `editor.getPlugin()`. */
function pluginApis() {
  const plugins = [];
  return {
    name: "vanilia-plugin-apis",
    analyzePhase({ ts, node }) {
      if (!ts.isInterfaceDeclaration(node)) return;
      const name = ts
        .getJSDocTags(node)
        .find((tag) => tag.tagName.getText() === "pluginApi")?.comment;
      if (typeof name !== "string") return;
      const members = node.members.map((member) => ({
        kind: "method",
        name: member.name.getText(),
        description: member.jsDoc?.[0]?.comment,
        parameters: member.parameters.map((param) => ({
          name: param.name.getText(),
          optional: Boolean(param.questionToken),
          type: { text: param.type.getText() },
        })),
        return: { type: { text: member.type.getText() } },
      }));
      plugins.push({ name, members });
    },
    packageLinkPhase({ customElementsManifest }) {
      const element = declarations(customElementsManifest).find((d) => d.customElement);
      element.pluginApis = plugins;
    },
  };
}

/**
 * The `vanilia` object in src/index.ts becomes the declarations of that module, one per
 * member (`setup`, `defaults.labels`, ...), copied from the declaration it points to. A doc
 * comment on the property itself replaces the declaration's description.
 */
function vaniliaObject() {
  const members = []; // [member path, identifier, doc comment on the property]
  return {
    name: "vanilia-object",
    analyzePhase({ ts, node, moduleDoc }) {
      if (!moduleDoc.path.endsWith("src/index.ts")) return;
      if (!ts.isVariableDeclaration(node) || node.name.getText() !== "vanilia") return;
      const walk = (object, prefix) => {
        for (const prop of object.properties) {
          const name = prefix + prop.name.getText();
          const value = ts.isShorthandPropertyAssignment(prop) ? prop.name : prop.initializer;
          if (ts.isCallExpression(value) && ts.isObjectLiteralExpression(value.arguments[0])) {
            walk(value.arguments[0], `${name}.`);
          } else {
            const comment = prop.jsDoc?.[0]?.comment;
            members.push([
              name,
              value.getText(),
              typeof comment === "string" ? comment : undefined,
            ]);
          }
        }
      };
      walk(node.initializer.arguments[0], "");
    },
    packageLinkPhase({ customElementsManifest }) {
      const all = declarations(customElementsManifest);
      const index = customElementsManifest.modules.find((m) => m.path === "src/index.ts");
      index.declarations = members.map(([name, identifier, comment]) => {
        const source = all.find((d) => d.name === identifier);
        if (!source) fail(`vanilia.${name} points to ${identifier}, which has no declaration`);
        // The property's own doc comment wins over the declaration's
        const description = comment ?? source.description;
        if (source.customElement) return { kind: "variable", name, description };
        return { ...source, name, description };
      });
    },
  };
}

/** Value of a declaration, from `--ve-x: value;` to the matching semicolon. */
function cssDefault(prop) {
  const own = CSS.match(new RegExp(`^\\s*${prop}:\\s*([^;]+);`, "m"));
  if (own) return own[1].replace(/\s+/g, " ").trim();
  // Tokens without a default declaration fall back where they're used: var(--ve-x, fallback)
  const start = CSS.indexOf(`var(${prop},`);
  if (start < 0) return undefined;
  let depth = 0;
  for (let i = start + 4; i < CSS.length; i++) {
    if (CSS[i] === "(") depth++;
    if (CSS[i] === ")" && depth-- === 0) {
      return CSS.slice(start + 4 + prop.length + 1, i).trim();
    }
  }
  return undefined;
}

/** Defaults of the `--ve-*` properties, from the stylesheet; checked against THEME_TOKENS. */
function cssDefaults() {
  return {
    name: "vanilia-css-defaults",
    packageLinkPhase({ customElementsManifest }) {
      const element = declarations(customElementsManifest).find((d) => d.customElement);
      const tokens = [...readFileSync("src/theme.ts", "utf8").matchAll(/^ {2}"(\w+)",$/gm)].map(
        ([, token]) => `--ve-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      );
      const documented = element.cssProperties.map((p) => p.name);
      const missing = tokens.filter((t) => !documented.includes(t));
      const extra = documented.filter((t) => !tokens.includes(t));
      if (missing.length || extra.length) {
        fail(
          `@cssprop and THEME_TOKENS differ: missing ${missing.join(", ")}, extra ${extra.join(", ")}`,
        );
      }
      for (const prop of element.cssProperties) {
        prop.default ??= cssDefault(prop.name) ?? fail(`no default for ${prop.name} in the CSS`);
      }
    },
  };
}

/** Every public part needs a description; descriptions become one line with absolute links. */
function checkAndLink() {
  return {
    name: "vanilia-check-and-link",
    packageLinkPhase({ customElementsManifest }) {
      const element = declarations(customElementsManifest).find((d) => d.customElement);
      const index = customElementsManifest.modules.find((m) => m.path === "src/index.ts");
      const parts = [
        ...element.attributes.map((a) => [`attribute ${a.name}`, a]),
        ...element.members
          .filter((m) => m.privacy !== "private" && !m.name.startsWith("#") && !m.static)
          .map((m) => [`${m.kind} ${m.name}`, m]),
        ...element.events.map((e) => [`event ${e.name}`, e]),
        ...element.cssProperties.map((p) => [`CSS property ${p.name}`, p]),
        ...index.declarations.map((d) => [`vanilia.${d.name}`, d]),
        ...element.pluginApis.flatMap(({ name, members }) =>
          members.map((member) => [`${name}.${member.name}`, member]),
        ),
      ];
      const undocumented = parts.filter(([, part]) => !part.description).map(([label]) => label);
      if (undocumented.length) fail(`add JSDoc for ${undocumented.join(", ")}`);
      // One line per description, with absolute links
      const link = (text) =>
        text?.replace(/\s*\n\s*/g, " ").replaceAll("](/docs/", `](${SITE}/docs/`);
      for (const [, part] of parts) part.description = link(part.description);
      element.description = link(element.description);
    },
  };
}

/**
 * Shape the manifest for the published package: one module, `dist/vanilia-editor.js`,
 * with the element and the `vanilia` object's members (`vanilia.setup`, ...). Destructured
 * parameters are named `options`, and parameters with a default are optional.
 */
function publish() {
  const PATH = "dist/vanilia-editor.js";
  const params = (fn) => {
    for (const p of fn.parameters ?? []) {
      if (p.name.startsWith("{")) p.name = "options";
      if (p.default !== undefined) p.optional = true;
      if (!p.type && p.default !== undefined) {
        p.type = {
          text: /^\d/.test(p.default) ? "number" : /^["'`]/.test(p.default) ? "string" : "unknown",
        };
      }
    }
  };
  return {
    name: "vanilia-publish",
    packageLinkPhase({ customElementsManifest }) {
      const element = declarations(customElementsManifest).find((d) => d.customElement);
      const index = customElementsManifest.modules.find((m) => m.path === "src/index.ts");
      element.members = element.members.filter(
        (m) => !m.name.startsWith("#") && m.privacy !== "private",
      );
      const members = index.declarations.map((d) => ({
        ...d,
        name: `vanilia.${d.name}`,
      }));
      for (const fn of [...element.members, ...members]) params(fn);
      customElementsManifest.modules = [
        {
          kind: "javascript-module",
          path: PATH,
          declarations: [
            element,
            {
              kind: "variable",
              name: "vanilia",
              description: "The package's one export (`window.Vanilia` in the classic script).",
            },
            ...members,
          ],
          exports: [
            {
              kind: "custom-element-definition",
              name: element.tagName,
              declaration: { name: element.name, module: PATH },
            },
            {
              kind: "js",
              name: "default",
              declaration: { name: "vanilia", module: PATH },
            },
          ],
        },
      ];
    },
  };
}

export default {
  globs: ["src/**/*.ts"],
  exclude: ["src/**/*.test.ts"],
  outdir: "dist",
  packagejson: false,
  plugins: [
    classMembers(),
    pluginApis(),
    vaniliaObject(),
    cssDefaults(),
    checkAndLink(),
    publish(),
  ],
};
