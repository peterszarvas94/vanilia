# Vanilia agent notes

## Git

- Default branch is `master` (renamed from `main` on 2026-11-23). Branch from `origin/master` and target PRs at it.
- GitHub (`origin`, `peterszarvas94/vanilia`, renamed from `vanilla-wysiwyg` on 2026-11-23) is the primary; push and open PRs there only. One worktree and one PR per task.
- Forgejo (`git.erdohat.com/peterszarvas/vanilia`) is a read-only mirror, synced from GitHub every minute by the homelab `github-forgejo-sync` timer. Never push to it.

## Deployment

- Live site: https://vanilia.peterszarvas.hu (the old `wysiwyg.peterszarvas.hu` domain is retired).
- Coolify app `Vanilia` (`iompqyo5c6n63lljt8rwjrm4`) in the `Vanilia` project on the hub Coolify, Dockerfile build, native **Forgejo** source (`peterszarvas/vanilia`), branch `master`.
- Pushes to `master` deploy automatically: the mirror pushes to Forgejo within a minute, and Forgejo's signed push hook triggers Coolify. Check the site after merging. To redeploy by hand: `coolify deploy uuid iompqyo5c6n63lljt8rwjrm4`.
- Install snippets load the files from jsDelivr (`https://cdn.jsdelivr.net/npm/vanilia-editor@<major>.<minor>/dist/…`), with unpkg as the alternative, not from this site.
- The version lives only in `package.json`; never write it anywhere else. Templates write `vanilia-editor@VERSION` in code snippets and `{{cdnVersion}}` / `{{packageVersion}}` in prose, and the server fills them in (`cmd/server/version.go`). `npm run build` rewrites `README.md`'s CDN links (`scripts/sync-cdn-version.sh`). `go test` fails on a stale README or a hard-coded version in a template.

## Build

- The editor is TypeScript in `src/`, built with Vite+ (`vp`) into an ES module (`dist/vanilia-editor.js`, with types) and a classic script (`dist/vanilia-editor.iife.js`, `window.Vanilia`). The private engine is in `src/engine/`; `src/engine/upstream/README.md` records the Squire source and local changes. Keep plugins on `PluginContext` and the public element API.
- After changing `src/`, run `npm run build` and commit `dist/`: the Docker image has no Node and serves the committed build.
- The API reference is generated. `npm run build` writes `dist/custom-elements.json` from the JSDoc in `src/` (`custom-elements-manifest.config.js`), and the server renders the `<vanilia-editor>` and vanilia object docs pages from it (`cmd/server/reference.go`). Document public members, attributes (`@attr`), events (`@fires`) and `--ve-*` tokens (`@cssprop`) in JSDoc, not in the templates; the build fails when one has no description.
- Site JavaScript uses native DOM APIs in `static/site.js`. Pages use the import map and one module script in `templates/_layout.html`; each integration demo imports its own dependencies.
- Pages link `/static`, `/dist` and `/assets` files through `{{asset "/path"}}` (content-hash `?v=`, see `cmd/server/assets.go`): fingerprinted URLs are cached as immutable, plain ones revalidate. Never hard-code those paths in page templates.

## Website design

- Read [DESIGN.md](DESIGN.md) before changing site UI. `static/shared/site.css` is the canonical shared stylesheet for Vanilia and Tint; `static/site.css` only holds Vanilia branding and editor settings. If the shared design changes, sync the merged Vanilia revision into Tint rather than editing Tint's copy.

## Releases

- **Ship editor changes with a version bump.** When asked to ship changes to the editor package, prepare the npm release in the same PR before merging to `master`. A successful website deploy only confirms Coolify; verify the new version on npm before calling the release shipped. Website-only changes do not need a bump.
- **Prepare the release.** `package.json` is the source of truth for the version. Check the last published `vanilia-editor` version with `npm view vanilia-editor version` and pick a new version based on what changed: before 1.0.0, breaking changes bump minor; other changes bump patch. Run `npm run release:prepare -- <version>` to update the manifest and lockfile, rebuild `dist` and the README’s CDN links, and run npm checks. This step only changes local files. Site docs derive the exact package version and the `major.minor` CDN selector from the same manifest.
- **Publish from GitHub `master`.** Push the release branch to GitHub and merge its PR into `master` when authorized. The push to `master` triggers `.github/workflows/publish.yml`; pushing a feature branch or a tag does not publish. For an already-published version, the workflow compares the editor package against the commit npm published and fails if it changed. For a new version, it runs `npm run check`, `npm test`, `npm run build`, and `npm publish` via OIDC Trusted Publishing. No local `npm publish` or npm token is needed. The workflow can also be run manually on `master`.
- **Tag the published commit.** After the workflow succeeds, without asking, push an annotated `v<version>` tag on the exact GitHub `master` commit the workflow published. Use the same version from that commit’s `package.json` for the npm version, Git tag, and GitHub release. Create the release with `gh release create v<version> --verify-tag --latest` and include Breaking, New and Fixes sections, PR numbers, and a compare link to the previous tag.
- Verify public availability with `npm view vanilia-editor@<version> version --prefer-online`. If the workflow reports success but the registry still returns `404`, report that public availability is not yet verified.

## Checks (no PR CI, run locally)

- `npm run check` (`vp check`: oxfmt, oxlint, type check)
- `npm test` (`vp test`)
- `go vet ./... && go test ./...`
- No frontend tests; verify UI by hand with screenshots.
