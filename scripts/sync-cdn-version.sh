#!/bin/sh
# Rewrites README.md's CDN links (vanilia-editor@<major>.<minor>) to match
# package.json, so they can't go stale. Runs as part of `npm run build`.
# Site pages get the same selector from cmd/reference during the docs build.
set -eu
cd "$(dirname "$0")/.."

version=$(sed -n 's/^  "version": "\([0-9]*\.[0-9]*\.[0-9]*\)",$/\1/p' package.json)
if [ -z "$version" ]; then
  echo "sync-cdn-version: no major.minor.patch version in package.json" >&2
  exit 1
fi
minor=${version%.*}

# Write through a temp file: `sed -i` differs between GNU and BSD (macOS).
sed "s#vanilia-editor@[0-9][0-9]*\.[0-9][0-9]*\(\.[0-9][0-9]*\)\{0,1\}/#vanilia-editor@$minor/#g" README.md > README.md.tmp
mv README.md.tmp README.md
