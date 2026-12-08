---
description: Version, publish, and deploy a Vanilia release
---

Verify that this checkout's `origin` is `peterszarvas94/vanilia` on GitHub. Stop if it is not Vanilia. Read and follow `AGENTS.md`, especially Releases and Deployment.

Create and ship a new `vanilia-editor` version. This invocation authorizes committing reviewed, in-scope release changes, pushing the task or release branch, opening or reusing and merging its PR into `master`, and pushing the release tag and creating the GitHub release. Never push directly to `master` or to Forgejo.

Fetch `origin/master` and check the latest published npm version and its release tag. Inspect changes since that release, including any in-scope changes in the current task worktree. Preserve unrelated work and stop if the release scope is unclear. Choose the next version using the repository's versioning rules. Run `npm run release:prepare -- <version>`, `go vet ./...`, and `go test ./...`. Before merging, confirm the PR contains only the intended changes and version bump and that its head and base are unchanged.

Watch the npm publish workflow for the exact merge commit and verify that it actually published rather than skipped. Tag that commit and create the GitHub release as described in `AGENTS.md`. Verify the new version is public on npm and the same commit is mirrored to Forgejo and deployed on the healthy live site. Report any incomplete verification and link the npm package and GitHub release.
