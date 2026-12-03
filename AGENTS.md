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

- The editor is TypeScript in `src/`, built with Vite+ (`vp`) into an ES module (`dist/vanilia-editor.js`, with types) and a classic script (`dist/vanilia-editor.iife.js`, `window.Vanilia`). Squire is pinned in `package.json` (`squire-rte`) and bundled into `dist/vanilia-editor.js`.
- After changing `src/`, run `npm run build` and commit `dist/`: the Docker image has no Node and serves the committed build.
- The API reference is generated. `npm run build` writes `dist/custom-elements.json` from the JSDoc in `src/` (`custom-elements-manifest.config.js`), and the server renders the `<vanilia-editor>` and vanilia object docs pages from it (`cmd/server/reference.go`). Document public members, attributes (`@attr`), events (`@fires`) and `--ve-*` tokens (`@cssprop`) in JSDoc, not in the templates; the build fails when one has no description.
- Site JavaScript is Datastar plugins in `static/site.js`. Pages load everything through the import map and one module script in `templates/_layout.html`.
- Pages link `/static`, `/dist` and `/assets` files through `{{asset "/path"}}` (content-hash `?v=`, see `cmd/server/assets.go`): fingerprinted URLs are cached as immutable, plain ones revalidate. Never hard-code those paths in page templates.

## Releases

- Published on npm as `vanilia-editor` (`files: dist`). Pick the version with semver from what changed since the last published version (`npm view vanilia-editor version`): before 1.0.0, breaking bumps minor, everything else bumps patch. Bump the version in `package.json` (`npm version <x.y.z> --no-git-tag-version`, which also updates the lockfile), run `npm run build` to sync the README, and commit both in a PR.
- Publishing runs automatically on pushes to `master` via `.github/workflows/publish.yml` (npm OIDC Trusted Publishing, no npm token needed; also runnable via `workflow_dispatch`). When `package.json`'s version is not yet on npm, the workflow runs `npm run check`, `npm test`, `npm run build`, and `npm publish`.
- After the publish workflow succeeds, without asking: push an annotated `v<version>` tag on the published commit and create the GitHub release (`gh release create v<version> --verify-tag --latest`) with Breaking, New and Fixes sections, PR numbers and a compare link to the previous tag.

## Checks (no PR CI, run locally)

- `npm run check` (`vp check`: oxfmt, oxlint, type check)
- `npm test` (`vp test`)
- `go vet ./... && go test ./...`
- No frontend tests; verify UI by hand with screenshots.
