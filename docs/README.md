# Vanilia documentation

Run these commands from the repository root with Node 24, npm, Go 1.25+ and Make. The site uses the committed editor build. After changing editor source, run `npm ci` and `npm run build` first.

| Command             | Result                                                          |
| ------------------- | --------------------------------------------------------------- |
| `make docs`         | Astro on port 4351, with hot reload and a proxy to Echo on 4352 |
| `make docs-check`   | Generate reference data and check Astro and TypeScript          |
| `make docs-build`   | Build Pagefind and embed the complete site in `.bin/vanilia`    |
| `make docs-preview` | Rebuild and run the executable on 4353                          |

Override `PORT`, `API_PORT`, `PREVIEW_PORT` and `DOCS_HOST` as needed. Restart development after changing Go, the editor build or dependencies. `go run ./cmd/server` alone runs the API, redirects and editor downloads without Astro. Search needs a production build.

For a static build run `make docs-prepare` then `npm --prefix docs run build`. Set `BASE_PATH` on the build command for a prefix. Embedded builds use a reserved mount instead and substitute the configured prefix at runtime, including in the search loader. See [Docker deployment](../DOCKER.md).

## Authoring

- Add a file to `src/content/docs/guide/` with a `title`, `slug: docs/my-guide` and optional `sidebar.order`. The sidebar follows the source directory; the slug controls the URL. Use `## Heading [#stable-id]` for published bookmarks. Markdown links starting with `/` follow the configured base.
- Use `vanilia-editor@VERSION` in snippets and `CDN_VERSION` or `PACKAGE_VERSION` in prose. `cmd/reference` reads the root package manifest, custom elements manifest and TypeScript declarations. Never edit the generated `src/reference.json`.
- Use `.mdx` for generated tables or demos. Import a real client file from `src/examples/` with `?raw` and pass it to `@peterszarvas94/docs/LiveExample.astro`. Set `preview={false}` for code only or `preview="isolated"` with a title for a separate document. Inline Starlight tabs serialize HTML, so use direct editor children for inline drafts. The isolated script example uses a native template.
- Each demo loads its own dependencies. `prepare()` expands the shared draft and local URLs. For a Go tab, import the handler file with `?raw` and pass `server={{ source, region: "name" }}`. Mark the region with `// region name` and `// endregion` on separate lines.
- Keep the editor package and private site independent. The preset is packed from Docs revision `8500252`. For upgrades, install the new versioned archive with `npm install --save-exact ./vendor/<filename>.tgz` from this directory. Keep the archive and `package-lock.json` together.
