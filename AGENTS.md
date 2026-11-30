# Vanilia agent notes

## Git

- Default branch is `master` (renamed from `main` on 2026-11-23). Branch from `origin/master` and target PRs at it.
- GitHub (`origin`, `peterszarvas94/vanilia`, renamed from `vanilla-wysiwyg` on 2026-11-23) is the primary; push and open PRs there only. One worktree and one PR per task.
- Forgejo (`git.erdohat.com/peterszarvas/vanilia`) is a read-only mirror, synced from GitHub every minute by the homelab `github-forgejo-sync` timer. Never push to it.

## Deployment

- Live site: https://vanilia.peterszarvas.hu (the old `wysiwyg.peterszarvas.hu` domain is retired).
- Coolify app `Vanilia` (`iompqyo5c6n63lljt8rwjrm4`) in the `Vanilia` project on the hub Coolify, Dockerfile build, native **Forgejo** source (`peterszarvas/vanilia`), branch `master`.
- Pushes to `master` deploy automatically: the mirror pushes to Forgejo within a minute, and Forgejo's signed push hook triggers Coolify. Check the site after merging. To redeploy by hand: `coolify deploy uuid iompqyo5c6n63lljt8rwjrm4`.
- Hosted install snippets (README, `templates/home.html`, `templates/docs.html`) point at `https://vanilia.peterszarvas.hu/dist/…`. Update them together if the domain changes.

## Build

- The editor is TypeScript in `src/`, built with Vite+ (`vp`) into an ES module (`dist/vanilia-editor.js`, with types) and a classic script (`dist/vanilia-editor.iife.js`, `window.Vanilia`). Squire is pinned in `package.json` (`squire-rte`) and bundled into `dist/vanilia-editor.js`.
- After changing `src/`, run `npm run build` and commit `dist/`: the Docker image has no Node and serves the committed build.
- Site JavaScript is Datastar plugins in `static/site.js`. Pages load everything through the import map and one module script in `templates/_layout.html`.
- Pages link `/static`, `/dist` and `/assets` files through `{{asset "/path"}}` (content-hash `?v=`, see `cmd/server/assets.go`): fingerprinted URLs are cached as immutable, plain ones revalidate. Never hard-code those paths in page templates.

## Releases

- Published on npm as `vanilia-editor` (`files: dist`). Pick the version with semver from what changed since the last published version (`npm view vanilia-editor version`): before 1.0.0, breaking bumps minor, everything else bumps patch. Bump `package.json` and the `@<major>.<minor>` CDN snippets in `README.md` and `templates/docs/install.html` in a PR.
- Publish from a clean, up-to-date `master` after `npm run build` leaves `git status` clean. Pass the token only for that command: `NPM_CONFIG_USERCONFIG=<temp npmrc with op://Agent Secrets/bzmusx3rf3tkq5zf2a63odo6y4/credential> npm publish --access public`, then delete the temp file. Publishing needs a granular token with **Bypass two-factor authentication**; otherwise it fails with `EOTP` and needs the owner's security key.
- After publishing, without asking: push an annotated `v<version>` tag on the published commit and create the GitHub release (`gh release create v<version> --verify-tag --latest`) with Breaking, New and Fixes sections, PR numbers and a compare link to the previous tag.

## Checks (no CI, run locally)

- `npm run check` (`vp check`: oxfmt, oxlint, type check)
- `npm test` (`vp test`)
- `go vet ./... && go test ./...`
- No frontend tests; verify UI by hand with screenshots.
