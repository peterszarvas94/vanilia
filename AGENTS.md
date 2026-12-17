# Vanilia agent notes

## Git

- Default branch is `master` (renamed from `main` on 2026-11-23). Branch from `origin/master` and target PRs at it.
- GitHub (`origin`, `peterszarvas94/vanilia`, renamed from `vanilla-wysiwyg` on 2026-11-23) is the primary; push and open PRs there only. One worktree and one PR per task.
- Treat mirrors as read-only.

## Deployment

- After merging, check `https://vanilia.peterszarvas.hu/healthz` and confirm the install guide shows the published version. See `DOCKER.md` for self-hosting.
- Install snippets load the files from jsDelivr (`https://cdn.jsdelivr.net/npm/vanilia-editor@<major>.<minor>/dist/…`), with unpkg as the alternative, not from this site.
- The editor version lives only in `package.json`. Markdown uses `vanilia-editor@VERSION` in code snippets and `CDN_VERSION` / `PACKAGE_VERSION` in prose. `cmd/reference` exports the versions for Astro. `npm run build` rewrites `README.md`'s CDN links (`scripts/sync-cdn-version.sh`). `go test` fails on a stale README or a hard-coded selector in docs.

## Build

- The editor is TypeScript in `src/`, built with Vite+ (`vp`) into an ES module (`dist/vanilia-editor.js`, with types) and a classic script (`dist/vanilia-editor.iife.js`, `window.Vanilia`). The private engine is in `src/engine/`; `src/engine/upstream/README.md` records the Squire source and local changes. Keep plugins on `PluginContext` and the public element API.
- After changing `src/`, run `npm run build` and commit `dist/`: the production executable embeds the committed editor build.
- The API reference is generated. `npm run build` writes `dist/custom-elements.json` from JSDoc. `cmd/reference` reads that manifest and `dist/vanilia-editor.d.ts`. Document members, attributes (`@attr`), events (`@fires`) and `--ve-*` tokens (`@cssprop`) in JSDoc. Keep IDs and cross-links stable.
- See `docs/README.md` for the private site project. Use `make docs` for hot reload and `make docs-preview` to check Pagefind and the embedded Echo build. Keep the preset tarball and docs lockfile together. Never put website output in the editor's `dist/`.

## Website design

- Read [DESIGN.md](DESIGN.md) before changing site UI. Shared design belongs to the Docs preset. Keep only Vanilia-specific styles and scripts here.

## Releases

- **Every merge releases a version.** Even docs-only PRs need a version newer than `master`. Update from `origin/master` and use `npm run release:prepare` for the next patch. GitHub requires **Fresh release version** on an up-to-date PR.
- **Prepare the release.** `package.json` is the source of truth for the version. Check the last published `vanilia-editor` version with `npm view vanilia-editor version` and pick a new version based on what changed: before 1.0.0, breaking changes bump minor; other changes bump patch. Run `npm run release:prepare -- <version>` to update the manifest and lockfile, rebuild `dist` and the README’s CDN links, and run npm checks. This step only changes local files. Site docs derive the exact package version and the `major.minor` CDN selector from the same manifest.
- **Publish from GitHub `master`.** Merge the PR when authorized. `publish.yml` runs checks, publishes via npm OIDC, tags that commit and creates the GitHub release. Retry a failed run on the same commit. Check that the tag matches npm’s `gitHead` and edit the generated notes with Breaking, New and Fixes sections, PR numbers and a compare link.
- Verify public availability with `npm view vanilia-editor@<version> version --prefer-online`. If the workflow reports success but the registry still returns `404`, report that public availability is not yet verified.

## Local checks

- `npm run check` (`vp check`: oxfmt, oxlint, type check)
- `npm test` (`vp test`)
- `go vet ./... && go test ./...`
- Website: `make docs-check docs-build` then `go test -tags embedded ./cmd/server`
- No frontend tests; verify UI by hand with screenshots.
